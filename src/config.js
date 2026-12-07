// 게임 전체의 튜닝 값을 한곳에 모은다.
// 밸런스 조정은 이 파일만 고치면 되도록 하는 것이 목표.

export const WORLD = {
  width: 960,
  height: 540,
};

export const COLORS = {
  background: '#05060a',
  grid: 'rgba(34, 229, 255, 0.07)',
  gridSize: 40,
  crosshair: '#22e5ff',
};

export const PLAYER = {
  radius: 12,
  speed: 260,          // px/s
  fireInterval: 0.12,  // 초당 약 8발
  color: '#22e5ff',
  maxHp: 3,
  invulnTime: 1.0,     // 피격 후 무적 시간(초)
  knockbackRadius: 120, // 피격 시 이 반경 안의 적을
  knockbackDistance: 150, // 이만큼 밀어낸다 (기본형 기준 약 1.5초 거리 → 무적 1초보다 길게)
};

// 적 종류는 데이터로만 정의한다. 새 적 = 항목 하나 추가.
export const ENEMY_TYPES = {
  basic: { radius: 13, speed: 95,  hp: 2, score: 10, color: '#ff3bd4', shape: 'circle' },
  runner: { radius: 10, speed: 175, hp: 1, score: 15, color: '#ffa024', shape: 'triangle' },
  tank:  { radius: 22, speed: 55,  hp: 9, score: 30, color: '#ff4040', shape: 'square' },
};

// 시간 기반 난이도: 경과 시간(from, 초)에 따라 등장 가중치가 바뀐다.
export const SPAWN = {
  phases: [
    { from: 0,  weights: { basic: 1 } },
    { from: 30, weights: { basic: 3, runner: 2 } },
    { from: 60, weights: { basic: 3, runner: 2, tank: 1 } },
  ],
  // 스폰 간격: start에서 시작해 min으로 지수적으로 수렴 (decay초 지나면 차이가 약 37%로)
  interval: { start: 1.1, min: 0.22, decay: 80 },
  edgeMargin: 30,      // 화면 밖 몇 px에서 등장할지
};

export const SCORE = {
  perSecond: 1,
};

export const BULLET = {
  radius: 3.5,
  speed: 720,          // px/s
  lifetime: 1.2,       // 초
  damage: 1,
  color: '#eaffff',
};

// 프레임이 크게 밀렸을 때(탭 전환 등) 물체가 순간이동하지 않도록 dt 상한을 둔다.
export const MAX_DT = 1 / 20;
