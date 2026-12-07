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
  interval: { start: 0.9, min: 0.12, decay: 90 },
  // 후반 난이도: 시간이 지날수록 적 이동 속도가 선형으로 증가 (상한 있음)
  // → 스폰 간격이 바닥에 닿은 뒤에도 난이도가 계속 오르게 해 '무한히 버티는 판'을 막는다
  speedRamp: { perSecond: 1 / 150, max: 3.0 },
  edgeMargin: 30,      // 화면 밖 몇 px에서 등장할지
};

export const SCORE = {
  perSecond: 1,
  healWhenFull: 50,    // 체력이 가득 찬 상태에서 회복 아이템을 먹으면 대신 주는 점수
};

// 적 처치 시 아이템 드롭 확률 (적 종류별)
export const DROP_CHANCE = { basic: 0.08, runner: 0.1, tank: 0.45 };

export const ITEM = {
  radius: 10,
  lifetime: 9,         // 바닥에 남아 있는 시간(초). 마지막 2초는 깜빡임
  pickupBonus: 8,      // 줍기 판정을 살짝 넉넉하게
};

export const ITEM_TYPES = {
  heal:   { weight: 2, color: '#3bff8a', label: '+1 HP' },
  rapid:  { weight: 3, color: '#ffe14d', label: 'RAPID', duration: 10, fireIntervalMult: 0.45 },
  triple: { weight: 3, color: '#5b8cff', label: 'TRIPLE', duration: 10, spread: 0.2 },
};

export const FX = {
  shakeOnHit: 12,       // 피격 시 화면 흔들림 세기(px)
  shakeOnTankKill: 6,
  shakeDecay: 40,       // 초당 감소량
  hurtFlashTime: 0.25,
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
