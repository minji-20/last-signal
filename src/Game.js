import { WORLD, COLORS, MAX_DT, SCORE, PLAYER } from './config.js';
import { Viewport } from './Viewport.js';
import { Input } from './Input.js';
import { Player } from './Player.js';
import { Spawner } from './Spawner.js';
import { circlesOverlap } from './math.js';

export class Game {
  constructor(canvas) {
    this.viewport = new Viewport(canvas);
    this.ctx = this.viewport.ctx;
    this.input = new Input(canvas, this.viewport);
    this.lastTime = 0;
    this.loop = this.loop.bind(this);
    this.reset();
  }

  reset() {
    this.state = 'playing'; // 'playing' | 'gameover' (M3에서 title/paused 추가)
    this.player = new Player(WORLD.width / 2, WORLD.height / 2);
    this.bullets = [];
    this.enemies = [];
    this.spawner = new Spawner();
    this.elapsed = 0;
    this.killScore = 0;
    this.kills = 0;
  }

  get score() {
    return this.killScore + Math.floor(this.elapsed) * SCORE.perSecond;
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
    if (this.state === 'gameover') {
      if (this.input.wasPressed('KeyR')) this.reset();
      return;
    }

    this.elapsed += dt;

    this.bullets.push(...this.player.update(dt, this.input));
    this.enemies.push(...this.spawner.update(dt, this.elapsed));

    for (const b of this.bullets) b.update(dt);
    for (const e of this.enemies) e.update(dt, this.player);

    this.handleCollisions();

    this.bullets = this.bullets.filter((b) => !b.dead);
    this.enemies = this.enemies.filter((e) => !e.dead);

    if (!this.player.alive) this.state = 'gameover';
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

    // 적 → 플레이어
    for (const e of this.enemies) {
      if (!e.dead && circlesOverlap(e, this.player) && this.player.takeHit()) {
        this.knockbackEnemies();
        break;
      }
    }
  }

  // 피격 시 주변 적을 밀어내, 붙어 있는 적 하나에 연속으로 체력이 깎이지 않게 한다.
  knockbackEnemies() {
    const p = this.player;
    for (const e of this.enemies) {
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > PLAYER.knockbackRadius) continue;
      e.x += (dx / dist) * PLAYER.knockbackDistance;
      e.y += (dy / dist) * PLAYER.knockbackDistance;
    }
  }

  onEnemyKilled(enemy) {
    this.killScore += enemy.def.score;
    this.kills += 1;
  }

  render() {
    const { ctx } = this;
    this.viewport.applyTransform();

    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    this.drawGrid(ctx);

    for (const e of this.enemies) e.draw(ctx);
    for (const b of this.bullets) b.draw(ctx);
    this.player.draw(ctx);

    this.drawHud(ctx);
    if (this.state === 'gameover') this.drawGameOver(ctx);

    this.drawCrosshair(ctx);
  }

  // 임시 HUD (M3에서 정식 UI로 교체)
  drawHud(ctx) {
    ctx.fillStyle = '#cfefff';
    ctx.font = '16px monospace';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(`HP ${'♥'.repeat(this.player.hp)}`, 16, 14);
    ctx.fillText(`SCORE ${this.score}`, 16, 36);
    ctx.fillText(`TIME ${this.elapsed.toFixed(1)}s`, 16, 58);
  }

  drawGameOver(ctx) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.fillStyle = '#ff3bd4';
    ctx.font = 'bold 48px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SIGNAL LOST', WORLD.width / 2, WORLD.height / 2 - 20);
    ctx.fillStyle = '#cfefff';
    ctx.font = '18px monospace';
    ctx.fillText(`SCORE ${this.score}  ·  R 로 재시작`, WORLD.width / 2, WORLD.height / 2 + 30);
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
