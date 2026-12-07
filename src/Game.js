import { WORLD, COLORS, MAX_DT, SCORE } from './config.js';
import { Viewport } from './Viewport.js';
import { Input } from './Input.js';
import { Player } from './Player.js';
import { Spawner } from './Spawner.js';
import { circlesOverlap } from './math.js';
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
    this.spawner = new Spawner();
    this.elapsed = 0;
    this.killScore = 0;
    this.kills = 0;
    this.isNewRecord = false;
  }

  startRun() {
    this.resetRun();
    this.setState('playing');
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
        break;

      case 'paused':
        if (input.wasPressed('Escape')) this.setState('playing');
        else if (input.wasPressed('KeyR')) this.startRun();
        break;

      case 'gameover':
        if (this.canRestart && (input.mouseClicked || input.wasPressed('KeyR'))) this.startRun();
        break;
    }
  }

  updateRun(dt) {
    this.elapsed += dt;

    this.bullets.push(...this.player.update(dt, this.input));
    this.enemies.push(...this.spawner.update(dt, this.elapsed));

    for (const b of this.bullets) b.update(dt);
    for (const e of this.enemies) e.update(dt, this.player);

    this.handleCollisions();

    this.bullets = this.bullets.filter((b) => !b.dead);
    this.enemies = this.enemies.filter((e) => !e.dead);

    if (!this.player.alive) this.endRun();
  }

  endRun() {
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
        break;
      }
    }

    // 적 → 플레이어 (무적 시간 처리는 Player가 담당)
    for (const e of this.enemies) {
      if (!e.dead && circlesOverlap(e, this.player) && this.player.takeHit()) break;
    }
  }

  onEnemyKilled(enemy) {
    this.killScore += enemy.def.score;
    this.kills += 1;
  }

  render() {
    const { ctx, state } = this;
    this.viewport.applyTransform();

    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    this.drawGrid(ctx);

    if (state === 'title') return this.renderOverlay(ui.drawTitle, true);

    // playing / paused / gameover: 월드 위에 UI를 겹친다
    for (const e of this.enemies) e.draw(ctx);
    for (const b of this.bullets) b.draw(ctx);
    if (state !== 'gameover') this.player.draw(ctx);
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
    for (let x = 0; x <= WORLD.width; x += s) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, WORLD.height);
    }
    for (let y = 0; y <= WORLD.height; y += s) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(WORLD.width, y + 0.5);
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
