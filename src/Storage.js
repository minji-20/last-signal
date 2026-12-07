// localStorage는 시크릿 모드/차단 설정에서 예외를 던질 수 있으므로 항상 감싼다.
// 저장이 실패해도 게임은 정상 동작해야 한다 (값만 유지되지 않을 뿐).
const PREFIX = 'last-signal:';

function read(key) {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, String(value));
  } catch {
    /* 저장 불가 환경: 무시 */
  }
}

export const loadBest = () => Number(read('best')) || 0;
export const saveBest = (score) => write('best', score);

export const loadMuted = () => read('muted') === '1';
export const saveMuted = (muted) => write('muted', muted ? '1' : '0');
