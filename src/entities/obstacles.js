/**
 * entities/obstacles.js
 * Horizontal and vertical patrol/bounce blockers with sprites and neon glow.
 */

class Blocker {
  constructor({ x, y, axis = 'horizontal', speed = 120, scale = 3 }) {
    this.x = x;
    this.y = y;
    this.axis = axis;
    this.speed = speed;
    this.scale = scale;
    this.radius = 18;
    this.glowColor = CONFIG.COLORS.ENEMY_TANK;

    this.vx = axis === 'horizontal' ? speed : 0;
    this.vy = axis === 'vertical' ? speed : 0;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const minX = this.radius + 16;
    const maxX = CONFIG.CANVAS.WIDTH - this.radius - 16;
    const minY = this.radius + 64; // keep clear of top HUD bar
    const maxY = CONFIG.CANVAS.HEIGHT - this.radius - 16;

    if (this.x < minX) {
      this.x = minX;
      this.vx = Math.abs(this.vx);
    } else if (this.x > maxX) {
      this.x = maxX;
      this.vx = -Math.abs(this.vx);
    }

    if (this.y < minY) {
      this.y = minY;
      this.vy = Math.abs(this.vy);
    } else if (this.y > maxY) {
      this.y = maxY;
      this.vy = -Math.abs(this.vy);
    }
  }

  render(ctx) {
    drawSprite(ctx, 'blocker', this.x, this.y, {
      scale: this.scale,
      glowColor: this.glowColor,
      glowBlur: 12,
    });
  }
}
