import { Game } from './Game.js';

// 마우스 같은 정밀 포인터가 전혀 없는 기기 = 터치 전용(휴대폰/태블릿)
const touchOnly =
  window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches;

if (touchOnly) {
  // 게임은 시작하지 않고 HTML 안내만 보여준다 (터치 조작은 추후 Input 확장으로 지원 예정)
  document.body.classList.add('touch-only');
} else {
  // 웹폰트는 DOM에서 쓰여야 내려받아지는데, 캔버스에서만 쓰므로 직접 로드를 요청한다.
  // 로드 전에는 대체 폰트로 그려지고, 매 프레임 다시 그리므로 로드되면 자동 반영된다.
  document.fonts?.load('700 16px Orbitron').catch(() => {});

  const game = new Game(document.getElementById('game'));
  game.start();

  // 디버깅용: 브라우저 콘솔에서 window.game으로 상태 확인
  window.game = game;
}
