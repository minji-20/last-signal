import { WORLD, PLAYER, ITEM_TYPES } from './config.js';

// 화면(UI) 그리기 전담. 게임 상태를 읽기만 하고 바꾸지 않는다.

const DISPLAY = "'Orbitron', 'Segoe UI', sans-serif"; // 영문 타이틀/숫자
const BODY = "'Segoe UI', 'Malgun Gothic', sans-serif"; // 한글 안내문
const CX = WORLD.width / 2;
const CY = WORLD.height / 2;

function text(ctx, str, x, y, { size = 16, color = '#cfefff', font = BODY, weight = '', align = 'center', glow = 0 } = {}) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = glow;
  }
  ctx.fillText(str, x, y);
  ctx.restore();
}

function dim(ctx, alpha = 0.65) {
  ctx.fillStyle = `rgba(2, 3, 8, ${alpha})`;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
}

// 0.5초 주기로 깜빡이는 안내 문구용
const blinkOn = (t) => Math.floor(t * 2) % 2 === 0;

function heart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 0.9, -s * 0.25, -s * 0.45, -s * 0.95, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 0.45, -s * 0.95, s * 0.9, -s * 0.25, 0, s * 0.35);
  ctx.closePath();
  ctx.lineWidth = 2;
  ctx.strokeStyle = filled ? '#ff3b6b' : 'rgba(255, 59, 107, 0.3)';
  if (filled) {
    ctx.shadowColor = '#ff3b6b';
    ctx.shadowBlur = 10;
    ctx.fillStyle = 'rgba(255, 59, 107, 0.35)';
    ctx.fill();
  }
  ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, game) {
  for (let i = 0; i < PLAYER.maxHp; i++) {
    heart(ctx, 30 + i * 30, 30, 22, i < game.player.hp);
  }

  if (game.sound.muted) drawSoundState(ctx, game);

  // 활성 버프: 이름 + 남은 시간 막대
  let y = 58;
  for (const [type, remaining] of Object.entries(game.player.buffs)) {
    if (remaining <= 0) continue;
    const def = ITEM_TYPES[type];
    text(ctx, def.label, 18, y, { size: 11, font: DISPLAY, align: 'left', color: def.color });
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(80, y - 3, 70, 6);
    ctx.fillStyle = def.color;
    ctx.fillRect(80, y - 3, 70 * (remaining / def.duration), 6);
    y += 18;
  }
  text(ctx, String(game.score), CX, 30, { size: 26, font: DISPLAY, weight: 'bold', glow: 8, color: '#eaffff' });
  text(ctx, `${game.elapsed.toFixed(1)}s`, WORLD.width - 20, 24, { size: 16, font: DISPLAY, align: 'right' });
  text(ctx, `BEST ${Math.max(game.best, game.score)}`, WORLD.width - 20, 46, {
    size: 12, font: DISPLAY, align: 'right', color: 'rgba(207, 239, 255, 0.6)',
  });
}

export function drawTitle(ctx, game) {
  text(ctx, 'LAST SIGNAL', CX, CY - 90, { size: 64, font: DISPLAY, weight: 'bold', color: '#22e5ff', glow: 24 });
  text(ctx, '끊기기 전까지, 버텨라', CX, CY - 38, { size: 18, color: 'rgba(207, 239, 255, 0.75)' });

  const lines = [
    ['WASD', '이동'],
    ['마우스', '조준'],
    ['클릭 (누르고 있기)', '발사'],
    ['ESC', '일시정지'],
    ['M', '소리 켜기/끄기'],
  ];
  lines.forEach(([key, desc], i) => {
    const y = CY + 18 + i * 26;
    text(ctx, key, CX - 12, y, { size: 15, align: 'right', color: '#22e5ff' });
    text(ctx, desc, CX + 12, y, { size: 15, align: 'left' });
  });

  drawSoundState(ctx, game);
  if (blinkOn(game.stateTime)) {
    text(ctx, '클릭해서 시작', CX, CY + 150, { size: 20, weight: 'bold', color: '#eaffff', glow: 10 });
  }
  if (game.best > 0) {
    text(ctx, `BEST ${game.best}`, CX, CY + 188, { size: 14, font: DISPLAY, color: 'rgba(207, 239, 255, 0.6)' });
  }
}

// 오른쪽 아래 소리 상태 표시 (꺼져 있을 때 더 눈에 띄게)
function drawSoundState(ctx, game) {
  const muted = game.sound.muted;
  text(ctx, muted ? 'SOUND OFF  [M]' : 'SOUND ON  [M]', WORLD.width - 16, WORLD.height - 16, {
    size: 11, font: DISPLAY, align: 'right',
    color: muted ? 'rgba(255, 59, 107, 0.8)' : 'rgba(207, 239, 255, 0.35)',
  });
}

export function drawPaused(ctx, game) {
  dim(ctx, 0.55);
  drawSoundState(ctx, game);
  text(ctx, 'PAUSED', CX, CY - 20, { size: 48, font: DISPLAY, weight: 'bold', color: '#22e5ff', glow: 18 });
  text(ctx, 'ESC 계속   ·   R 처음부터', CX, CY + 34, { size: 17 });
}

export function drawGameOver(ctx, game) {
  dim(ctx, 0.7);
  text(ctx, 'SIGNAL LOST', CX, CY - 100, { size: 52, font: DISPLAY, weight: 'bold', color: '#ff3bd4', glow: 22 });
  text(ctx, String(game.score), CX, CY - 22, { size: 44, font: DISPLAY, weight: 'bold', color: '#eaffff', glow: 10 });

  if (game.isNewRecord) {
    text(ctx, 'NEW RECORD!', CX, CY + 22, { size: 18, font: DISPLAY, weight: 'bold', color: '#ffe14d', glow: 12 });
  } else {
    text(ctx, `BEST ${game.best}`, CX, CY + 22, { size: 15, font: DISPLAY, color: 'rgba(207, 239, 255, 0.6)' });
  }

  text(ctx, `생존 ${game.elapsed.toFixed(1)}초   ·   처치 ${game.kills}`, CX, CY + 62, { size: 16 });

  if (game.canRestart && blinkOn(game.stateTime)) {
    text(ctx, '클릭 또는 R 로 재시작', CX, CY + 120, { size: 18, weight: 'bold', color: '#eaffff', glow: 8 });
  }
}
