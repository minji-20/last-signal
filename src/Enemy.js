import { ENEMY_TYPES } from './config.js';

// 모든 적은 같은 클래스. 차이는 ENEMY_TYPES의 데이터뿐이다.
export class Enemy {
  constructor(typeKey, x, y) {
    const t = ENEMY_TYPES[typeKey];
    this.type = typeKey;
    this.def = t;
    this.x = x;
    this.y = y;
    this.radius = t.radius;
    this.speed = t.speed;
    this.hp = t.hp;
    this.dead = false;
    this.flash = 0;               // 피격 시 하얗게 번쩍이는 시간
    this.spin = Math.random() * Math.PI * 2;
  }

  update(dt, target) {
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    this.x += (dx / dist) * this.speed * dt;
    this.y += (dy / dist) * this.speed * dt;
    this.heading = Math.atan2(dy, dx);
    this.spin += dt * 1.5;
    this.flash = Math.max(0, this.flash - dt);
  }

  // 남은 체력이 0 이하가 되면 true (처치됨)
  takeDamage(amount) {
    this.hp -= amount;
    this.flash = 0.08;
    if (this.hp <= 0) this.dead = true;
    return this.dead;
  }

  draw(ctx) {
    const color = this.flash > 0 ? '#ffffff' : this.def.color;
    const r = this.radius;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();

    switch (this.def.shape) {
      case 'triangle':
        // 진행 방향을 가리키는 삼각형 → 돌격형임이 한눈에 보이게
        ctx.rotate(this.heading ?? 0);
        ctx.moveTo(r, 0);
        ctx.lineTo(-r * 0.8, r * 0.75);
        ctx.lineTo(-r * 0.8, -r * 0.75);
        ctx.closePath();
        break;
      case 'square':
        ctx.rotate(this.spin * 0.4);
        ctx.rect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
        break;
      default:
        ctx.arc(0, 0, r, 0, Math.PI * 2);
    }
    // 저렴한 glow: shadowBlur(적이 많으면 무거움) 대신 굵고 옅은 선을 먼저 깔고 얇은 선을 덧그린다
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 탱커는 남은 체력을 안쪽 채움으로 표시
    if (this.def.shape === 'square') {
      const ratio = Math.max(0, this.hp / this.def.hp);
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = color;
      const s = r * 1.6 * ratio;
      ctx.fillRect(-s / 2, -s / 2, s, s);
    }
    ctx.restore();
  }
}
