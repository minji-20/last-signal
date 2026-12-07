import { PLAYER, WORLD, ITEM_TYPES } from './config.js';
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
    // 시간제 버프: 남은 시간(초). 0이면 비활성
    this.buffs = { rapid: 0, triple: 0 };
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

  // 회복 성공 시 true, 이미 가득 찼으면 false
  heal() {
    if (this.hp >= PLAYER.maxHp) return false;
    this.hp += 1;
    return true;
  }

  // 같은 버프를 다시 먹으면 시간이 갱신된다 (누적 X)
  addBuff(type) {
    this.buffs[type] = ITEM_TYPES[type].duration;
  }

  // 새로 발사된 총알 배열을 반환한다. 총알 목록 관리는 Game의 책임.
  update(dt, input) {
    const move = input.getMoveAxis();
    this.x = clamp(this.x + move.x * PLAYER.speed * dt, this.radius, WORLD.width - this.radius);
    this.y = clamp(this.y + move.y * PLAYER.speed * dt, this.radius, WORLD.height - this.radius);

    this.aimAngle = Math.atan2(input.aim.y - this.y, input.aim.x - this.x);
    this.invuln = Math.max(0, this.invuln - dt);
    for (const k in this.buffs) this.buffs[k] = Math.max(0, this.buffs[k] - dt);

    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (input.isFiring() && this.fireCooldown === 0) {
      const mult = this.buffs.rapid > 0 ? ITEM_TYPES.rapid.fireIntervalMult : 1;
      this.fireCooldown = PLAYER.fireInterval * mult;
      return this.fire();
    }
    return [];
  }

  fire() {
    const muzzle = this.radius + 6;
    const bx = this.x + Math.cos(this.aimAngle) * muzzle;
    const by = this.y + Math.sin(this.aimAngle) * muzzle;
    const spread = ITEM_TYPES.triple.spread;
    const angles = this.buffs.triple > 0 ? [-spread, 0, spread] : [0];
    return angles.map((a) => new Bullet(bx, by, this.aimAngle + a));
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

    // 총구 (조준 방향 표시). 3갈래 버프 중엔 총구도 3개
    ctx.beginPath();
    const barrels = this.buffs.triple > 0 ? [-0.35, 0, 0.35] : [0];
    for (const a of barrels) {
      ctx.moveTo(Math.cos(a) * this.radius * 0.4, Math.sin(a) * this.radius * 0.4);
      ctx.lineTo(Math.cos(a) * (this.radius + 8), Math.sin(a) * (this.radius + 8));
    }
    ctx.stroke();

    ctx.restore();
  }
}
