/**
 * systems/combo.js
 * Combo action with cooldown, expanding pulse ring, combo timer window,
 * and per-level max combo tracking.
 */

class ComboSystem {
  constructor() {
    this.combo = 0;
    this.maxCombo = 0;
    this.windowDuration = CONFIG.TIMERS.COMBO_WINDOW;
    this.timer = 0;

    this.actionCooldown = 0.32; // seconds
    this.cooldownRemaining = 0;
    this.pulses = [];
  }

  reset() {
    this.combo = 0;
    this.maxCombo = 0;
    this.timer = 0;
    this.cooldownRemaining = 0;
    this.pulses = [];
  }

  /**
   * Triggers a combo action at (x, y) if off cooldown, spawning an expanding pulse ring.
   * Returns true if the action fired.
   */
  triggerAction(x, y) {
    if (this.cooldownRemaining > 0) {
      return false;
    }

    this.cooldownRemaining = this.actionCooldown;
    this.pulses.push({
      x,
      y,
      radius: 14,
      maxRadius: 96,
      alpha: 0.9,
      color: CONFIG.COLORS.COMBO_ACCENT,
    });
    return true;
  }

  /**
   * Registers a successful combo action, incrementing combo and refreshing the timer window.
   */
  registerSuccess() {
    this.combo += 1;
    if (this.combo > this.maxCombo) {
      this.maxCombo = this.combo;
    }
    this.timer = this.windowDuration;
  }

  update(dt) {
    if (this.cooldownRemaining > 0) {
      this.cooldownRemaining = Math.max(0, this.cooldownRemaining - dt);
    }

    if (this.combo > 0) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.combo = 0;
        this.timer = 0;
      }
    }

    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.radius += 280 * dt;
      p.alpha -= 2.4 * dt;
      if (p.alpha <= 0 || p.radius >= p.maxRadius) {
        this.pulses.splice(i, 1);
      }
    }
  }

  render(ctx) {
    // Draw expanding pulse rings
    ctx.save();
    for (const p of this.pulses) {
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Draw combo HUD in top-right
    const rightX = CONFIG.CANVAS.WIDTH - 24;
    const topY = 28;

    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';

    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = this.combo > 0 ? CONFIG.COLORS.COMBO_ACCENT : CONFIG.COLORS.TEXT_MUTED;
    ctx.shadowColor = this.combo > 0 ? CONFIG.COLORS.COMBO_ACCENT : 'transparent';
    ctx.shadowBlur = this.combo > 0 ? 10 : 0;
    ctx.fillText(`COMBO x${this.combo}`, rightX, topY);

    ctx.shadowBlur = 0;
    ctx.font = '500 13px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.fillText(`MAX x${this.maxCombo}`, rightX, topY + 28);

    // Timer decay bar
    if (this.combo > 0) {
      const barW = 120;
      const barH = 5;
      const ratio = Math.max(0, Math.min(1, this.timer / this.windowDuration));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(rightX - barW, topY + 48, barW, barH);
      ctx.fillStyle = CONFIG.COLORS.COMBO_ACCENT;
      ctx.fillRect(rightX - barW, topY + 48, barW * ratio, barH);
    }

    ctx.restore();
  }
}
