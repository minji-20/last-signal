// 밸런스 검증용 헤드리스 시뮬레이션.
// 사용법: 로컬 서버에서 게임을 연 뒤 브라우저 콘솔에서
//   const { runBalanceSim } = await import('/tools/balance-sim.js');
//   runBalanceSim(window.game, { runs: 12 });
//
// 렌더링 없이 고정 dt(1/60초)로 updateRun만 반복해 수 분짜리 판을 1초 내로 돌린다.
// 봇은 "가장 가까운 적을 완벽 조준 + 주변 적에게서 멀어지기 + 아이템 쪽으로 약간 이동".
// 조준과 반응이 사람보다 훨씬 좋으므로, 봇 생존 시간은 '사람이 도달할 수 있는 상한' 정도로 해석한다.

import { saveBest } from '../src/Storage.js';

function createBot(game) {
  return {
    aim: { x: 0, y: 0 },
    isFiring: () => true,
    wasPressed: () => false,
    endFrame() {},
    getMoveAxis() {
      const p = game.player;
      let fx = 0;
      let fy = 0;
      let nearest = null;
      let nearestDist = Infinity;

      for (const e of game.enemies) {
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < nearestDist) {
          nearestDist = d;
          nearest = e;
        }
        if (d < 220) {
          // 가까울수록 강하게 밀어냄 (1/d²)
          fx += (dx / d / d) * 100;
          fy += (dy / d / d) * 100;
        }
      }
      for (const it of game.items) {
        const dx = it.x - p.x;
        const dy = it.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 200) {
          fx += (dx / d) * 0.6;
          fy += (dy / d) * 0.6;
        }
      }
      // 구석에 몰리지 않도록 중앙으로 약하게 당김
      fx += ((480 - p.x) / 480) * 0.4;
      fy += ((270 - p.y) / 270) * 0.4;

      if (nearest) this.aim = { x: nearest.x, y: nearest.y };
      const len = Math.hypot(fx, fy);
      return len > 0.05 ? { x: fx / len, y: fy / len } : { x: 0, y: 0 };
    },
  };
}

export function runBalanceSim(game, { runs = 12, maxTime = 600 } = {}) {
  const realInput = game.input;
  const realSound = game.sound;
  game.sound = { unlock() {}, play() {}, muted: true }; // 시뮬레이션 중엔 무음
  const realBest = game.best;
  const results = [];
  const dt = 1 / 60;

  for (let i = 0; i < runs; i++) {
    game.startRun();
    game.input = createBot(game);
    while (game.state === 'playing' && game.elapsed < maxTime) {
      game.updateRun(dt);
      game.updateEffects(dt);
    }
    results.push({ time: Math.round(game.elapsed), score: game.score, kills: game.kills });
  }

  game.input = realInput;
  game.sound = realSound;
  // 봇 기록이 실제 최고 기록을 덮어쓰지 않도록 원래 값으로 복구
  game.best = realBest;
  saveBest(realBest);
  game.setState('title');

  const times = results.map((r) => r.time).sort((a, b) => a - b);
  return {
    median: times[Math.floor(times.length / 2)],
    min: times[0],
    max: times[times.length - 1],
    results,
  };
}
