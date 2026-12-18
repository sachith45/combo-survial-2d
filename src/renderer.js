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
    this.resize();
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
}
