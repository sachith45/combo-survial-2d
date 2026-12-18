/**
 * systems/combo.js
 * Combo action with cooldown, expanding pulse ring, combo timer window,
 * multiplier tiers (x1–x5), tier-up/down feedback, floating "+score" text,
 * and smooth score tally.
 */

const MULTIPLIER_TIERS = Object.freeze([
  { threshold: 20, mult: 5 },
  { threshold: 12, mult: 4 },
  { threshold: 7, mult: 3 },
  { threshold: 3, mult: 2 },
  { threshold: 0, mult: 1 },
]);

class ComboSystem {
  constructor() {
    this.combo = 0;
    this.maxCombo = 0;
    this.multiplier = 1;
    this.windowDuration = CONFIG.TIMERS.COMBO_WINDOW;
    this.timer = 0;

    this.score = 0;
    this.displayedScore = 0;

    this.actionCooldown = 0.32; // seconds
    this.cooldownRemaining = 0;
    this.pulses = [];
    this.floatingTexts = [];
    this.tierBanner = null;
  }

  reset() {
    this.combo = 0;
    this.maxCombo = 0;
    this.multiplier = 1;
    this.timer = 0;
    this.score = 0;
    this.displayedScore = 0;
    this.cooldownRemaining = 0;
    this.pulses = [];
    this.floatingTexts = [];
    this.tierBanner = null;
  }

  getMultiplier(combo = this.combo) {
    for (const tier of MULTIPLIER_TIERS) {
      if (combo >= tier.threshold) {
        return tier.mult;
      }
    }
    return 1;
  }

  /**
   * Triggers a combo action at (x, y) if off cooldown, spawning an expanding pulse ring.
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
   * Registers a successful combo action, updates multiplier tier,
   * awards basePoints * multiplier, and spawns floating "+score" text.
   */
  registerSuccess(x = CONFIG.CANVAS.WIDTH / 2, y = CONFIG.CANVAS.HEIGHT / 2, basePoints = 100) {
    const prevMult = this.multiplier;
    this.combo += 1;
    if (this.combo > this.maxCombo) {
      this.maxCombo = this.combo;
    }
    this.timer = this.windowDuration;

    this.multiplier = this.getMultiplier(this.combo);
    if (this.multiplier > prevMult) {
      this.tierBanner = {
        text: `MULTIPLIER x${this.multiplier}!`,
        color: CONFIG.COLORS.PROJECTILE,
        alpha: 1,
        timer: 1.1,
      };
    }

    const gained = basePoints * this.multiplier;
    this.score += gained;
    this.floatingTexts.push({
      x,
      y,
      text: `+${gained}`,
      color: this.multiplier > 1 ? CONFIG.COLORS.PROJECTILE : CONFIG.COLORS.TEXT_PRIMARY,
      alpha: 1,
      vy: -48,
    });
  }

  breakCombo() {
    if (this.combo === 0) return;
    const prevMult = this.multiplier;
    this.combo = 0;
    this.timer = 0;
    this.multiplier = 1;
    if (prevMult > 1) {
      this.tierBanner = {
        text: 'COMBO LOST • x1',
        color: CONFIG.COLORS.ENEMY_BASE,
        alpha: 1,
        timer: 1.0,
      };
    }
  }

  update(dt) {
    let comboBroke = false;

    if (this.cooldownRemaining > 0) {
      this.cooldownRemaining = Math.max(0, this.cooldownRemaining - dt);
    }

    if (this.combo > 0) {
      this.timer -= dt;
      if (this.timer <= 0) {
        const prevMult = this.multiplier;
        this.combo = 0;
        this.timer = 0;
        this.multiplier = 1;
        comboBroke = true;
        if (prevMult > 1) {
          this.tierBanner = {
            text: 'COMBO LOST • x1',
            color: CONFIG.COLORS.ENEMY_BASE,
            alpha: 1,
            timer: 1.0,
          };
        }
      }
    }

    // Smoothly count displayedScore toward actual score
    if (this.displayedScore < this.score) {
      const diff = this.score - this.displayedScore;
      const step = Math.max(1, Math.ceil(diff * Math.min(1, dt * 12)));
      this.displayedScore = Math.min(this.score, this.displayedScore + step);
    }

    // Update pulse rings
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.radius += 280 * dt;
      p.alpha -= 2.4 * dt;
      if (p.alpha <= 0 || p.radius >= p.maxRadius) {
        this.pulses.splice(i, 1);
      }
    }

    // Update floating "+score" texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.alpha -= 1.25 * dt;
      if (ft.alpha <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }

    // Update tier-up / tier-down banner
    if (this.tierBanner) {
      this.tierBanner.timer -= dt;
      this.tierBanner.alpha = Math.max(0, Math.min(1, this.tierBanner.timer * 1.5));
      if (this.tierBanner.timer <= 0) {
        this.tierBanner = null;
      }
    }

    return comboBroke;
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

    // Draw floating "+score" texts
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 16px system-ui, -apple-system, sans-serif';
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.alpha);
      ctx.fillStyle = ft.color;
      ctx.shadowColor = ft.color;
      ctx.shadowBlur = 8;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();

    // Draw tier-up / tier-down feedback banner
    if (this.tierBanner) {
      ctx.save();
      ctx.globalAlpha = this.tierBanner.alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = this.tierBanner.color;
      ctx.shadowColor = this.tierBanner.color;
      ctx.shadowBlur = 14;
      ctx.fillText(this.tierBanner.text, CONFIG.CANVAS.WIDTH / 2, 52);
      ctx.restore();
    }

    // Top-left: Smooth score tally
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '700 24px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.fillText(`SCORE ${this.displayedScore.toLocaleString()}`, 24, 24);
    ctx.restore();

    // Top-right: Combo, Multiplier Tier, Max Combo, and Timer bar
    const rightX = CONFIG.CANVAS.WIDTH - 24;
    const topY = 24;

    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';

    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = this.combo > 0 ? CONFIG.COLORS.COMBO_ACCENT : CONFIG.COLORS.TEXT_MUTED;
    ctx.shadowColor = this.combo > 0 ? CONFIG.COLORS.COMBO_ACCENT : 'transparent';
    ctx.shadowBlur = this.combo > 0 ? 10 : 0;
    ctx.fillText(`COMBO ${this.combo}  •  x${this.multiplier}`, rightX, topY);

    ctx.shadowBlur = 0;
    ctx.font = '500 13px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.fillText(`MAX ${this.maxCombo}`, rightX, topY + 28);

    if (this.combo > 0) {
      const barW = 140;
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
