/**
 * entities/zones.js
 * Contracting safe zone with animated neon boundary;
 * standing outside drains safety fast.
 */

class SafeZoneSystem {
  constructor() {
    this.active = false;
    this.cx = CONFIG.CANVAS.WIDTH / 2;
    this.cy = CONFIG.CANVAS.HEIGHT / 2;
    this.startRadius = 460;
    this.minRadius = 110;
    this.radius = this.startRadius;
    this.shrinkRate = 4.5; // px/sec
  }

  reset(levelConfig) {
    const entities = (levelConfig && levelConfig.entities) || [];
    this.active = entities.includes('shrinking_zone');
    this.radius = this.startRadius;

    if (this.active && levelConfig.duration > 0) {
      // Reach minRadius at ~90% of level duration so it's challenging but beatable
      this.shrinkRate = (this.startRadius - this.minRadius) / (levelConfig.duration * 0.9);
    }
  }

  update(dt, player, meters) {
    if (!this.active) return;

    if (this.radius > this.minRadius) {
      this.radius = Math.max(this.minRadius, this.radius - this.shrinkRate * dt);
    }

    const dist = Math.hypot(player.x - this.cx, player.y - this.cy);
    if (dist > this.radius && !player.isInvulnerable()) {
      meters.applyHit(28 * dt);
    }
  }

  render(ctx, elapsedTime = 0) {
    if (!this.active) return;

    ctx.save();

    // Dimmed danger tint outside the safe zone using evenodd rule
    ctx.fillStyle = 'rgba(239, 71, 111, 0.14)';
    ctx.beginPath();
    ctx.rect(0, 0, CONFIG.CANVAS.WIDTH, CONFIG.CANVAS.HEIGHT);
    ctx.arc(this.cx, this.cy, this.radius, 0, Math.PI * 2, true);
    ctx.fill('evenodd');

    // Animated pulsing boundary ring
    const pulse = 0.65 + 0.35 * Math.sin(elapsedTime * 5);
    ctx.strokeStyle = CONFIG.COLORS.ENEMY_BASE;
    ctx.lineWidth = 3;
    ctx.globalAlpha = pulse;
    ctx.shadowColor = CONFIG.COLORS.ENEMY_BASE;
    ctx.shadowBlur = 14;
    ctx.setLineDash([14, 8]);
    ctx.lineDashOffset = -elapsedTime * 32;
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, this.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }
}
