/**
 * entities/player.js
 * Player entity state, acceleration, friction, speed cap, diagonal normalization,
 * arena boundary clamping, facing direction, idle pulse animation, and movement trail.
 */

class Player {
  constructor(x = CONFIG.CANVAS.WIDTH / 2, y = CONFIG.CANVAS.HEIGHT / 2) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;

    this.radius = 16;
    this.baseScale = 3;
    this.maxSpeed = CONFIG.SPEEDS.PLAYER;
    this.acceleration = 1800; // px/s^2
    this.friction = 10;       // exponential damping factor

    this.facingX = 1;         // 1 = right, -1 = left
    this.animTimer = 0;
    this.invulnTimer = 0;
    this.shieldTimer = 0;
    this.trail = [];
    this.trailTimer = 0;
  }

  reset(x = CONFIG.CANVAS.WIDTH / 2, y = CONFIG.CANVAS.HEIGHT / 2) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facingX = 1;
    this.animTimer = 0;
    this.invulnTimer = 0;
    this.shieldTimer = 0;
    this.trail = [];
    this.trailTimer = 0;
  }

  isInvulnerable() {
    return this.invulnTimer > 0 || this.shieldTimer > 0;
  }

  applyKnockback(fromX, fromY, force = 380) {
    const dx = this.x - fromX;
    const dy = this.y - fromY;
    const dist = Math.hypot(dx, dy) || 1;
    this.vx = (dx / dist) * force;
    this.vy = (dy / dist) * force;
    this.invulnTimer = CONFIG.TIMERS.INVULN_DURATION;
  }

  getCurrentSprite() {
    const frames = SPRITES.playerFrames;
    const frameIndex = Math.floor(this.animTimer * 8) % frames.length;
    return frames[frameIndex];
  }

  update(dt, input) {
    this.animTimer += dt;
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }
    if (this.shieldTimer > 0) {
      this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    }

    // 1. Read directional input
    let ix = 0;
    let iy = 0;
    if (input.isDown('KeyA') || input.isDown('ArrowLeft')) ix -= 1;
    if (input.isDown('KeyD') || input.isDown('ArrowRight')) ix += 1;
    if (input.isDown('KeyW') || input.isDown('ArrowUp')) iy -= 1;
    if (input.isDown('KeyS') || input.isDown('ArrowDown')) iy += 1;

    // 2. Diagonal normalization
    if (ix !== 0 || iy !== 0) {
      const len = Math.hypot(ix, iy);
      ix /= len;
      iy /= len;

      this.vx += ix * this.acceleration * dt;
      this.vy += iy * this.acceleration * dt;

      if (ix !== 0) {
        this.facingX = ix > 0 ? 1 : -1;
      }
    } else {
      // 3. Friction when no input
      const damping = Math.exp(-this.friction * dt);
      this.vx *= damping;
      this.vy *= damping;
      if (Math.abs(this.vx) < 2) this.vx = 0;
      if (Math.abs(this.vy) < 2) this.vy = 0;
    }

    // 4. Speed cap
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > this.maxSpeed) {
      const ratio = this.maxSpeed / speed;
      this.vx *= ratio;
      this.vy *= ratio;
    }

    // 5. Integrate position & clamp to arena boundaries
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const minX = this.radius;
    const maxX = CONFIG.CANVAS.WIDTH - this.radius;
    const minY = this.radius;
    const maxY = CONFIG.CANVAS.HEIGHT - this.radius;

    if (this.x < minX) {
      this.x = minX;
      this.vx = 0;
    } else if (this.x > maxX) {
      this.x = maxX;
      this.vx = 0;
    }

    if (this.y < minY) {
      this.y = minY;
      this.vy = 0;
    } else if (this.y > maxY) {
      this.y = maxY;
      this.vy = 0;
    }

    // 6. Movement trail
    this.trailTimer += dt;
    if (speed > 25 && this.trailTimer >= 0.025) {
      this.trailTimer = 0;
      this.trail.push({
        x: this.x,
        y: this.y,
        facingX: this.facingX,
        alpha: 0.45,
      });
      if (this.trail.length > 10) {
        this.trail.shift();
      }
    }

    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].alpha -= dt * 1.8;
      if (this.trail[i].alpha <= 0) {
        this.trail.splice(i, 1);
      }
    }
  }

  render(ctx) {
    const frame = this.getCurrentSprite();

    // Draw movement trail
    for (const ghost of this.trail) {
      drawSprite(ctx, frame, ghost.x, ghost.y, {
        scale: this.baseScale * 0.92,
        flipX: ghost.facingX < 0,
        alpha: ghost.alpha,
        glowColor: CONFIG.COLORS.PLAYER,
        glowBlur: 6,
      });
    }

    // Blink during invulnerability window
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0) {
      return;
    }

    // Idle pulse animation
    const speed = Math.hypot(this.vx, this.vy);
    const pulse = speed < 10 ? 1 + 0.06 * Math.sin(this.animTimer * 5) : 1;

    drawSprite(ctx, frame, this.x, this.y, {
      scale: this.baseScale * pulse,
      flipX: this.facingX < 0,
      glowColor: this.shieldTimer > 0 ? CONFIG.COLORS.PROJECTILE : CONFIG.COLORS.PLAYER,
      glowBlur: this.shieldTimer > 0 ? 18 : 12,
    });

    if (this.shieldTimer > 0) {
      ctx.save();
      ctx.strokeStyle = CONFIG.COLORS.PROJECTILE;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}
