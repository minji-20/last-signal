import { WORLD, COLORS, MAX_DT, SCORE, PLAYER, DROP_CHANCE, ITEM_TYPES, FX } from './config.js';
import { Viewport } from './Viewport.js';
import { Input } from './Input.js';
import { Player } from './Player.js';
import { Spawner } from './Spawner.js';
import { Item } from './Item.js';
import { Particles } from './Particles.js';
import { Sound } from './Sound.js';
import { circlesOverlap, weightedPick } from './math.js';
import { loadBest, saveBest } from './Storage.js';
import * as ui from './ui.js';

// 게임 상태(state machine)
//   title ──클릭──▶ playing ◀──ESC──▶ paused
//                     │                  │
//                  체력 0                R
//                     ▼                  ▼
//                  gameover ──클릭/R──▶ playing
const RESTART_DELAY = 0.6; // 게임오버 직후 연사 클릭으로 바로 재시작되는 것 방지

export class Game {
  constructor(canvas) {
    this.viewport = new Viewport(canvas);
    this.ctx = this.viewport.ctx;
    this.input = new Input(canvas, this.viewport);
    this.particles = new Particles();
    this.sound = new Sound();
    this.best = loadBest();
    this.lastTime = 0;
    this.loop = this.loop.bind(this);

    this.resetRun();
    this.setState('title');

    // 탭을 벗어나거나 창이 포커스를 잃으면 자동 일시정지
    const autoPause = () => {
      if (this.state === 'playing') this.setState('paused');
    };
    window.addEventListener('blur', autoPause);
    document.addEventListener('visibilitychange', () => document.hidden && autoPause());
  }

  setState(state) {
    this.state = state;
    this.stateTime = 0;
  }

  resetRun() {
    this.player = new Player(WORLD.width / 2, WORLD.height / 2);
    this.bullets = [];
    this.enemies = [];
    this.items = [];
    this.particles.clear();
    this.spawner = new Spawner();
    this.elapsed = 0;
    this.killScore = 0;
    this.kills = 0;
    this.isNewRecord = false;
    this.shake = 0;
    this.hurtFlash = 0;
  }

  startRun() {
    this.sound.unlock(); // 시작은 항상 클릭/키 입력 직후이므로 여기서 오디오를 연다
    this.resetRun();
    this.setState('playing');
    this.sound.play('start');
  }

  get score() {
    return this.killScore + Math.floor(this.elapsed) * SCORE.perSecond;
  }

  get canRestart() {
    return this.stateTime >= RESTART_DELAY;
  }

  start() {
    requestAnimationFrame((t) => {
      this.lastTime = t;
      requestAnimationFrame(this.loop);
    });
  }

  loop(now) {
    const dt = Math.min((now - this.lastTime) / 1000, MAX_DT);
    this.lastTime = now;

    this.update(dt);
    this.render();
    this.input.endFrame();

    requestAnimationFrame(this.loop);
  }

  update(dt) {
    const { input } = this;
    this.stateTime += dt;

    if (input.wasPressed('KeyM')) this.sound.toggleMute();

    switch (this.state) {
      case 'title':
        if (input.mouseClicked || input.wasPressed('Enter') || input.wasPressed('Space')) this.startRun();
        break;

      case 'playing':
        if (input.wasPressed('Escape')) {
          this.setState('paused');
          break;
        }
        this.updateRun(dt);
        this.updateEffects(dt);
        break;

      case 'paused':
        if (input.wasPressed('Escape')) this.setState('playing');
        else if (input.wasPressed('KeyR')) this.startRun();
        break;

      case 'gameover':
        this.updateEffects(dt); // 사망 폭발 이펙트가 끝까지 재생되도록
        if (this.canRestart && (input.mouseClicked || input.wasPressed('KeyR'))) this.startRun();
        break;
    }
  }

