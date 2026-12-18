/**
 * systems/effects.js
 * Visual juice: combo bursts, energy sparkles, hit debris, trails,
 * tier-colored aura, slow-motion hit flash, "COMBO BROKEN" shatter,
 * and milestone callouts (x10, x25, x50).
 */

const TIER_COLORS = Object.freeze({
  1: '#4cc9f0', // cyan
  2: '#06d6a0', // green
  3: '#ffd166', // gold
  4: '#f78c6b', // orange
  5: '#ef476f', // crimson
});

const MILESTONES = new Set([10, 25, 50]);

class EffectsSystem {
  constructor() {
    this.particles = new ParticlePool(512);
    this.slowMoTimer = 0;
    this.slowMoScale = 1;
    this.callout = null;
  }

  reset() {
    this.particles.clear();
    this.slowMoTimer = 0;
    this.slowMoScale = 1;
    this.callout = null;
  }

  getTimeScale() {
    return this.slowMoTimer > 0 ? this.slowMoScale : 1;
  }

  triggerSlowMo(duration = 0.14, scale = 0.25) {
    this.slowMoTimer = duration;
    this.slowMoScale = scale;
  }

  emitComboBurst(x, y, multiplier = 1) {
    const color = TIER_COLORS[multiplier] || CONFIG.COLORS.COMBO_ACCENT;
    this.particles.emitBurst(x, y, 18 + multiplier * 4, color, 80, 260, 4, 0.45);
  }

  emitEnergySparkle(x, y) {
    for (let i = 0; i < 6; i++) {
      this.particles.spawn(
        x + (Math.random() - 0.5) * 20,
        y + (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 40,
        -40 - Math.random() * 60,
        2.5,
        0.55,
        CONFIG.COLORS.PROJECTILE,
        0.98
      );
    }
  }

  emitHitDebris(x, y) {
    this.particles.emitBurst(x, y, 28, CONFIG.COLORS.ENEMY_BASE, 120, 340, 4.5, 0.55);
    this.particles.emitBurst(x, y, 14, CONFIG.COLORS.ENEMY_FAST, 80, 220, 3, 0.4);
  }

  emitTrail(x, y, color = CONFIG.COLORS.PLAYER) {
    this.particles.spawn(
      x + (Math.random() - 0.5) * 6,
      y + (Math.random() - 0.5) * 6,
      (Math.random() - 0.5) * 20,
      (Math.random() - 0.5) * 20,
      2.5,
      0.28,
      color,
      0.92
    );
  }

  triggerComboBroken(x, y) {
    this.particles.emitBurst(x, y, 32, CONFIG.COLORS.ENEMY_BASE, 90, 300, 4.5, 0.65);
    this.callout = {
      text: 'COMBO BROKEN',
      color: CONFIG.COLORS.ENEMY_BASE,
      timer: 1.2,
      maxTimer: 1.2,
    };
  }

  checkMilestone(combo, x, y) {
    if (!MILESTONES.has(combo)) return;
    this.particles.emitBurst(x, y, 42, CONFIG.COLORS.PROJECTILE, 120, 360, 4.5, 0.7);
    this.callout = {
      text: `${combo}x MILESTONE!`,
      color: CONFIG.COLORS.PROJECTILE,
      timer: 1.4,
      maxTimer: 1.4,
    };
  }

  update(dt) {
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      if (this.slowMoTimer === 0) {
        this.slowMoScale = 1;
      }
    }

    this.particles.update(dt);

    if (this.callout) {
      this.callout.timer -= dt;
      if (this.callout.timer <= 0) {
        this.callout = null;
      }
    }
  }

  renderTierAura(ctx, player, multiplier, elapsedTime) {
    const color = TIER_COLORS[multiplier] || CONFIG.COLORS.PLAYER;
    const pulse = 24 + multiplier * 2 + Math.sin(elapsedTime * 6) * 3;

    ctx.save();
    ctx.globalAlpha = 0.25 + multiplier * 0.08;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 + multiplier * 0.4;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(player.x, player.y, pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  render(ctx) {
    this.particles.render(ctx);

    if (this.callout) {
      const alpha = Math.min(1, (this.callout.timer / this.callout.maxTimer) * 1.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 28px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = this.callout.color;
      ctx.shadowColor = this.callout.color;
      ctx.shadowBlur = 16;
      ctx.fillText(this.callout.text, CONFIG.CANVAS.WIDTH / 2, 164);
      ctx.restore();
    }
  }
}
