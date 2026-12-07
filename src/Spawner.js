import { SPAWN, WORLD } from './config.js';
import { Enemy } from './Enemy.js';
import { weightedPick } from './math.js';

// "언제, 무엇을, 어디에" 스폰할지만 결정한다. 난이도 곡선은 전부 SPAWN 설정에서 온다.
export class Spawner {
  constructor() {
    this.timer = SPAWN.interval.start;
  }

  currentInterval(elapsed) {
    const { start, min, decay } = SPAWN.interval;
    return min + (start - min) * Math.exp(-elapsed / decay);
  }

  speedMultiplier(elapsed) {
    const { perSecond, max } = SPAWN.speedRamp;
    return Math.min(max, 1 + elapsed * perSecond);
  }

  currentWeights(elapsed) {
    let weights = SPAWN.phases[0].weights;
    for (const phase of SPAWN.phases) {
      if (elapsed >= phase.from) weights = phase.weights;
    }
    return weights;
  }

  // 이번 프레임에 새로 생긴 적 배열을 반환
  update(dt, elapsed) {
    const spawned = [];
    this.timer -= dt;
    while (this.timer <= 0) {
      this.timer += this.currentInterval(elapsed);
      const type = weightedPick(this.currentWeights(elapsed));
      const { x, y } = this.randomEdgePoint();
      const enemy = new Enemy(type, x, y);
      enemy.speed *= this.speedMultiplier(elapsed);
      spawned.push(enemy);
    }
    return spawned;
  }

  // 화면 네 변 중 하나의 바깥쪽 임의 지점
  randomEdgePoint() {
    const m = SPAWN.edgeMargin;
    const side = Math.floor(Math.random() * 4);
    switch (side) {
      case 0: return { x: Math.random() * WORLD.width, y: -m };
      case 1: return { x: WORLD.width + m, y: Math.random() * WORLD.height };
      case 2: return { x: Math.random() * WORLD.width, y: WORLD.height + m };
      default: return { x: -m, y: Math.random() * WORLD.height };
    }
  }
}
