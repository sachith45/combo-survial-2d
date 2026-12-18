/**
 * systems/spawner.js
 * Level-config-driven entity spawner with spawn-pattern validation
 * guaranteeing a safe path and player spawn clearance.
 */

class EntitySpawner {
  constructor() {
    this.blockers = [];
  }

  reset(levelConfig) {
    this.blockers = [];
    const entities = (levelConfig && levelConfig.entities) || [];

    if (entities.includes('blocker')) {
      const lanes = levelConfig.blockerLanes;
      if (Array.isArray(lanes) && lanes.length > 0) {
        for (const cfg of lanes) {
          const x = cfg.axis === 'horizontal' ? cfg.x : cfg.lane;
          const y = cfg.axis === 'vertical' ? cfg.y : cfg.lane;
          this.blockers.push(new Blocker({ x, y, axis: cfg.axis, speed: cfg.speed }));
        }
      } else {
        const count = levelConfig.id >= 3 ? 5 : 3;
        for (let i = 0; i < count; i++) {
          this._spawnBlocker(i);
        }
      }

      this.blockers = this.validateSpawnPattern(this.blockers);
    }
  }

  /**
   * Validates that no blocker spawns on the player's center start (480, 270)
   * and that parallel lanes maintain enough spacing for a safe path.
   */
  validateSpawnPattern(blockers) {
    const startX = CONFIG.CANVAS.WIDTH / 2;
    const startY = CONFIG.CANVAS.HEIGHT / 2;
    const minClearance = 96;
    const minLaneGap = 72;

    const validated = [];
    const usedHLanes = [];
    const usedVLanes = [];

    for (const b of blockers) {
      // Ensure safe distance from player spawn
      if (Math.hypot(b.x - startX, b.y - startY) < minClearance) {
        continue;
      }

      // Ensure parallel lanes don't overlap or seal off corridors
      if (b.axis === 'horizontal') {
        const tooClose = usedHLanes.some((ly) => Math.abs(ly - b.y) < minLaneGap);
        if (tooClose) continue;
        usedHLanes.push(b.y);
      } else {
        const tooClose = usedVLanes.some((lx) => Math.abs(lx - b.x) < minLaneGap);
        if (tooClose) continue;
        usedVLanes.push(b.x);
      }

      validated.push(b);
    }

    return validated;
  }

  _spawnBlocker(index) {
    const axis = index % 2 === 0 ? 'horizontal' : 'vertical';
    const speed = (95 + index * 32) * (index % 3 === 0 ? -1 : 1);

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
