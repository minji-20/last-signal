import { BULLET, WORLD } from './config.js';

export class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * BULLET.speed;
    this.vy = Math.sin(angle) * BULLET.speed;
    this.radius = BULLET.radius;
    this.damage = BULLET.damage;
    this.life = BULLET.lifetime;
    this.dead = false;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;

    const m = this.radius;
    const outside = this.x < -m || this.x > WORLD.width + m || this.y < -m || this.y > WORLD.height + m;
    if (this.life <= 0 || outside) this.dead = true;
  }

  draw(ctx) {
    // 진행 방향으로 짧은 꼬리를 그려 속도감을 준다 (shadowBlur 없이 가볍게)
    const tail = 0.018;
    ctx.strokeStyle = BULLET.color;
    ctx.lineWidth = this.radius * 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.x - this.vx * tail, this.y - this.vy * tail);
    ctx.lineTo(this.x, this.y);
    ctx.stroke();
  }
}
