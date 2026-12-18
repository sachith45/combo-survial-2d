/**
 * renderer.js
 * Canvas 2D rendering helpers, DPR-aware scaling, world drawing, and HUD.
 */

class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.logicalWidth = CONFIG.CANVAS.WIDTH;
    this.logicalHeight = CONFIG.CANVAS.HEIGHT;
    this.menuParticles = this._createMenuParticles(36);
    this.shakeTimer = 0;
    this.shakeMagnitude = 0;
    this.flashTimer = 0;
    this.flashDuration = 0;
    this.flashColor = CONFIG.COLORS.ENEMY_BASE;
    this.resize();
  }

  triggerShake(magnitude = 10, duration = 0.25) {
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  triggerFlash(color = CONFIG.COLORS.ENEMY_BASE, duration = 0.22) {
    this.flashColor = color;
    this.flashDuration = duration;
    this.flashTimer = duration;
  }

  updateEffects(dt) {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) this.shakeMagnitude = 0;
    }
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - dt);
    }
  }

  beginShake() {
    if (this.shakeTimer <= 0) return;
    const ox = (Math.random() * 2 - 1) * this.shakeMagnitude;
    const oy = (Math.random() * 2 - 1) * this.shakeMagnitude;
    this.ctx.save();
    this.ctx.translate(ox, oy);
  }

  endShake() {
    if (this.shakeTimer <= 0) return;
    this.ctx.restore();
  }

  drawFlash() {
    if (this.flashTimer <= 0 || this.flashDuration <= 0) return;
    const alpha = (this.flashTimer / this.flashDuration) * 0.35;
    this.ctx.save();
    this.ctx.globalAlpha = alpha;
    this.ctx.fillStyle = this.flashColor;
    this.ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
    this.ctx.restore();
  }

  _createMenuParticles(count) {
    const palette = [
      CONFIG.COLORS.PLAYER,
      CONFIG.COLORS.COMBO_ACCENT,
      CONFIG.COLORS.PROJECTILE,
      CONFIG.COLORS.ENEMY_FAST,
    ];
    const particles = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * this.logicalWidth,
        y: Math.random() * this.logicalHeight,
        vx: (Math.random() - 0.5) * 26,
        vy: -12 - Math.random() * 28,
        radius: 1.5 + Math.random() * 2.5,
        alpha: 0.25 + Math.random() * 0.55,
        color: palette[i % palette.length],
      });
    }
    return particles;
  }

  updateMenuParticles(dt) {
    const w = this.logicalWidth;
    const h = this.logicalHeight;
    for (const p of this.menuParticles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < -10) {
        p.y = h + 10;
        p.x = Math.random() * w;
      }
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
    }
  }

  drawMenuParticles() {
    const ctx = this.ctx;
    ctx.save();
    for (const p of this.menuParticles) {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Scales the 960x540 logical canvas to fit the window while preserving
   * aspect ratio and accounting for devicePixelRatio.
   */
  resize() {
    const padding = 24;
    const availW = Math.max(320, window.innerWidth - padding);
    const availH = Math.max(180, window.innerHeight - padding);
    const aspect = this.logicalWidth / this.logicalHeight;

    let displayW = availW;
    let displayH = displayW / aspect;

    if (displayH > availH) {
      displayH = availH;
      displayW = displayH * aspect;
    }

    const dpr = window.devicePixelRatio || 1;
    this.canvas.style.width = `${Math.floor(displayW)}px`;
    this.canvas.style.height = `${Math.floor(displayH)}px`;
    this.canvas.width = Math.round(displayW * dpr);
    this.canvas.height = Math.round(displayH * dpr);

    const scaleX = this.canvas.width / this.logicalWidth;
    const scaleY = this.canvas.height / this.logicalHeight;
    this.ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  }

  clear() {
    this.ctx.fillStyle = CONFIG.COLORS.BG;
    this.ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
  }

  /**
   * Draws an animated neon grid background in logical coordinates.
   */
  drawNeonGrid(elapsedTime) {
    const ctx = this.ctx;
    const w = this.logicalWidth;
    const h = this.logicalHeight;
    const gridSize = 48;
    const offset = (elapsedTime * 28) % gridSize;

    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = CONFIG.COLORS.GRID;
    ctx.shadowColor = CONFIG.COLORS.PLAYER;
    ctx.shadowBlur = 6;

    ctx.beginPath();
    for (let x = offset; x <= w; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = offset; y <= h; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Subtle pulsing accent lines every 4 cells
    const pulse = 0.25 + 0.15 * Math.sin(elapsedTime * 2.2);
    ctx.strokeStyle = `rgba(76, 201, 240, ${pulse.toFixed(3)})`;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    for (let x = offset; x <= w; x += gridSize * 4) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = offset; y <= h; y += gridSize * 4) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Smoke-test title overlay.
   */
  drawTitle(elapsedTime) {
    const ctx = this.ctx;
    const cx = this.logicalWidth / 2;
    const cy = this.logicalHeight / 2;
    const glow = 12 + 6 * Math.sin(elapsedTime * 3);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '700 44px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.shadowColor = CONFIG.COLORS.PLAYER;
    ctx.shadowBlur = glow;
    ctx.fillText('COMBO SURVIVAL 2D', cx, cy - 12);

    ctx.shadowBlur = 0;
    ctx.font = '500 16px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.COMBO_ACCENT;
    ctx.fillText('960×540 LOGICAL • DPR SCALED • LOOP ACTIVE', cx, cy + 28);
    ctx.restore();
  }

  /**
   * Renders a labeled state screen with key prompts.
   */
  drawStateScreen(label, subtitle, prompts = [], accentColor = CONFIG.COLORS.PLAYER) {
    const ctx = this.ctx;
    const cx = this.logicalWidth / 2;
    const cy = this.logicalHeight / 2;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // State badge
    ctx.font = '700 42px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.shadowColor = accentColor;
    ctx.shadowBlur = 14;
    ctx.fillText(label, cx, cy - 46);

    // Subtitle
    ctx.shadowBlur = 0;
    ctx.font = '500 18px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = accentColor;
    ctx.fillText(subtitle, cx, cy - 6);

    // Key prompts
    ctx.font = '500 15px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    prompts.forEach((line, i) => {
      ctx.fillText(line, cx, cy + 38 + i * 26);
    });

    ctx.restore();
  }

  /**
   * Renders the animated main menu with neon title and interactive buttons.
   */
  drawMenu(elapsedTime, buttons, selectedIndex, hoveredIndex) {
    const ctx = this.ctx;
    const cx = this.logicalWidth / 2;
    const glow = 14 + 8 * Math.sin(elapsedTime * 3);

    this.drawMenuParticles();

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Neon Title
    ctx.font = '800 50px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.shadowColor = CONFIG.COLORS.PLAYER;
    ctx.shadowBlur = glow;
    ctx.fillText('COMBO SURVIVAL 2D', cx, 128);

    ctx.shadowBlur = 0;
    ctx.font = '500 15px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.COMBO_ACCENT;
    ctx.fillText('CHAIN KILLS • DODGE • SURVIVE', cx, 168);

    // Menu Buttons
    buttons.forEach((btn, i) => {
      const isSelected = i === selectedIndex;
      const isHovered = i === hoveredIndex;
      const active = isSelected || isHovered;

      ctx.save();
      ctx.fillStyle = active ? 'rgba(76, 201, 240, 0.16)' : 'rgba(18, 22, 34, 0.85)';
      ctx.strokeStyle = active ? CONFIG.COLORS.PLAYER : '#2b344d';
      ctx.lineWidth = active ? 2.5 : 1.5;
      if (active) {
        ctx.shadowColor = CONFIG.COLORS.PLAYER;
        ctx.shadowBlur = isHovered ? 18 : 12;
      }

      ctx.beginPath();
      ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.font = active
        ? '700 20px system-ui, -apple-system, sans-serif'
        : '600 19px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = active ? CONFIG.COLORS.TEXT_PRIMARY : CONFIG.COLORS.TEXT_MUTED;
      ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2);
      ctx.restore();
    });

    // Footer hint
    ctx.font = '500 13px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.fillText('W/S or Arrows to Navigate • Enter/Space or Click to Select', cx, 492);
    ctx.restore();
  }

  /**
   * Renders the How to Play screen with controls and rules.
   */
  drawHowToPlay() {
    const ctx = this.ctx;
    const cx = this.logicalWidth / 2;

    this.drawMenuParticles();

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '800 38px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.shadowColor = CONFIG.COLORS.COMBO_ACCENT;
    ctx.shadowBlur = 14;
    ctx.fillText('HOW TO PLAY', cx, 78);

    ctx.shadowBlur = 0;

    // Two-column card
    const cardW = 760;
    const cardH = 310;
    const cardX = cx - cardW / 2;
    const cardY = 122;

    ctx.fillStyle = 'rgba(18, 22, 34, 0.88)';
    ctx.strokeStyle = '#2b344d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 10);
    ctx.fill();
    ctx.stroke();

    // Left column: Controls
    ctx.textAlign = 'left';
    const leftX = cardX + 38;
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.PLAYER;
    ctx.fillText('CONTROLS', leftX, cardY + 38);

    const controls = [
      ['WASD / Arrows', 'Move'],
      ['Mouse', 'Aim & Shoot'],
      ['Space', 'Dash (Invulnerable)'],
      ['P / Esc', 'Pause Game'],
    ];
    ctx.font = '500 15px system-ui, -apple-system, sans-serif';
    controls.forEach(([key, desc], idx) => {
      const y = cardY + 82 + idx * 44;
      ctx.fillStyle = CONFIG.COLORS.PROJECTILE;
      ctx.fillText(key, leftX, y);
      ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
      ctx.fillText(desc, leftX + 145, y);
    });

    // Right column: Rules
    const rightX = cx + 24;
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.COMBO_ACCENT;
    ctx.fillText('RULES', rightX, cardY + 38);

    const rules = [
      '• Defeat enemies to build your Combo.',
      '• Keep hitting before the timer decays.',
      '• Higher combos multiply your score.',
      '• Level up to unlock arena upgrades.',
      '• Survive as long as possible!',
    ];
    ctx.font = '500 15px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    rules.forEach((line, idx) => {
      ctx.fillText(line, rightX, cardY + 82 + idx * 40);
    });

    // Footer prompt
    ctx.textAlign = 'center';
    ctx.font = '600 16px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.fillText('Press [Enter] or [Space] to Play  •  Press [Esc] for Menu', cx, 478);

    ctx.restore();
  }
}
