/**
 * game.js
 * Core game state machine, update loop, and orchestration.
 */

class Game {
  constructor(renderer, input) {
    this.renderer = renderer;
    this.input = input;
    this.stateManager = new StateManager(GAME_STATES.MENU);
    this.running = false;
    this.lastTime = 0;
    this.elapsedTime = 0;
    this._loop = this._loop.bind(this);

    this._registerStates();
  }

  _registerStates() {
    const sm = this.stateManager;

    sm.register(GAME_STATES.MENU, {
      enter: () => {},
      exit: () => {},
      update: () => {
        if (this.input.justPressed('Enter') || this.input.justPressed('Space')) {
          sm.setState(GAME_STATES.PLAYING);
        } else if (this.input.justPressed('KeyT')) {
          sm.setState(GAME_STATES.TUTORIAL);
        }
      },
      render: (r) => {
        r.drawStateScreen(
          'MENU',
          'COMBO SURVIVAL 2D',
          ['Press [Enter] or [Space] to Play', 'Press [T] for Tutorial'],
          CONFIG.COLORS.PLAYER
        );
      },
    });

    sm.register(GAME_STATES.TUTORIAL, {
      update: () => {
        if (this.input.justPressed('Enter') || this.input.justPressed('Space')) {
          sm.setState(GAME_STATES.PLAYING);
        } else if (this.input.justPressed('Escape')) {
          sm.setState(GAME_STATES.MENU);
        }
      },
      render: (r) => {
        r.drawStateScreen(
          'TUTORIAL',
          'WASD to Move • Mouse to Aim • Space to Dash',
          ['Press [Enter] or [Space] to Start', 'Press [Esc] to return to Menu'],
          CONFIG.COLORS.COMBO_ACCENT
        );
      },
    });

    sm.register(GAME_STATES.PLAYING, {
      update: () => {
        if (this.input.justPressed('Escape') || this.input.justPressed('KeyP')) {
          sm.setState(GAME_STATES.PAUSED);
        } else if (this.input.justPressed('KeyL')) {
          sm.setState(GAME_STATES.LEVEL_UP);
        } else if (this.input.justPressed('KeyG')) {
          sm.setState(GAME_STATES.GAME_OVER);
        } else if (this.input.justPressed('KeyV')) {
          sm.setState(GAME_STATES.VICTORY);
        }
      },
      render: (r) => {
        r.drawStateScreen(
          'PLAYING',
          'Arena Active',
          [
            'Press [P] or [Esc] to Pause',
            'Press [L] Level Up • [G] Game Over • [V] Victory',
          ],
          CONFIG.COLORS.PLAYER
        );
      },
    });

    sm.register(GAME_STATES.PAUSED, {
      update: () => {
        if (this.input.justPressed('Escape') || this.input.justPressed('KeyP')) {
          sm.setState(GAME_STATES.PLAYING);
        } else if (this.input.justPressed('KeyM')) {
          sm.setState(GAME_STATES.MENU);
        }
      },
      render: (r) => {
        r.drawStateScreen(
          'PAUSED',
          'Game Paused',
          ['Press [P] or [Esc] to Resume', 'Press [M] for Menu'],
          CONFIG.COLORS.TEXT_MUTED
        );
      },
    });

    sm.register(GAME_STATES.LEVEL_UP, {
      update: () => {
        if (
          this.input.justPressed('Digit1') ||
          this.input.justPressed('Digit2') ||
          this.input.justPressed('Digit3') ||
          this.input.justPressed('Enter')
        ) {
          sm.setState(GAME_STATES.PLAYING);
        }
      },
      render: (r) => {
        r.drawStateScreen(
          'LEVEL UP',
          'Choose an Upgrade',
          ['Press [1], [2], [3], or [Enter] to Continue'],
          CONFIG.COLORS.PROJECTILE
        );
      },
    });

    sm.register(GAME_STATES.GAME_OVER, {
      update: () => {
        if (this.input.justPressed('KeyR') || this.input.justPressed('Enter')) {
          sm.setState(GAME_STATES.PLAYING);
        } else if (this.input.justPressed('KeyM')) {
          sm.setState(GAME_STATES.MENU);
        }
      },
      render: (r) => {
        r.drawStateScreen(
          'GAME OVER',
          'You Were Overwhelmed',
          ['Press [R] or [Enter] to Retry', 'Press [M] for Menu'],
          CONFIG.COLORS.ENEMY_BASE
        );
      },
    });

    sm.register(GAME_STATES.VICTORY, {
      update: () => {
        if (this.input.justPressed('KeyR')) {
          sm.setState(GAME_STATES.PLAYING);
        } else if (this.input.justPressed('Enter') || this.input.justPressed('KeyM')) {
          sm.setState(GAME_STATES.MENU);
        }
      },
      render: (r) => {
        r.drawStateScreen(
          'VICTORY',
          'Arena Cleared!',
          ['Press [R] to Play Again', 'Press [Enter] or [M] for Menu'],
          CONFIG.COLORS.COMBO_ACCENT
        );
      },
    });
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    requestAnimationFrame(this._loop);
  }

  _loop(now) {
    if (!this.running) return;

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), CONFIG.TIMERS.MAX_DT);

    this.update(dt);
    this.render();

    requestAnimationFrame(this._loop);
  }

  update(dt) {
    this.elapsedTime += dt;
    this.stateManager.update(dt);
    this.input.endFrame();
  }

  render() {
    this.renderer.clear();
    this.renderer.drawNeonGrid(this.elapsedTime);
    this.stateManager.render(this.renderer);
  }
}
