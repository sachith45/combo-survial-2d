/**
 * systems/sequences.js
 * Timed combo sequence challenges (triple Space tap or Space inside a highlighted ring).
 * Failing costs safety; succeeding grants a big multiplier/score bonus.
 */

class SequenceChallengeSystem {
  constructor() {
    this.active = false;
    this.challenge = null;
    this.cooldownTimer = 5.0;
    this.interval = 9.0;
  }

  reset(levelConfig) {
    const entities = (levelConfig && levelConfig.entities) || [];
    this.active = entities.includes('sequence');
    this.challenge = null;
    this.cooldownTimer = 4.5;
  }

  update(dt, player, meters, effects) {
    if (!this.active) return;

    if (!this.challenge) {
      this.cooldownTimer -= dt;
      if (this.cooldownTimer <= 0) {
        this._startChallenge(player);
      }
      return;
    }

    this.challenge.timer -= dt;
    if (this.challenge.timer <= 0) {
      // Failed challenge
      meters.applyHit(18);
      effects.triggerComboBroken(player.x, player.y);
      this.challenge = null;
      this.cooldownTimer = this.interval;
    }
  }

  _startChallenge(player) {
    const isRing = Math.random() < 0.5;
    if (isRing) {
      const rx = Math.max(120, Math.min(CONFIG.CANVAS.WIDTH - 120, player.x + (Math.random() - 0.5) * 240));
      const ry = Math.max(120, Math.min(CONFIG.CANVAS.HEIGHT - 100, player.y + (Math.random() - 0.5) * 180));
      this.challenge = {
        type: 'ring_tap',
        x: rx,
        y: ry,
        radius: 48,
        timer: 3.8,
        maxTimer: 3.8,
      };
    } else {
      this.challenge = {
        type: 'triple_tap',
        remaining: 3,
        timer: 3.5,
        maxTimer: 3.5,
      };
    }
  }

  onSpacePressed(player, comboSystem, meters, effects) {
    if (!this.active || !this.challenge) return;

    if (this.challenge.type === 'triple_tap') {
      this.challenge.remaining -= 1;
      if (this.challenge.remaining <= 0) {
        this._succeed(player, comboSystem, effects);
      }
    } else if (this.challenge.type === 'ring_tap') {
      const inside = Math.hypot(player.x - this.challenge.x, player.y - this.challenge.y) <= this.challenge.radius;
      if (inside) {
        this._succeed(player, comboSystem, effects);
      } else {
        meters.applyHit(12);
        effects.triggerComboBroken(player.x, player.y);
        this.challenge = null;
        this.cooldownTimer = this.interval;
      }
    }
  }

  _succeed(player, comboSystem, effects) {
    comboSystem.registerSuccess(player.x, player.y - 32, 400);
    effects.emitComboBurst(player.x, player.y, 5);
    this.challenge = null;
    this.cooldownTimer = this.interval;
  }

  render(ctx, elapsedTime = 0) {
    if (!this.active || !this.challenge) return;

    ctx.save();
    if (this.challenge.type === 'ring_tap') {
      const pulse = 1 + 0.08 * Math.sin(elapsedTime * 8);
      ctx.strokeStyle = CONFIG.COLORS.PROJECTILE;
      ctx.lineWidth = 3;
      ctx.shadowColor = CONFIG.COLORS.PROJECTILE;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(this.challenge.x, this.challenge.y, this.challenge.radius * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    const label =
      this.challenge.type === 'triple_tap'
        ? `SEQUENCE: PRESS SPACE ${this.challenge.remaining}x (${this.challenge.timer.toFixed(1)}s)`
        : `SEQUENCE: SPACE IN GOLD RING (${this.challenge.timer.toFixed(1)}s)`;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 18px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.PROJECTILE;
    ctx.shadowColor = CONFIG.COLORS.PROJECTILE;
    ctx.shadowBlur = 10;
    ctx.fillText(label, CONFIG.CANVAS.WIDTH / 2, 82);
    ctx.restore();
  }
}
