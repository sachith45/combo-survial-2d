/**
 * systems/spawner.js
 * Level-config-driven entity spawner for blockers and arena entities.
 */

class EntitySpawner {
  constructor() {
    this.blockers = [];
  }

  reset(levelConfig) {
    this.blockers = [];
    const entities = (levelConfig && levelConfig.entities) || [];

    if (entities.includes('blocker')) {
      const count = levelConfig.id >= 3 ? 5 : 3;
      for (let i = 0; i < count; i++) {
        this._spawnBlocker(i);
      }
    }
  }

  _spawnBlocker(index) {
    const axis = index % 2 === 0 ? 'horizontal' : 'vertical';
    const speed = (95 + index * 32) * (index % 3 === 0 ? -1 : 1);

    // Place away from center spawn (480, 270)
    const x =
      axis === 'horizontal'
        ? 160 + (index * 210) % (CONFIG.CANVAS.WIDTH - 320)
        : index % 4 === 1
          ? 200
          : CONFIG.CANVAS.WIDTH - 200;
    const y =
      axis === 'vertical'
        ? 140 + (index * 110) % (CONFIG.CANVAS.HEIGHT - 220)
        : index % 4 === 0
          ? 140
          : CONFIG.CANVAS.HEIGHT - 120;

    this.blockers.push(new Blocker({ x, y, axis, speed }));
  }

  update(dt) {
    for (const blocker of this.blockers) {
      blocker.update(dt);
    }
  }

  render(ctx) {
    for (const blocker of this.blockers) {
      blocker.render(ctx);
    }
  }
}
