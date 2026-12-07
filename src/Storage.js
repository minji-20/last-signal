// localStorage는 시크릿 모드/차단 설정에서 예외를 던질 수 있으므로 항상 감싼다.
// 저장이 실패해도 게임은 정상 동작해야 한다 (최고 기록만 유지되지 않을 뿐).
const KEY = 'last-signal:best';

export function loadBest() {
  try {
    return Number(localStorage.getItem(KEY)) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(score) {
  try {
    localStorage.setItem(KEY, String(score));
  } catch {
    /* 저장 불가 환경: 무시 */
  }
}
