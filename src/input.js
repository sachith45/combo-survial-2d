/**
 * input.js
 * Keyboard and mouse input state tracking with edge-triggered presses,
 * scroll prevention, blur cleanup, and logical coordinate mapping.
 */

const PREVENT_SCROLL_CODES = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

class Input {
  constructor(canvas = null) {
    this.canvas = canvas;
    this.keysDown = new Set();
    this.keysJustPressed = new Set();

    this.mouse = {
      x: CONFIG.CANVAS.WIDTH / 2,
      y: CONFIG.CANVAS.HEIGHT / 2,
      down: false,
      justPressed: false,
    };

    this._onKeyDown = (e) => {
      if (PREVENT_SCROLL_CODES.has(e.code)) {
        e.preventDefault();
      }
      if (!this.keysDown.has(e.code)) {
        this.keysJustPressed.add(e.code);
      }
      this.keysDown.add(e.code);
    };

    this._onKeyUp = (e) => {
      this.keysDown.delete(e.code);
    };

    this._onBlur = () => {
      this.keysDown.clear();
      this.keysJustPressed.clear();
      this.mouse.down = false;
      this.mouse.justPressed = false;
    };

    this._onMouseMove = (e) => {
      this._updateMousePosition(e.clientX, e.clientY);
    };

    this._onMouseDown = (e) => {
      if (e.button !== 0) return;
      this._updateMousePosition(e.clientX, e.clientY);
      if (!this.mouse.down) {
        this.mouse.justPressed = true;
      }
      this.mouse.down = true;
    };

    this._onMouseUp = (e) => {
      if (e.button !== 0) return;
      this._updateMousePosition(e.clientX, e.clientY);
      this.mouse.down = false;
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);

    const target = this.canvas || window;
    target.addEventListener('mousemove', this._onMouseMove);
    target.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
  }

  _updateMousePosition(clientX, clientY) {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const normX = (clientX - rect.left) / rect.width;
    const normY = (clientY - rect.top) / rect.height;

    this.mouse.x = Math.max(0, Math.min(CONFIG.CANVAS.WIDTH, normX * CONFIG.CANVAS.WIDTH));
    this.mouse.y = Math.max(0, Math.min(CONFIG.CANVAS.HEIGHT, normY * CONFIG.CANVAS.HEIGHT));
  }

  isDown(code) {
    return this.keysDown.has(code);
  }

  isHeld(code) {
    return this.keysDown.has(code);
  }

  justPressed(code) {
    return this.keysJustPressed.has(code);
  }

  isMouseDown() {
    return this.mouse.down;
  }

  wasMouseJustPressed() {
    return this.mouse.justPressed;
  }

  endFrame() {
    this.keysJustPressed.clear();
    this.mouse.justPressed = false;
  }
}
