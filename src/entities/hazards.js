/**
 * entities/hazards.js
 * Periodic hazard zones with a 1.5s warning telegraph, active damage phase,
 * and cooldown, guaranteed never to spawn directly on the player without warning.
 */

class HazardZone {
  constructor(x, y, width = 96, height = 96) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;

    this.phase = 'warning'; // 'warning' -> 'active' -> 'cooldown'
    this.warningDuration = 1.5;
    this.activeDuration = 2.5;
    this.cooldownDuration = 0.6;
    this.timer = this.warningDuration;
    this.age = 0;
    this.expired = false;
  }

  update(dt) {
    this.age += dt;
    this.timer -= dt;

    if (this.timer <= 0) {
      if (this.phase === 'warning') {
        this.phase = 'active';
        this.timer = this.activeDuration;
      } else if (this.phase === 'active') {
        this.phase = 'cooldown';
        this.timer = this.cooldownDuration;
      } else {
        this.expired = true;
      }
    }
  }

  containsPlayer(player) {
    const halfW = this.width / 2;
    const halfH = this.height / 2;
    return (
      player.x + player.radius > this.x - halfW &&
      player.x - player.radius < this.x + halfW &&
      player.y + player.radius > this.y - halfH &&
      player.y - player.radius < this.y + halfH
    );
  }

  render(ctx) {
    const left = this.x - this.width / 2;
    const top = this.y - this.height / 2;

    ctx.save();

    if (this.phase === 'warning') {
      const blink = Math.floor(this.age * 10) % 2 === 0;
      ctx.strokeStyle = blink ? CONFIG.COLORS.ENEMY_BASE : CONFIG.COLORS.PROJECTILE;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(left, top, this.width, this.height);

      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(239, 71, 111, 0.12)';
      ctx.fillRect(left, top, this.width, this.height);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = blink ? CONFIG.COLORS.ENEMY_BASE : CONFIG.COLORS.PROJECTILE;
      ctx.fillText('!', this.x, this.y);
    } else if (this.phase === 'active') {
      const pulse = 0.28 + 0.12 * Math.sin(this.age * 12);
      ctx.fillStyle = `rgba(239, 71, 111, ${pulse.toFixed(3)})`;
      ctx.fillRect(left, top, this.width, this.height);

      ctx.strokeStyle = CONFIG.COLORS.ENEMY_BASE;
      ctx.lineWidth = 3;
      ctx.shadowColor = CONFIG.COLORS.ENEMY_BASE;
      ctx.shadowBlur = 12;
      ctx.strokeRect(left, top, this.width, this.height);
    } else {
      const alpha = Math.max(0, this.timer / this.cooldownDuration) * 0.25;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = CONFIG.COLORS.ENEMY_BASE;
      ctx.fillRect(left, top, this.width, this.height);
    }

    ctx.restore();
  }
}

class HazardSystem {
  constructor() {
    this.hazards = [];
    this.spawnTimer = 2.0;
    this.spawnInterval = 4.2;
    this.maxHazards = 3;
  }

  reset() {
    this.hazards = [];
    this.spawnTimer = 2.0;
  }

  update(dt, levelConfig, player, meters) {
    const entities = (levelConfig && levelConfig.entities) || [];
    if (!entities.includes('hazard_tile')) return;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.hazards.length < this.maxHazards) {
      this.spawnTimer = this.spawnInterval;
      this._spawnHazard(player);
    }

    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.update(dt);

      if (h.phase === 'active' && h.containsPlayer(player) && !player.isInvulnerable()) {
        meters.applyHit(22 * dt);
      }

      if (h.expired) {
        this.hazards.splice(i, 1);
      }
    }
  }

  _spawnHazard(player) {
    const marginX = 90;
    const minY = 120;
    const maxY = CONFIG.CANVAS.HEIGHT - 80;

    for (let attempt = 0; attempt < 12; attempt++) {
      const x = marginX + Math.random() * (CONFIG.CANVAS.WIDTH - marginX * 2);
      const y = minY + Math.random() * (maxY - minY);

      // Guarantee hazard never spawns directly on the player
      if (Math.hypot(x - player.x, y - player.y) >= 130) {
        this.hazards.push(new HazardZone(x, y));
        return;
      }
    }
  }

  render(ctx) {
    for (const h of this.hazards) {
      h.render(ctx);
    }
  }
}