  updateEffects(dt) {
    this.particles.update(dt);
    this.shake = Math.max(0, this.shake - FX.shakeDecay * dt);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt);
  }

  updateRun(dt) {
    this.elapsed += dt;

    const shots = this.player.update(dt, this.input);
    if (shots.length) {
      this.bullets.push(...shots);
      this.sound.play('shoot'); // 3갈래여도 발사 1회 = 소리 1번
    }
    this.enemies.push(...this.spawner.update(dt, this.elapsed));

    for (const b of this.bullets) b.update(dt);
    for (const e of this.enemies) e.update(dt, this.player);
    for (const it of this.items) it.update(dt);

    this.handleCollisions();

    this.bullets = this.bullets.filter((b) => !b.dead);
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.items = this.items.filter((it) => !it.dead);

    if (!this.player.alive) this.endRun();
  }

  endRun() {
    const p = this.player;
    this.particles.burst(p.x, p.y, PLAYER.color, 60, 360, 3.5);
    this.shake = FX.shakeOnHit * 1.5;
    this.sound.play('gameover');

    const score = this.score;
    if (score > this.best) {
      this.best = score;
      this.isNewRecord = true;
      saveBest(score);
    }
    this.setState('gameover');
  }

  handleCollisions() {
    // 총알 → 적: 총알 하나는 적 하나에만 맞는다
    for (const b of this.bullets) {
      if (b.dead) continue;
      for (const e of this.enemies) {
        if (e.dead || !circlesOverlap(b, e)) continue;
        b.dead = true;
        if (e.takeDamage(b.damage)) this.onEnemyKilled(e);
        else {
          this.particles.burst(b.x, b.y, e.def.color, 3, 120, 2);
          this.sound.play('hit');
        }
        break;
      }
    }

    // 적 → 플레이어 (무적 시간 처리는 Player가 담당)
    for (const e of this.enemies) {
      if (!e.dead && circlesOverlap(e, this.player) && this.player.takeHit()) {
        this.onPlayerHit();
        break;
      }
    }

    // 플레이어 → 아이템
    for (const it of this.items) {
      if (!it.dead && circlesOverlap(it, this.player)) {
        it.dead = true;
        this.applyItem(it);
      }
    }
  }

  onPlayerHit() {
    const p = this.player;
    this.shake = FX.shakeOnHit;
    this.hurtFlash = FX.hurtFlashTime;
    this.particles.burst(p.x, p.y, '#ff3b6b', 18, 260);
    // 마지막 체력이 깎인 경우는 gameover 소리가 대신 난다
    if (p.alive) this.sound.play('hurt');
  }

  onEnemyKilled(enemy) {
    this.killScore += enemy.def.score;
    this.kills += 1;

    const big = enemy.type === 'tank';
    this.particles.burst(enemy.x, enemy.y, enemy.def.color, big ? 34 : 14, big ? 300 : 220, big ? 3.5 : 2.5);
    if (big) this.shake = Math.max(this.shake, FX.shakeOnTankKill);
    this.sound.play(big ? 'bigKill' : 'kill');

    if (Math.random() < DROP_CHANCE[enemy.type]) this.dropItem(enemy.x, enemy.y);
  }

  dropItem(x, y) {
    // 체력이 가득 차 있으면 회복 아이템은 후보에서 뺀다
    const weights = {};
    for (const [type, def] of Object.entries(ITEM_TYPES)) {
      if (type === 'heal' && this.player.hp >= PLAYER.maxHp) continue;
      weights[type] = def.weight;
    }
    this.items.push(new Item(weightedPick(weights), x, y));
  }

  applyItem(item) {
    const p = this.player;
    const { color, label } = item.def;
    if (item.type === 'heal') {
      if (p.heal()) {
        this.particles.floatText(p.x, p.y - 24, label, color);
      } else {
        // 그 사이 체력이 가득 찼다면 점수로 보상
        this.killScore += SCORE.healWhenFull;
        this.particles.floatText(p.x, p.y - 24, `+${SCORE.healWhenFull}`, color);
      }
    } else {
      p.addBuff(item.type);
      this.particles.floatText(p.x, p.y - 24, label, color);
    }
    this.particles.burst(item.x, item.y, color, 10, 160);
    this.sound.play('pickup');
  }

  render() {
    const { ctx, state } = this;
    this.viewport.applyTransform();

    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);

    if (state === 'title') {
      this.drawGrid(ctx);
      return this.renderOverlay(ui.drawTitle, true);
    }

    // 화면 흔들림: 월드만 흔들고 UI(HUD)는 고정
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    this.drawGrid(ctx);
    for (const it of this.items) it.draw(ctx);
    for (const e of this.enemies) e.draw(ctx);
    for (const b of this.bullets) b.draw(ctx);
    if (state !== 'gameover') this.player.draw(ctx);
    this.particles.draw(ctx);
    ctx.restore();

    // 피격 시 화면 가장자리 붉은 플래시
    if (this.hurtFlash > 0) {
      ctx.fillStyle = `rgba(255, 40, 80, ${(this.hurtFlash / FX.hurtFlashTime) * 0.25})`;
      ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    }

    ui.drawHud(ctx, this);

    if (state === 'paused') return this.renderOverlay(ui.drawPaused, false);
    if (state === 'gameover') return this.renderOverlay(ui.drawGameOver, true);

    this.drawCrosshair(ctx);
  }

  renderOverlay(drawFn, showCursor) {
    drawFn(this.ctx, this);
    if (showCursor) this.drawCrosshair(this.ctx);
  }

  drawGrid(ctx) {
    const s = COLORS.gridSize;
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    // 흔들림 시 가장자리가 비지 않도록 한 칸씩 더 그린다
    for (let x = -s; x <= WORLD.width + s; x += s) {
      ctx.moveTo(x + 0.5, -s);
      ctx.lineTo(x + 0.5, WORLD.height + s);
    }
    for (let y = -s; y <= WORLD.height + s; y += s) {
      ctx.moveTo(-s, y + 0.5);
      ctx.lineTo(WORLD.width + s, y + 0.5);
    }
    ctx.stroke();
  }

  drawCrosshair(ctx) {
    const { x, y } = this.input.aim;
    ctx.strokeStyle = COLORS.crosshair;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.moveTo(x - 12, y); ctx.lineTo(x - 4, y);
    ctx.moveTo(x + 4, y);  ctx.lineTo(x + 12, y);
    ctx.moveTo(x, y - 12); ctx.lineTo(x, y - 4);
    ctx.moveTo(x, y + 4);  ctx.lineTo(x, y + 12);
    ctx.stroke();
  }
}
