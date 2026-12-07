import { WORLD, COLORS, MAX_DT } from './config.js';
import { Viewport } from './Viewport.js';
import { Input } from './Input.js';
import { Player } from './Player.js';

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
    this.player = new Player(WORLD.width / 2, WORLD.height / 2);
    this.bullets = [];
    this.elapsed = 0;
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
    this.elapsed += dt;

    const newBullets = this.player.update(dt, this.input);
    this.bullets.push(...newBullets);

    for (const b of this.bullets) b.update(dt);
    this.bullets = this.bullets.filter((b) => !b.dead);
  }

  render() {
    const { ctx } = this;
    this.viewport.applyTransform();

    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    this.drawGrid(ctx);

    for (const b of this.bullets) b.draw(ctx);
    this.player.draw(ctx);

    this.drawCrosshair(ctx);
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
