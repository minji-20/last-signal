export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// 원-원 충돌. 제곱 거리로 비교해 sqrt를 피한다.
export const circlesOverlap = (a, b) => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius;
  return dx * dx + dy * dy < r * r;
};

// { key: weight } 객체에서 가중치 비율대로 key 하나를 고른다.
export const weightedPick = (weights, rand = Math.random) => {
  const entries = Object.entries(weights);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let roll = rand() * total;
  for (const [key, w] of entries) {
    roll -= w;
    if (roll < 0) return key;
  }
  return entries[entries.length - 1][0];
};
