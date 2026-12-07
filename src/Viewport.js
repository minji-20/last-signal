import { WORLD } from './config.js';

// 고정 논리 해상도(960x540)를 브라우저 창에 비율 유지로 맞춘다.
// 게임 코드는 항상 논리 좌표만 다루고, 화면 크기/DPI는 여기서만 신경 쓴다.
export class Viewport {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = 1;
    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.scale = Math.min(window.innerWidth / WORLD.width, window.innerHeight / WORLD.height);

    const cssWidth = Math.floor(WORLD.width * this.scale);
    const cssHeight = Math.floor(WORLD.height * this.scale);
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;

    // 백버퍼는 실제 픽셀 수만큼 잡아서 고해상도 화면에서도 선명하게 그린다.
    this.canvas.width = Math.floor(cssWidth * dpr);
    this.canvas.height = Math.floor(cssHeight * dpr);
    this.pixelScale = this.canvas.width / WORLD.width;
  }

  // 매 프레임 렌더 시작 시 호출: 이후 그리기는 모두 논리 좌표로.
  applyTransform() {
    this.ctx.setTransform(this.pixelScale, 0, 0, this.pixelScale, 0, 0);
  }

  // 마우스 등 화면 좌표 → 게임 논리 좌표
  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * WORLD.width,
      y: ((clientY - rect.top) / rect.height) * WORLD.height,
    };
  }
}
