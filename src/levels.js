/**
 * levels.js
 * Data-driven level configurations (duration, combo window, decay rate,
 * entity lists, target score, and optional tutorial prompt sequence).
 */

const LEVELS = Object.freeze([
  {
    id: 1,
    name: 'Warmup Protocol',
    duration: 45,       // seconds
    comboWindow: 4.0,   // forgiving combo window
    decayRate: 1.5,     // gentle safety decay (% per second)
    entities: [],       // no obstacles in Level 1
    targetScore: 1500,
    tutorialPrompts: [
      'Move with WASD',
      'Press SPACE to combo',
      'Watch the safety meter',
    ],
  },
  {
    id: 2,
    name: 'Neon Gridlock',
    duration: 60,
    comboWindow: 2.8,
    decayRate: 2.5,
    entities: ['blocker', 'energy_orb'],
    targetScore: 4000,
    tutorialPrompts: [],
  },
  {
    id: 3,
    name: 'Overdrive',
    duration: 75,
    comboWindow: 2.2,
    decayRate: 3.2,
    entities: ['blocker', 'energy_orb', 'hazard_tile'],
    targetScore: 8000,
    tutorialPrompts: [],
  },
]);

function getLevelConfig(levelNumber) {
  return LEVELS.find((lvl) => lvl.id === levelNumber) || LEVELS[0];
}
