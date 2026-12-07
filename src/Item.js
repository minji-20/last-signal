import { ITEM, ITEM_TYPES } from './config.js';

export class Item {
  constructor(type, x, y) {
    this.type = type;
    this.def = ITEM_TYPES[type];
    this.x = x;
    this.y = y;
    this.radius = ITEM.radius + ITEM.pickupBonus; // 충돌용 (그리기는 ITEM.radius)
    this.life = ITEM.lifetime;
    this.age = 0;
    this.dead = false;
  }

  update(dt) {
    this.age += dt;
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
  }

  draw(ctx) {
    // 사라지기 2초 전부터 깜빡임
    if (this.life < 2 && Math.floor(this.life * 8) % 2 === 0) return;

    const r = ITEM.radius;
    const bob = Math.sin(this.age * 4) * 2;
    const color = this.def.color;

    ctx.save();
    ctx.translate(this.x, this.y + bob);
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;

    // 마름모 외곽
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.stroke();

    // 종류별 아이콘
    ctx.shadowBlur = 0;
    ctx.beginPath();
    switch (this.type) {
      case 'heal':
        ctx.rect(-1.5, -5, 3, 10);
        ctx.rect(-5, -1.5, 10, 3);
        ctx.fill();
        break;
      case 'rapid':
        // 번개 모양
        ctx.moveTo(1.5, -6);
        ctx.lineTo(-3, 1);
        ctx.lineTo(0, 1);
        ctx.lineTo(-1.5, 6);
        ctx.lineTo(3, -1);
        ctx.lineTo(0, -1);
        ctx.closePath();
        ctx.fill();
        break;
      case 'triple':
        for (const a of [-0.5, 0, 0.5]) {
          ctx.moveTo(0, 4);
          ctx.lineTo(Math.sin(a) * 7, 4 - Math.cos(a) * 9);
        }
        ctx.stroke();
        break;
    }
    ctx.restore();
  }
}
