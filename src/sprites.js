/**
 * sprites.js
 * Generates pixel-art sprites at load time onto offscreen canvases from
 * character-grid definitions, plus a drawSprite() helper with scaling,
 * glow, and flip support.
 */

const SPRITE_PALETTE = Object.freeze({
  '.': null,
  W: '#ffffff',
  C: '#4cc9f0',
  B: '#2b59c3',
  D: '#162038',
  G: '#06d6a0',
  Y: '#ffd166',
  O: '#f78c6b',
  R: '#ef476f',
  P: '#9b5de5',
  M: '#8b949e',
  K: '#0b0d13',
});

const SPRITE_GRIDS = {
  // Multi-frame player animation (12x12)
  player_0: [
    '....CCCC....',
    '...CCCCCC...',
    '..CCWWWWCC..',
    '..CCWDDWCC..',
    '..CCCCCCCC..',
    '.BBCCCCCCBB.',
    '.B.CCCCCC.B.',
    '...CC..CC...',
    '...CC..CC...',
    '..BB....BB..',
    '..YY....YY..',
    '............',
  ],
  player_1: [
    '............',
    '....CCCC....',
    '...CCCCCC...',
    '..CCWWWWCC..',
    '..CCWDDWCC..',
    '..CCCCCCCC..',
    '.BBCCCCCCBB.',
    '.B.CCCCCC.B.',
    '...CC..CC...',
    '..BB....BB..',
    '..OO....OO..',
    '............',
  ],
  player_2: [
    '....CCCC....',
    '...CCCCCC...',
    '..CCWWWWCC..',
    '..CCWDDWCC..',
    '..CCCCCCCC..',
    '.BBCCCCCCBB.',
    '.B.CCCCCC.B.',
    '...CC..CC...',
    '...CC..CC...',
    '..BB....BB..',
    '..WW....WW..',
    '............',
  ],

  // Blocker enemy / obstacle (12x12)
  blocker: [
    '..PPPPPPPP..',
    '.PDDDDDDDDP.',
    'PDDPPPPPPDDP',
    'PDPWWWWWWPDP',
    'PDPWRRRWRPDP',
    'PDDPPPPPPDDP',
    'PDDDDDDDDDDP',
    'PDPPPPPPPPDP',
    'PDDPPPPPPDDP',
    '.PDDDDDDDDP.',
    '..PPPPPPPP..',
    '............',
  ],

  // Energy orb (10x10)
  energy_orb: [
    '...GGGG...',
    '..GWWWWG..',
    '.GWYYYYWG.',
    'GWYYWWYYWG',
    'GWYWWWWYWG',
    'GWYWWWWYWG',
    'GWYYWWYYWG',
    '.GWYYYYWG.',
    '..GWWWWG..',
    '...GGGG...',
  ],

  // Hazard tile (12x12)
  hazard_tile: [
    'RRRRRRRRRRRR',
    'RKKKKKKKKKKR',
    'RKYYKKKKYYKR',
    'RKKYYKKYYKKR',
    'RKKKYYYYKKKR',
    'RKKKKYYKKKKR',
    'RKKKKYYKKKKR',
    'RKKKYYYYKKKR',
    'RKKYYKKYYKKR',
    'RKYYKKKKYYKR',
    'RKKKKKKKKKKR',
    'RRRRRRRRRRRR',
  ],

  // UI Icons (8x8)
  icon_heart: [
    '.RR..RR.',
    'RRRRRRRR',
    'RRRRRRRR',
    'RRRRRRRR',
    '.RRRRRR.',
    '..RRRR..',
    '...RR...',
    '........',
  ],
  icon_bolt: [
    '...YYY..',
    '..YYY...',
    '.YYY....',
    'YYYYYY..',
    '...YYY..',
    '..YYY...',
    '.YY.....',
    '........',
  ],
  icon_shield: [
    '.CCCCCC.',
    'CWWWWWWC',
    'CWCCCCWC',
    'CWCCCCWC',
    'CWCCCCWC',
    '.CWCCWC.',
    '..CWWC..',
    '...CC...',
  ],
  icon_skull: [
    '..WWWW..',
    '.WWWWWW.',
    'WWKWWKWW',
    'WWWWWWWW',
    '.WWKKWW.',
    '.WWWWWW.',
    '..W.W.W.',
    '........',
  ],
};

function _buildSpriteCanvas(grid, palette = SPRITE_PALETTE) {
  const height = grid.length;
  const width = grid[0] ? grid[0].length : 0;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  for (let y = 0; y < height; y++) {
    const row = grid[y];
    for (let x = 0; x < width; x++) {
      const color = palette[row[x]];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  return canvas;
}

const SPRITES = (() => {
  const bank = {};
  for (const [name, grid] of Object.entries(SPRITE_GRIDS)) {
    bank[name] = _buildSpriteCanvas(grid);
  }
  bank.playerFrames = [bank.player_0, bank.player_1, bank.player_2];
  return Object.freeze(bank);
})();

/**
 * Draws a sprite canvas (or named sprite from SPRITES) with optional
 * scaling, glow, flipX/flipY, alpha, and centering.
 */
function drawSprite(ctx, spriteOrName, x, y, options = {}) {
  const sprite = typeof spriteOrName === 'string' ? SPRITES[spriteOrName] : spriteOrName;
  if (!sprite) return;

  const {
    scale = 1,
    flipX = false,
    flipY = false,
    glowColor = null,
    glowBlur = 10,
    alpha = 1,
    centered = true,
  } = options;

  const drawW = sprite.width * scale;
  const drawH = sprite.height * scale;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha *= alpha;

  if (glowColor) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = glowBlur;
  }

  ctx.translate(x, y);
  if (flipX || flipY) {
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  }

  const dx = centered ? -drawW / 2 : 0;
  const dy = centered ? -drawH / 2 : 0;
  ctx.drawImage(sprite, dx, dy, drawW, drawH);
  ctx.restore();
}
