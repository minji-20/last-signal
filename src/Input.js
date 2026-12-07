// 입력 장치(키보드/마우스)를 "게임 의도"로 번역하는 계층.
// 게임 로직은 getMoveAxis(), aim, isFiring()만 사용하므로,
// 나중에 터치 조이스틱을 붙일 때 이 모듈만 확장하면 된다.
export class Input {
  constructor(canvas, viewport) {
    this.viewport = viewport;
    this.keysDown = new Set();
    this.keysPressed = new Set(); // 이번 프레임에 새로 눌린 키
    this.aim = { x: 0, y: 0 };
    this.mouseDown = false;
    this.mouseClicked = false;

    window.addEventListener('keydown', (e) => {
      if (!this.keysDown.has(e.code)) this.keysPressed.add(e.code);
      this.keysDown.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keysDown.delete(e.code));

    // 창 밖에서 키/버튼을 떼면 이벤트가 안 오므로 포커스를 잃으면 초기화
    window.addEventListener('blur', () => {
      this.keysDown.clear();
      this.mouseDown = false;
    });

    window.addEventListener('mousemove', (e) => {
      this.aim = viewport.screenToWorld(e.clientX, e.clientY);
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      this.mouseDown = true;
      this.mouseClicked = true;
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  isDown(code) {
    return this.keysDown.has(code);
  }

  wasPressed(code) {
    return this.keysPressed.has(code);
  }

  // 정규화된 이동 방향 (대각선이 더 빨라지지 않도록)
  getMoveAxis() {
    let x = 0;
    let y = 0;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
    if (this.isDown('KeyW') || this.isDown('ArrowUp')) y -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) y += 1;
    const len = Math.hypot(x, y);
    return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  }

  isFiring() {
    return this.mouseDown;
  }

  // 프레임 끝에서 호출: "이번 프레임에만 유효한" 입력을 비운다.
  endFrame() {
    this.keysPressed.clear();
    this.mouseClicked = false;
  }
}
