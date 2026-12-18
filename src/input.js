/**
 * input.js
 * Keyboard and mouse input state tracking with edge-triggered key presses.
 */

class Input {
  constructor() {
    this.keysDown = new Set();
    this.keysJustPressed = new Set();

    window.addEventListener('keydown', (e) => {
      if (!this.keysDown.has(e.code)) {
        this.keysJustPressed.add(e.code);
      }
      this.keysDown.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keysDown.clear();
      this.keysJustPressed.clear();
    });
  }

  isDown(code) {
    return this.keysDown.has(code);
  }

  justPressed(code) {
    return this.keysJustPressed.has(code);
  }

  endFrame() {
    this.keysJustPressed.clear();
  }
}
