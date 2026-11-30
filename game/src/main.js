// Entry point: hand the canvas to the game, stage a screenshot if asked, and run
// the fixed-delta-free animation loop.
import { Game } from './game.js';

const canvas = document.getElementById('scene');
const game = new Game(canvas);
window.RUNTUH = game;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) game.stage(shot);

const clock = new THREE.Clock();
let frames = 0;

function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.05);
  game.update(dt);
  game.view.render();
  frames += 1;
  if (frames === 4) window.__runtuhReady = true;
}

tick();

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyR' && (game.state === 'over' || game.state === 'title')) {
    game.restart();
  }
});
