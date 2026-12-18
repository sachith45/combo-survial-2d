/**
 * entities/particles.js
 * Pre-allocated object-pooled particle system for 60 FPS with 300+ particles.
 */

class ParticlePool {
  constructor(capacity = 512) {
    this.capacity = capacity;
    this.pool = new Array(capacity);
    this._cursor = 0;

    for (let i = 0; i < capacity; i++) {
      this.pool[i] = {
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        life: 0,
        maxLife: 1,
        color: '#ffffff',
        drag: 0.96,
      };
    }
  }

  clear() {
    for (let i = 0; i < this.capacity; i++) {
      this.pool[i].active = false;
    }
  }

  spawn(x, y, vx, vy, size, life, color, drag = 0.96) {
    for (let n = 0; n < this.capacity; n++) {
      const idx = (this._cursor + n) % this.capacity;
      const p = this.pool[idx];
      if (!p.active) {
        this._initParticle(p, x, y, vx, vy, size, life, color, drag);
        this._cursor = (idx + 1) % this.capacity;
        return;
      }
    }

    // Pool full: overwrite at cursor
    const p = this.pool[this._cursor];
    this._initParticle(p, x, y, vx, vy, size, life, color, drag);
    this._cursor = (this._cursor + 1) % this.capacity;
  }

  _initParticle(p, x, y, vx, vy, size, life, color, drag) {
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.life = life;
    p.maxLife = life;
    p.color = color;
    p.drag = drag;
  }

  emitBurst(x, y, count, color, speedMin = 60, speedMax = 240, size = 3.5, life = 0.5) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      this.spawn(
        x,
        y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        size * (0.7 + Math.random() * 0.6),
        life * (0.7 + Math.random() * 0.5),
        color
      );
    }
  }

  update(dt) {
    const dragStep = dt * 60;
    for (let i = 0; i < this.capacity; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }

      const factor = Math.pow(p.drag, dragStep);
      p.vx *= factor;
      p.vy *= factor;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  render(ctx) {
    ctx.save();
    for (let i = 0; i < this.capacity; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      const half = p.size * 0.5;
      ctx.fillRect(p.x - half, p.y - half, p.size, p.size);
    }
    ctx.restore();
  }
}
