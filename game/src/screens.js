// Title, pause and end overlays. It only moves text and body state; the game
// decides when a run begins and calls the right screen.
export class Screens {
  constructor(onPlay, onResume, onRestart) {
    this.body = document.body;
    this.titleButton = document.getElementById('play-button');
    this.resumeButton = document.getElementById('resume-button');
    this.pauseScreen = document.getElementById('pause-screen');
    this.endKicker = document.getElementById('end-kicker');
    this.endTitle = document.getElementById('end-title');
    this.endReason = document.getElementById('end-reason');
    this.endCrystals = document.getElementById('end-crystals');
    this.endCrumbles = document.getElementById('end-crumbles');
    this.restartButton = document.getElementById('restart-button');

    this.titleButton.addEventListener('click', (event) => {
      event.stopPropagation();
      onPlay();
    });
    this.resumeButton.addEventListener('click', (event) => {
      event.stopPropagation();
      onResume();
    });
    this.pauseScreen.addEventListener('click', () => onResume());
    this.restartButton.addEventListener('click', (event) => {
      event.stopPropagation();
      onRestart();
    });
  }

  setState(state) {
    this.body.dataset.state = state;
  }

  showEnd({ win, reason, crystals, crumbles, title = 'You fell' }) {
    this.setState('over');
    this.endKicker.textContent = win ? 'Twelve suns in your hands' : 'The rim gave way';
    this.endTitle.textContent = win ? 'The sun is yours' : title;
    this.endReason.textContent = reason;
    this.endCrystals.textContent = String(crystals);
    this.endCrumbles.textContent = String(crumbles);
  }
}
