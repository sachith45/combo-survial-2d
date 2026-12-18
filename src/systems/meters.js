/**
 * systems/meters.js
 * Safety (0–100%) and Energy (0–100) meters with color-shifting
 * (cyan -> purple -> red) and critical-safety edge pulse.
 */

class Meters {
  constructor() {
    this.safety = 100;
    this.energy = 0;
    this.lost = false;
    this.decayRate = 2.5; // % per second
  }

  reset() {
    this.safety = 100;
    this.energy = 0;
    this.lost = false;
  }

  onSuccess(multiplier = 1) {
    if (this.lost) return;
    this.safety = Math.min(100, this.safety + 8 + multiplier * 1.5);
    this.energy = Math.min(100, this.energy + 10 + multiplier * 2);
  }

  onComboBreak() {
    if (this.lost) return;
    this.safety = Math.max(0, this.safety - 15);
    if (this.safety <= 0) {
      this.lost = true;
    }
  }

  applyHit(penalty = 20) {
    if (this.lost) return;
    this.safety = Math.max(0, this.safety - penalty);
    if (this.safety <= 0) {
      this.lost = true;
    }
  }

  update(dt) {
    if (this.lost) return;
    this.safety = Math.max(0, this.safety - this.decayRate * dt);
    if (this.safety <= 0) {
      this.lost = true;
    }
  }

  _getColor(value) {
    if (value > 60) return CONFIG.COLORS.PLAYER;      // cyan
    if (value > 30) return CONFIG.COLORS.ENEMY_TANK;  // purple
    return CONFIG.COLORS.ENEMY_BASE;                  // red
  }

  render(ctx, elapsedTime = 0) {
    const x = 24;
    const startY = 58;
    const barW = 180;
    const barH = 10;

    ctx.save();

    // Safety Meter
    const safetyColor = this._getColor(this.safety);
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.fillText(`SAFETY ${Math.ceil(this.safety)}%`, x, startY);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(x, startY + 16, barW, barH);
    ctx.fillStyle = safetyColor;
    ctx.shadowColor = safetyColor;
    ctx.shadowBlur = 8;
    ctx.fillRect(x, startY + 16, barW * (this.safety / 100), barH);

    // Energy Meter
    ctx.shadowBlur = 0;
    const energyY = startY + 34;
    const energyColor = this._getColor(this.energy);
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.fillText(`ENERGY ${Math.floor(this.energy)}`, x, energyY);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(x, energyY + 16, barW, barH);
    ctx.fillStyle = energyColor;
    ctx.shadowColor = energyColor;
    ctx.shadowBlur = 8;
    ctx.fillRect(x, energyY + 16, barW * (this.energy / 100), barH);

    // Critical-safety edge pulse
    if (this.safety <= 30 && this.safety > 0) {
      const pulse = 0.25 + 0.25 * Math.sin(elapsedTime * 8);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = `rgba(239, 71, 111, ${pulse.toFixed(3)})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, CONFIG.CANVAS.WIDTH - 10, CONFIG.CANVAS.HEIGHT - 10);
    }

    ctx.restore();
  }
}
