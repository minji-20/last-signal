import { Game } from './Game.js';

const game = new Game(document.getElementById('game'));
game.start();

// 디버깅용: 브라우저 콘솔에서 window.game으로 상태 확인
window.game = game;
