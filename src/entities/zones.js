/**
 * entities/zones.js
 * Contracting and shifting safe zone with warned schedule and animated boundary;
 * standing outside drains safety fast.
 */

class SafeZoneSystem {
  constructor() {
    this.active = false;
    this.shifting = false;
    this.cx = CONFIG.CANVAS.WIDTH / 2;
    this.cy = CONFIG.CANVAS.HEIGHT / 2;
    this.startRadius = 460;
    this.minRadius = 110;
    this.radius = this.startRadius;
    this.shrinkRate = 4.5;

    // Shifting state
    this.shiftTimer = 8.0;
    this.shiftInterval = 10.0;
    this.warningTimer = 0;
    this.slideTimer = 0;
    this.slideDuration = 2.0;
    this.fromCx = this.cx;
    this.fromCy = this.cy;
    this.fromRadius = this.radius;
    this.targetCx = this.cx;
    this.targetCy = this.cy;
    this.targetRadius = this.radius;
  }

  reset(levelConfig) {
    const entities = (levelConfig && levelConfig.entities) || [];
    this.active = entities.includes('shrinking_zone') || entities.includes('shifting_zone');
    this.shifting = entities.includes('shifting_zone');
    this.cx = CONFIG.CANVAS.WIDTH / 2;
    this.cy = CONFIG.CANVAS.HEIGHT / 2;
    this.radius = this.startRadius;

    this.shiftTimer = 7.0;
    this.warningTimer = 0;
    this.slideTimer = 0;

    if (this.active && levelConfig.duration > 0) {
      this.shrinkRate = (this.startRadius - this.minRadius) / (levelConfig.duration * 0.9);
    }
  }

  update(dt, player, meters) {
    if (!this.active) return;

    if (this.radius > this.minRadius && this.slideTimer <= 0) {
      this.radius = Math.max(this.minRadius, this.radius - this.shrinkRate * dt);
    }

    if (this.shifting) {
      if (this.warningTimer > 0) {
        this.warningTimer -= dt;
        if (this.warningTimer <= 0) {
          this.slideTimer = this.slideDuration;
          this.fromCx = this.cx;
          this.fromCy = this.cy;
          this.fromRadius = this.radius;
        }
      } else if (this.slideTimer > 0) {
        this.slideTimer -= dt;
        const t = 1 - Math.max(0, this.slideTimer) / this.slideDuration;
        const ease = t * (2 - t);
        this.cx = this.fromCx + (this.targetCx - this.fromCx) * ease;
        this.cy = this.fromCy + (this.targetCy - this.fromCy) * ease;
        this.radius = this.fromRadius + (this.targetRadius - this.fromRadius) * ease;
        if (this.slideTimer <= 0) {
          this.shiftTimer = this.shiftInterval;
        }
      } else {
        this.shiftTimer -= dt;
        if (this.shiftTimer <= 0) {
          this._scheduleShift();
        }
      }
    }

    const dist = Math.hypot(player.x - this.cx, player.y - this.cy);
    if (dist > this.radius && !player.isInvulnerable()) {
      meters.applyHit(28 * dt);
    }
  }

  _scheduleShift() {
    this.warningTimer = 2.0;
    this.targetRadius = Math.max(120, Math.min(240, this.radius * (0.85 + Math.random() * 0.3)));
    const pad = this.targetRadius + 40;
    this.targetCx = pad + Math.random() * Math.max(40, CONFIG.CANVAS.WIDTH - pad * 2);
    this.targetCy = Math.max(120, pad * 0.7) + Math.random() * Math.max(40, CONFIG.CANVAS.HEIGHT - pad * 1.4);
  }

  render(ctx, elapsedTime = 0) {
    if (!this.active) return;

    ctx.save();

    // Dimmed danger tint outside the safe zone
    ctx.fillStyle = 'rgba(239, 71, 111, 0.14)';
    ctx.beginPath();
    ctx.rect(0, 0, CONFIG.CANVAS.WIDTH, CONFIG.CANVAS.HEIGHT);
    ctx.arc(this.cx, this.cy, this.radius, 0, Math.PI * 2, true);
    ctx.fill('evenodd');

    // Warning preview of next shifted zone
    if (this.warningTimer > 0) {
      const blink = Math.floor(elapsedTime * 8) % 2 === 0;
      ctx.strokeStyle = blink ? CONFIG.COLORS.PLAYER : CONFIG.COLORS.PROJECTILE;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(this.targetCx, this.targetCy, this.targetRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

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
