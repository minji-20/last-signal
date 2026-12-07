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
