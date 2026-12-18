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

    this.endButtons = [];
    this.endSelectedIndex = 0;
    this.endHoveredIndex = -1;

    this.levelCards = this._createLevelCards();
    this.levelSelectedIndex = 0;
    this.levelHoveredIndex = -1;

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

  _createLevelCards() {
    const cardW = 152;
    const cardH = 210;
    const gap = 18;
    const totalW = cardW * 5 + gap * 4;
    const startX = CONFIG.CANVAS.WIDTH / 2 - totalW / 2;
    const y = 165;

    return LEVELS.map((lvl, i) => ({
      levelId: lvl.id,
      name: lvl.name,
      x: startX + i * (cardW + gap),
      y,
      w: cardW,
      h: cardH,
    }));
  }

  handleLevelSelectInput(input, saveData) {
    if (input.justPressed('ArrowLeft') || input.justPressed('KeyA')) {
      this.levelSelectedIndex =
        (this.levelSelectedIndex - 1 + this.levelCards.length) % this.levelCards.length;
    } else if (input.justPressed('ArrowRight') || input.justPressed('KeyD')) {
      this.levelSelectedIndex = (this.levelSelectedIndex + 1) % this.levelCards.length;
    }

    const mx = input.mouse.x;
    const my = input.mouse.y;
    this.levelHoveredIndex = -1;
    for (let i = 0; i < this.levelCards.length; i++) {
      const c = this.levelCards[i];
      if (mx >= c.x && mx <= c.x + c.w && my >= c.y && my <= c.y + c.h) {
        this.levelHoveredIndex = i;
        this.levelSelectedIndex = i;
        break;
      }
    }

    const activateKey = input.justPressed('Enter') || input.justPressed('Space');
    const activateMouse = this.levelHoveredIndex !== -1 && input.wasMouseJustPressed();
    if (activateKey || activateMouse) {
      const card = this.levelCards[this.levelSelectedIndex];
      if (card.levelId <= saveData.unlockedLevel) {
        return card.levelId;
      }
    }
    return null;
  }

  renderLevelSelect(ctx, saveData) {
    const cx = CONFIG.CANVAS.WIDTH / 2;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '800 38px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.shadowColor = CONFIG.COLORS.PLAYER;
    ctx.shadowBlur = 14;
    ctx.fillText('LEVEL SELECT', cx, 86);
    ctx.shadowBlur = 0;

    this.levelCards.forEach((card, i) => {
      const unlocked = card.levelId <= saveData.unlockedLevel;
      const active = i === this.levelSelectedIndex || i === this.levelHoveredIndex;
      const best = saveData.bestScores[card.levelId] || 0;
      const stars = saveData.stars[card.levelId] || 0;

      ctx.save();
      ctx.fillStyle = unlocked
        ? active
          ? 'rgba(76, 201, 240, 0.16)'
          : 'rgba(18, 22, 34, 0.9)'
        : 'rgba(12, 14, 22, 0.7)';
      ctx.strokeStyle = unlocked && active ? CONFIG.COLORS.PLAYER : '#2b344d';
      ctx.lineWidth = unlocked && active ? 2.5 : 1.5;
      if (unlocked && active) {
        ctx.shadowColor = CONFIG.COLORS.PLAYER;
        ctx.shadowBlur = 14;
      }
      ctx.beginPath();
      ctx.roundRect(card.x, card.y, card.w, card.h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      const cardCx = card.x + card.w / 2;
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = unlocked ? CONFIG.COLORS.PLAYER : CONFIG.COLORS.TEXT_MUTED;
      ctx.fillText(`LVL ${card.levelId}`, cardCx, card.y + 36);

      ctx.font = '600 13px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = unlocked ? CONFIG.COLORS.TEXT_PRIMARY : CONFIG.COLORS.TEXT_MUTED;
      ctx.fillText(card.name, cardCx, card.y + 66);

      if (unlocked) {
        ctx.font = '700 20px system-ui, -apple-system, sans-serif';
        ctx.fillStyle = CONFIG.COLORS.PROJECTILE;
        ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), cardCx, card.y + 114);

        ctx.font = '600 13px system-ui, -apple-system, sans-serif';
        ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
        ctx.fillText(`BEST: ${best.toLocaleString()}`, cardCx, card.y + 158);
      } else {
        ctx.font = '700 28px system-ui, -apple-system, sans-serif';
        ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
        ctx.fillText('🔒', cardCx, card.y + 124);
      }
      ctx.restore();
    });

    ctx.font = '500 14px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.fillText('A/D or Arrows to Choose • Enter/Click to Play • Esc for Menu', cx, 456);
    ctx.restore();
  }

  renderFinalVictoryScreen(ctx, { totalScore, rank }) {
    const cx = CONFIG.CANVAS.WIDTH / 2;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '800 44px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.PROJECTILE;
    ctx.shadowColor = CONFIG.COLORS.PROJECTILE;
    ctx.shadowBlur = 18;
    ctx.fillText('CAMPAIGN COMPLETE!', cx, 114);
    ctx.shadowBlur = 0;

    ctx.font = '800 26px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.COMBO_ACCENT;
    ctx.fillText(rank, cx, 180);

    ctx.font = '700 30px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.fillText(`TOTAL SCORE: ${totalScore.toLocaleString()}`, cx, 250);

    this._renderEndButtons(ctx, CONFIG.COLORS.PROJECTILE);
    ctx.restore();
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

  setupEndButtons(type) {
    const btnW = 160;
    const btnH = 44;
    const gap = 20;
    const y = 396;
    const cx = CONFIG.CANVAS.WIDTH / 2;

    if (type === 'victory') {
      const totalW = btnW * 3 + gap * 2;
      const startX = cx - totalW / 2;
      this.endButtons = [
        { id: 'next', label: 'NEXT', x: startX, y, w: btnW, h: btnH },
        { id: 'retry', label: 'RETRY', x: startX + btnW + gap, y, w: btnW, h: btnH },
        { id: 'menu', label: 'MENU', x: startX + (btnW + gap) * 2, y, w: btnW, h: btnH },
      ];
    } else {
      const totalW = btnW * 2 + gap;
      const startX = cx - totalW / 2;
      this.endButtons = [
        { id: 'retry', label: 'RETRY', x: startX, y, w: btnW, h: btnH },
        { id: 'menu', label: 'MENU', x: startX + btnW + gap, y, w: btnW, h: btnH },
      ];
    }
    this.endSelectedIndex = 0;
    this.endHoveredIndex = -1;
  }

  handleEndInput(input) {
    if (this.endButtons.length === 0) return null;

    if (input.justPressed('ArrowLeft') || input.justPressed('KeyA')) {
      this.endSelectedIndex =
        (this.endSelectedIndex - 1 + this.endButtons.length) % this.endButtons.length;
    } else if (input.justPressed('ArrowRight') || input.justPressed('KeyD')) {
      this.endSelectedIndex = (this.endSelectedIndex + 1) % this.endButtons.length;
    }

    const mx = input.mouse.x;
    const my = input.mouse.y;
    this.endHoveredIndex = -1;
    for (let i = 0; i < this.endButtons.length; i++) {
      const b = this.endButtons[i];
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
        this.endHoveredIndex = i;
        this.endSelectedIndex = i;
        break;
      }
    }

    const activateKey = input.justPressed('Enter') || input.justPressed('Space');
    const activateMouse = this.endHoveredIndex !== -1 && input.wasMouseJustPressed();
    if (activateKey || activateMouse) {
      return this.endButtons[this.endSelectedIndex].id;
    }
    return null;
  }

  renderVictoryScreen(ctx, { level, score, maxCombo, timeSeconds, stars }) {
    const cx = CONFIG.CANVAS.WIDTH / 2;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '800 40px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.COMBO_ACCENT;
    ctx.shadowColor = CONFIG.COLORS.COMBO_ACCENT;
    ctx.shadowBlur = 16;
    ctx.fillText(`LEVEL ${level} COMPLETE`, cx, 108);
    ctx.shadowBlur = 0;

    // Star rating
    const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    ctx.font = '700 36px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.PROJECTILE;
    ctx.fillText(starStr, cx, 168);

    // Stats card
    ctx.fillStyle = 'rgba(18, 22, 34, 0.88)';
    ctx.strokeStyle = '#2b344d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - 210, 210, 420, 146, 10);
    ctx.fill();
    ctx.stroke();

    const rows = [
      ['FINAL SCORE', score.toLocaleString()],
      ['MAX COMBO', `x${maxCombo}`],
      ['TIME', `${timeSeconds}s`],
    ];
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    rows.forEach(([label, val], i) => {
      const y = 244 + i * 38;
      ctx.textAlign = 'left';
      ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
      ctx.fillText(label, cx - 170, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
      ctx.fillText(val, cx + 170, y);
    });

    this._renderEndButtons(ctx, CONFIG.COLORS.COMBO_ACCENT);
    ctx.restore();
  }

  renderGameOverScreen(ctx, { cause, score }) {
    const cx = CONFIG.CANVAS.WIDTH / 2;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '800 42px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.ENEMY_BASE;
    ctx.shadowColor = CONFIG.COLORS.ENEMY_BASE;
    ctx.shadowBlur = 16;
    ctx.fillText('GAME OVER', cx, 128);
    ctx.shadowBlur = 0;

    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.fillText(cause, cx, 184);

    ctx.font = '700 28px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.fillText(`FINAL SCORE: ${score.toLocaleString()}`, cx, 260);

    this._renderEndButtons(ctx, CONFIG.COLORS.ENEMY_BASE);
    ctx.restore();
  }

  _renderEndButtons(ctx, accentColor) {
    this.endButtons.forEach((btn, i) => {
      const active = i === this.endSelectedIndex || i === this.endHoveredIndex;
      ctx.save();
      ctx.fillStyle = active ? 'rgba(76, 201, 240, 0.16)' : 'rgba(18, 22, 34, 0.9)';
      ctx.strokeStyle = active ? accentColor : '#2b344d';
      ctx.lineWidth = active ? 2.5 : 1.5;
      if (active) {
        ctx.shadowColor = accentColor;
        ctx.shadowBlur = 14;
      }
      ctx.beginPath();
      ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 17px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = active ? CONFIG.COLORS.TEXT_PRIMARY : CONFIG.COLORS.TEXT_MUTED;
      ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2);
      ctx.restore();
    });
  }
}
