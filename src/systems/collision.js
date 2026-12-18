/**
 * systems/collision.js
 * AABB broad-phase plus pixel-mask narrow-phase collision detection
 * built from offscreen sprite canvas data.
 */

const _maskCache = new WeakMap();

function getPixelMask(spriteCanvas) {
  if (_maskCache.has(spriteCanvas)) {
    return _maskCache.get(spriteCanvas);
  }

  const w = spriteCanvas.width;
  const h = spriteCanvas.height;
  const ctx = spriteCanvas.getContext('2d');
  const data = ctx.getImageData(0, 0, w, h).data;
  const mask = new Uint8Array(w * h);

  for (let i = 0; i < w * h; i++) {
    mask[i] = data[i * 4 + 3] > 0 ? 1 : 0;
  }

  const entry = { w, h, mask };
  _maskCache.set(spriteCanvas, entry);
  return entry;
}

function getEntityBounds(entity, sprite) {
  const scale = entity.baseScale || entity.scale || 1;
  const w = sprite.width * scale;
  const h = sprite.height * scale;
  return {
    left: entity.x - w / 2,
    top: entity.y - h / 2,
    right: entity.x + w / 2,
    bottom: entity.y + h / 2,
    w,
    h,
    scale,
  };
}

/**
 * Checks AABB broad-phase followed by pixel-mask narrow-phase collision.
 */
function checkSpriteCollision(entityA, spriteA, entityB, spriteB) {
  if (!spriteA || !spriteB) return false;

  const a = getEntityBounds(entityA, spriteA);
  const b = getEntityBounds(entityB, spriteB);

  // Broad-phase AABB
  if (
    a.right <= b.left ||
    a.left >= b.right ||
    a.bottom <= b.top ||
    a.top >= b.bottom
  ) {
    return false;
  }

  // Narrow-phase pixel mask
  const maskA = getPixelMask(spriteA);
  const maskB = getPixelMask(spriteB);
  const flipA = entityA.facingX < 0;
  const flipB = entityB.facingX < 0;

  const overlapLeft = Math.floor(Math.max(a.left, b.left));
  const overlapRight = Math.ceil(Math.min(a.right, b.right));
  const overlapTop = Math.floor(Math.max(a.top, b.top));
  const overlapBottom = Math.ceil(Math.min(a.bottom, b.bottom));

  for (let wy = overlapTop; wy < overlapBottom; wy++) {
    const ay = Math.floor((wy - a.top) / a.scale);
    const by = Math.floor((wy - b.top) / b.scale);
    if (ay < 0 || ay >= maskA.h || by < 0 || by >= maskB.h) continue;

    for (let wx = overlapLeft; wx < overlapRight; wx++) {
      let ax = Math.floor((wx - a.left) / a.scale);
      let bx = Math.floor((wx - b.left) / b.scale);
      if (ax < 0 || ax >= maskA.w || bx < 0 || bx >= maskB.w) continue;

      if (flipA) ax = maskA.w - 1 - ax;
      if (flipB) bx = maskB.w - 1 - bx;

      if (maskA.mask[ay * maskA.w + ax] && maskB.mask[by * maskB.w + bx]) {
        return true;
      }
    }
  }

  return false;
}
