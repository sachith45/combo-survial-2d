/**
 * state.js
 * Seven-state finite state machine with enter/exit hooks and transition guard.
 */

const GAME_STATES = Object.freeze({
  MENU: 'MENU',
  TUTORIAL: 'TUTORIAL',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_UP: 'LEVEL_UP',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
});

class StateManager {
  constructor(initialState = GAME_STATES.MENU) {
    this.states = new Map();
    this.currentState = null;
    this._isTransitioning = false;

    if (initialState) {
      this.currentState = initialState;
    }
  }

  /**
   * Registers lifecycle hooks for a state.
   */
  register(stateName, handlers = {}) {
    if (!Object.values(GAME_STATES).includes(stateName)) {
      throw new Error(`Unknown game state: ${stateName}`);
    }
    this.states.set(stateName, {
      enter: handlers.enter || (() => {}),
      exit: handlers.exit || (() => {}),
      update: handlers.update || (() => {}),
      render: handlers.render || (() => {}),
    });
  }

  /**
   * Transitions to nextState with re-entrancy and same-state guards.
   */
  setState(nextState, payload = null) {
    if (!Object.values(GAME_STATES).includes(nextState)) {
      console.warn(`Invalid state transition target: ${nextState}`);
      return false;
    }

    if (this._isTransitioning) {
      console.warn(`Blocked re-entrant transition to ${nextState} while transitioning.`);
      return false;
    }

    if (this.currentState === nextState) {
      return false;
    }

    this._isTransitioning = true;
    const prevState = this.currentState;

    try {
      const prevHandler = this.states.get(prevState);
      if (prevHandler) {
        prevHandler.exit(nextState, payload);
      }

      this.currentState = nextState;

      const nextHandler = this.states.get(nextState);
      if (nextHandler) {
        nextHandler.enter(prevState, payload);
      }
    } finally {
      this._isTransitioning = false;
    }

    return true;
  }

  update(dt) {
    const handler = this.states.get(this.currentState);
    if (handler) {
      handler.update(dt);
    }
  }

  render(renderer) {
    const handler = this.states.get(this.currentState);
    if (handler) {
      handler.render(renderer);
    }
  }
}
