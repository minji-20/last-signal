// 이펙트 전용 시스템: 파편 파티클 + 떠오르는 텍스트.
// 게임 판정에는 관여하지 않으므로 Game과 분리해 두었다.
export class Particles {
  constructor() {
    this.items = [];
    this.texts = [];
  }

  clear() {
    this.items.length = 0;
    this.texts.length = 0;
  }

  burst(x, y, color, count = 12, speed = 220, size = 2.5) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      const life = 0.35 + Math.random() * 0.35;
      this.items.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life, maxLife: life,
        size: size * (0.6 + Math.random() * 0.8),
        color,
      });
    }
  }

  floatText(x, y, text, color) {
    this.texts.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  update(dt) {
    const drag = Math.exp(-4 * dt); // 프레임레이트와 무관한 감속
    for (const p of this.items) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= drag;
      p.vy *= drag;
      p.life -= dt;
    }
    for (const t of this.texts) {
      t.y -= 40 * dt;
      t.life -= dt;
    }
    // 수명이 다한 것 제거 (in-place로 GC 부담을 줄임)
    compact(this.items);
    compact(this.texts);
  }

  draw(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter'; // 겹칠수록 밝아져 네온 느낌
    for (const p of this.items) {
      ctx.globalAlpha = p.life / p.maxLife;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.restore();

    ctx.save();
    ctx.font = "bold 14px 'Orbitron', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, (t.life / t.maxLife) * 2);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }
}

function compact(arr) {
  let w = 0;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i].life > 0) arr[w++] = arr[i];
  }
  arr.length = w;
}
