/**
 * hud.js
 * Live in-game HUD (level, score, combo, multiplier, safety %, energy bar,
 * countdown) with clickable Pause/Restart buttons and a dimmed Pause overlay.
 */

class HUD {
  constructor() {
    this.pauseButtons = this._createPauseButtons();
    this.pauseSelectedIndex = 0;
    this.pauseHoveredIndex = -1;

    this.topButtons = [
      { id: 'pause', label: 'II', x: CONFIG.CANVAS.WIDTH - 96, y: 82, w: 34, h: 28 },
      { id: 'restart', label: '↻', x: CONFIG.CANVAS.WIDTH - 56, y: 82, w: 34, h: 28 },
    ];
    this.hoveredTopButton = null;
  }

  _createPauseButtons() {
    const btnW = 240;
    const btnH = 48;
    const btnX = CONFIG.CANVAS.WIDTH / 2 - btnW / 2;
    const startY = 230;
    const gap = 16;

    return [
      { id: 'resume', label: 'RESUME', x: btnX, y: startY, w: btnW, h: btnH },
      { id: 'restart', label: 'RESTART', x: btnX, y: startY + (btnH + gap), w: btnW, h: btnH },
      { id: 'menu', label: 'MENU', x: btnX, y: startY + (btnH + gap) * 2, w: btnW, h: btnH },
    ];
  }

  resetPauseSelection() {
    this.pauseSelectedIndex = 0;
    this.pauseHoveredIndex = -1;
  }

  /**
   * Checks hover and click on the top-right Pause and Restart HUD buttons.
   * Returns 'pause', 'restart', or null.
   */
  handlePlayingInput(input) {
    const mx = input.mouse.x;
    const my = input.mouse.y;
    this.hoveredTopButton = null;

    for (const btn of this.topButtons) {
      if (mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h) {
        this.hoveredTopButton = btn.id;
        if (input.wasMouseJustPressed()) {
          return btn.id;
        }
      }
    }
    return null;
  }

  /**
   * Handles keyboard and mouse input on the Pause overlay.
   * Returns 'resume', 'restart', 'menu', or null.
   */
  handlePauseInput(input) {
    if (input.justPressed('ArrowUp') || input.justPressed('KeyW')) {
      this.pauseSelectedIndex =
        (this.pauseSelectedIndex - 1 + this.pauseButtons.length) % this.pauseButtons.length;
    } else if (input.justPressed('ArrowDown') || input.justPressed('KeyS')) {
      this.pauseSelectedIndex = (this.pauseSelectedIndex + 1) % this.pauseButtons.length;
    }

    const mx = input.mouse.x;
    const my = input.mouse.y;
    this.pauseHoveredIndex = -1;
    for (let i = 0; i < this.pauseButtons.length; i++) {
      const b = this.pauseButtons[i];
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
        this.pauseHoveredIndex = i;
        this.pauseSelectedIndex = i;
        break;
      }
    }

    const activateKey = input.justPressed('Enter') || input.justPressed('Space');
    const activateMouse = this.pauseHoveredIndex !== -1 && input.wasMouseJustPressed();
    if (activateKey || activateMouse) {
      return this.pauseButtons[this.pauseSelectedIndex].id;
    }

    return null;
  }

  renderPlayingHUD(ctx, { level, timeRemaining }) {
    const cx = CONFIG.CANVAS.WIDTH / 2;

    ctx.save();
    // Level badge (top-left, above score)
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '700 13px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.PLAYER;
    ctx.fillText(`LEVEL ${level}`, 24, 8);

    // Countdown (top-center)
    const secs = Math.max(0, Math.ceil(timeRemaining));
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    const timeStr = `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;

    ctx.textAlign = 'center';
    ctx.font = '800 24px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = secs <= 10 ? CONFIG.COLORS.ENEMY_BASE : CONFIG.COLORS.TEXT_PRIMARY;
    ctx.fillText(timeStr, cx, 18);

    // Clickable Pause & Restart buttons
    for (const btn of this.topButtons) {
      const hovered = this.hoveredTopButton === btn.id;
      ctx.fillStyle = hovered ? 'rgba(76, 201, 240, 0.2)' : 'rgba(18, 22, 34, 0.85)';
      ctx.strokeStyle = hovered ? CONFIG.COLORS.PLAYER : '#2b344d';
      ctx.lineWidth = hovered ? 2 : 1.5;
      ctx.beginPath();
      ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 6);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 14px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = hovered ? CONFIG.COLORS.TEXT_PRIMARY : CONFIG.COLORS.TEXT_MUTED;
      ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2);
    }

    ctx.restore();
  }

  renderPauseOverlay(ctx) {
    const cx = CONFIG.CANVAS.WIDTH / 2;

    ctx.save();
    ctx.fillStyle = 'rgba(11, 13, 19, 0.72)';
    ctx.fillRect(0, 0, CONFIG.CANVAS.WIDTH, CONFIG.CANVAS.HEIGHT);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 42px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.shadowColor = CONFIG.COLORS.PLAYER;
    ctx.shadowBlur = 14;
    ctx.fillText('PAUSED', cx, 156);
    ctx.shadowBlur = 0;

    this.pauseButtons.forEach((btn, i) => {
      const active = i === this.pauseSelectedIndex || i === this.pauseHoveredIndex;
      ctx.save();
      ctx.fillStyle = active ? 'rgba(76, 201, 240, 0.18)' : 'rgba(18, 22, 34, 0.9)';
      ctx.strokeStyle = active ? CONFIG.COLORS.PLAYER : '#2b344d';
      ctx.lineWidth = active ? 2.5 : 1.5;
      if (active) {
        ctx.shadowColor = CONFIG.COLORS.PLAYER;
        ctx.shadowBlur = 14;
      }
      ctx.beginPath();
      ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.font = '700 18px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = active ? CONFIG.COLORS.TEXT_PRIMARY : CONFIG.COLORS.TEXT_MUTED;
      ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2);
      ctx.restore();
    });

    ctx.font = '500 13px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.fillText('P / Esc: Resume  •  R: Restart  •  M: Menu', cx, 468);
    ctx.restore();
  }
}
