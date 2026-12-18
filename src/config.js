/**
 * config.js
 * Central tuning constants for Combo Survival 2D:
 * resolution, speeds, timers, and colors.
 */

const CONFIG = Object.freeze({
  CANVAS: {
    WIDTH: 960,
    HEIGHT: 540,
  },

  SPEEDS: {
    PLAYER: 260,          // px/sec
    DASH: 680,            // px/sec
    PROJECTILE: 540,      // px/sec
    ENEMY_BASE: 110,      // px/sec
    ENEMY_FAST: 185,      // px/sec
    ENEMY_TANK: 75,       // px/sec
  },

  TIMERS: {
    FIXED_DT: 1 / 60,     // seconds
    MAX_DT: 0.05,         // max 50ms delta-time clamp
    DASH_DURATION: 0.14,  // seconds
    DASH_COOLDOWN: 0.85,  // seconds
    FIRE_COOLDOWN: 0.18,  // seconds
    COMBO_WINDOW: 2.5,    // seconds before combo decays
    SPAWN_INTERVAL: 1.6,  // initial seconds between spawns
    MIN_SPAWN_INTERVAL: 0.35,
    INVULN_DURATION: 0.6, // seconds after taking damage
  },

  COLORS: {
    BG: '#121622',
    GRID: '#1b2234',
    PLAYER: '#4cc9f0',
    PLAYER_DASH: '#a8e6ff',
    PROJECTILE: '#ffd166',
    ENEMY_BASE: '#ef476f',
    ENEMY_FAST: '#f78c6b',
    ENEMY_TANK: '#9b5de5',
    PARTICLE_HIT: '#ffd166',
    PARTICLE_KILL: '#ef476f',
    TEXT_PRIMARY: '#e6edf3',
    TEXT_MUTED: '#8b949e',
    COMBO_ACCENT: '#06d6a0',
  },
});
