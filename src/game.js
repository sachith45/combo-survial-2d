/**
 * game.js
 * Core game state machine, update loop, and orchestration.
 */

class Game {
  constructor(renderer) {
    this.renderer = renderer;
    this.running = false;
    this.lastTime = 0;
    this.elapsedTime = 0;
    this._loop = this._loop.bind(this);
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
  }

  render() {
    this.renderer.clear();
    this.renderer.drawNeonGrid(this.elapsedTime);
    this.renderer.drawTitle(this.elapsedTime);
  }
}
