/**
 * entities/pickups.js
 * Energy orbs with pulsing animation, lifetime despawn, chain-collect bonuses,
 * combo window extension, energy gain, and Surge (score boost + short shield).
 */

class EnergyOrb {
  constructor(x, y, lifetime = 8.0) {
    this.x = x;
    this.y = y;
    this.radius = 16;
    this.scale = 2.6;
    this.lifetime = lifetime;
    this.age = 0;
    this.expired = false;
  }

  update(dt) {
    this.age += dt;
    if (this.age >= this.lifetime) {
      this.expired = true;
    }
  }

  render(ctx) {
    const remaining = this.lifetime - this.age;
    if (remaining < 2.0 && Math.floor(remaining * 10) % 2 === 0) {
      return; // blink before despawn
    }

    const pulse = 1 + 0.14 * Math.sin(this.age * 6);
    drawSprite(ctx, 'energy_orb', this.x, this.y, {
      scale: this.scale * pulse,
      glowColor: CONFIG.COLORS.COMBO_ACCENT,
      glowBlur: 12,
    });
  }
}

class PickupSystem {
  constructor() {
    this.orbs = [];
    this.spawnTimer = 0;
    this.spawnInterval = 3.2;
    this.maxOrbs = 4;
    this.chainCount = 0;
    this.chainTimer = 0;
  }

  reset() {
    this.orbs = [];
    this.spawnTimer = 1.2;
    this.chainCount = 0;
    this.chainTimer = 0;
  }

  update(dt, levelConfig, blockers, player) {
    const entities = (levelConfig && levelConfig.entities) || [];
    if (!entities.includes('energy_orb')) return;

    if (this.chainTimer > 0) {
      this.chainTimer -= dt;
      if (this.chainTimer <= 0) {
        this.chainCount = 0;
      }
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.orbs.length < this.maxOrbs) {
      this.spawnTimer = this.spawnInterval;
      this._spawnOrb(levelConfig, blockers, player);
    }

    for (let i = this.orbs.length - 1; i >= 0; i--) {
      this.orbs[i].update(dt);
      if (this.orbs[i].expired) {
        this.orbs.splice(i, 1);
      }
    }
  }

  _spawnOrb(levelConfig, blockers, player) {
    const marginX = 64;
    const minY = 96;
    const maxY = CONFIG.CANVAS.HEIGHT - 56;

    // Level 3: risk/reward placement near blocker lanes
    if (levelConfig.riskRewardOrbs && blockers.length > 0) {
      const b = blockers[Math.floor(Math.random() * blockers.length)];
      const ox = Math.max(marginX, Math.min(CONFIG.CANVAS.WIDTH - marginX, b.x + (Math.random() - 0.5) * 90));
      const oy = Math.max(minY, Math.min(maxY, b.y + (Math.random() - 0.5) * 90));
      this.orbs.push(new EnergyOrb(ox, oy));
      return;
    }

    for (let attempt = 0; attempt < 10; attempt++) {
      const x = marginX + Math.random() * (CONFIG.CANVAS.WIDTH - marginX * 2);
      const y = minY + Math.random() * (maxY - minY);
      const farFromPlayer = Math.hypot(x - player.x, y - player.y) > 80;
      const farFromBlockers = blockers.every((b) => Math.hypot(x - b.x, y - b.y) > 48);
      if (farFromPlayer && farFromBlockers) {
        this.orbs.push(new EnergyOrb(x, y));
        return;
      }
    }
  }

  checkPickups(player, comboSystem, meters, effects) {
    let triggeredSurge = false;

    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const orb = this.orbs[i];
      if (Math.hypot(player.x - orb.x, player.y - orb.y) <= player.radius + orb.radius) {
        this.orbs.splice(i, 1);

        // Chain-collect bonus
        this.chainCount += 1;
        this.chainTimer = 2.2;
        const chainBonus = (this.chainCount - 1) * 50;

        // Extend combo window
        if (comboSystem.combo > 0) {
          comboSystem.timer = Math.min(comboSystem.windowDuration, comboSystem.timer + 1.2);
        }

        comboSystem.registerSuccess(orb.x, orb.y - 18, 75 + chainBonus);
        meters.energy = Math.min(100, meters.energy + 25);
        effects.emitEnergySparkle(orb.x, orb.y);

        // Full energy triggers Surge: score boost + short shield
        if (meters.energy >= 100) {
          meters.energy = 0;
          player.shieldTimer = 3.5;
          comboSystem.registerSuccess(player.x, player.y - 36, 500);
          effects.emitComboBurst(player.x, player.y, 5);
          triggeredSurge = true;
        }
      }
    }

    return triggeredSurge;
  }

  render(ctx) {
    for (const orb of this.orbs) {
      orb.render(ctx);
    }
  }
}
