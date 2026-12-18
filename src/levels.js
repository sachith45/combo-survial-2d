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
    comboWindow: 3.1,   // demanding while dodging, but fair
    decayRate: 2.2,
    entities: ['blocker', 'energy_orb'],
    blockerLanes: [
      { axis: 'horizontal', lane: 130, x: 180, speed: 135 },
      { axis: 'horizontal', lane: 410, x: 760, speed: -165 },
      { axis: 'vertical', lane: 220, y: 160, speed: 125 },
      { axis: 'vertical', lane: 740, y: 380, speed: -150 },
    ],
    targetScore: 4000,
    tutorialPrompts: [],
  },
  {
    id: 3,
    name: 'Overdrive',
    duration: 75,
    comboWindow: 2.6,
    decayRate: 3.0,
    entities: ['blocker', 'energy_orb', 'hazard_tile'],
    riskRewardOrbs: true,
    blockerLanes: [
      { axis: 'horizontal', lane: 115, x: 140, speed: 195 },
      { axis: 'horizontal', lane: 270, x: 800, speed: -225 },
      { axis: 'horizontal', lane: 430, x: 200, speed: 210 },
      { axis: 'vertical', lane: 200, y: 150, speed: 185 },
      { axis: 'vertical', lane: 760, y: 400, speed: -215 },
    ],
    targetScore: 8000,
    tutorialPrompts: [],
  },
  {
    id: 4,
    name: 'Collapse',
    duration: 70,
    comboWindow: 2.2,
    decayRate: 2.8,
    entities: ['blocker', 'energy_orb', 'hazard_tile', 'shrinking_zone'],
    riskRewardOrbs: true,
    blockerLanes: [
      { axis: 'horizontal', lane: 140, x: 160, speed: 185 },
      { axis: 'horizontal', lane: 400, x: 780, speed: -210 },
      { axis: 'vertical', lane: 240, y: 160, speed: 175 },
      { axis: 'vertical', lane: 720, y: 380, speed: -195 },
    ],
    targetScore: 12000,
    tutorialPrompts: [],
  },
  {
    id: 5,
    name: 'Singularity',
    duration: 75,
    comboWindow: 2.0,
    decayRate: 3.0,
    entities: [
      'blocker',
      'energy_orb',
      'hazard_tile',
      'shrinking_zone',
      'shifting_zone',
      'sequence',
    ],
    riskRewardOrbs: true,
    escalatingFinal: 20,
    blockerLanes: [
      { axis: 'horizontal', lane: 115, x: 160, speed: 235 },
      { axis: 'horizontal', lane: 270, x: 780, speed: -260 },
      { axis: 'horizontal', lane: 425, x: 220, speed: 245 },
      { axis: 'vertical', lane: 190, y: 150, speed: 225 },
      { axis: 'vertical', lane: 770, y: 390, speed: -250 },
    ],
    targetScore: 18000,
    tutorialPrompts: [],
  },
]);

function getLevelConfig(levelNumber) {
  return LEVELS.find((lvl) => lvl.id === levelNumber) || LEVELS[0];
}
