import { PLAYER, WORLD } from './config.js';
import { Bullet } from './Bullet.js';
import { clamp } from './math.js';

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = PLAYER.radius;
    this.aimAngle = 0;
    this.fireCooldown = 0;
    this.hp = PLAYER.maxHp;
    this.invuln = 0;
  }

  get alive() {
    return this.hp > 0;
  }

  // 무적 중이면 무시. 실제로 맞았으면 true.
  takeHit() {
    if (this.invuln > 0 || !this.alive) return false;
    this.hp -= 1;
    this.invuln = PLAYER.invulnTime;
    return true;
  }

  // 새로 발사된 총알 배열을 반환한다. 총알 목록 관리는 Game의 책임.
  update(dt, input) {
    const move = input.getMoveAxis();
    this.x = clamp(this.x + move.x * PLAYER.speed * dt, this.radius, WORLD.width - this.radius);
    this.y = clamp(this.y + move.y * PLAYER.speed * dt, this.radius, WORLD.height - this.radius);

    this.aimAngle = Math.atan2(input.aim.y - this.y, input.aim.x - this.x);
    this.invuln = Math.max(0, this.invuln - dt);

    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (input.isFiring() && this.fireCooldown === 0) {
      this.fireCooldown = PLAYER.fireInterval;
      return this.fire();
    }
    return [];
  }

  fire() {
    const muzzle = this.radius + 6;
    const bx = this.x + Math.cos(this.aimAngle) * muzzle;
    const by = this.y + Math.sin(this.aimAngle) * muzzle;
    return [new Bullet(bx, by, this.aimAngle)];
  }

  draw(ctx) {
    // 무적 중에는 깜빡임 (초당 약 12회)
    if (this.invuln > 0 && Math.floor(this.invuln * 24) % 2 === 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.aimAngle);

    ctx.shadowColor = PLAYER.color;
    ctx.shadowBlur = 16;
    ctx.strokeStyle = PLAYER.color;
    ctx.lineWidth = 2.5;

    // 몸체
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.stroke();

    // 총구 (조준 방향 표시)
    ctx.beginPath();
    ctx.moveTo(this.radius * 0.4, 0);
    ctx.lineTo(this.radius + 8, 0);
    ctx.stroke();

    ctx.restore();
  }
}
