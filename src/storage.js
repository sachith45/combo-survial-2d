/**
 * storage.js
 * Safe localStorage persistence for level unlocks, best scores, and star ratings.
 */

const SAVE_KEY = 'combo_survival_2d_save_v1';

const Storage = {
  _defaultData() {
    return {
      unlockedLevel: 1,
      bestScores: {},
      stars: {},
    };
  },

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return this._defaultData();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return this._defaultData();
      return {
        unlockedLevel: Math.max(1, Math.min(5, Number(parsed.unlockedLevel) || 1)),
        bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
        stars: parsed.stars && typeof parsed.stars === 'object' ? parsed.stars : {},
      };
    } catch {
      return this._defaultData();
    }
  },

  save(data) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  },

  recordLevelComplete(levelId, score, stars) {
    const data = this.load();
    data.unlockedLevel = Math.max(data.unlockedLevel, Math.min(5, levelId + 1));
    data.bestScores[levelId] = Math.max(data.bestScores[levelId] || 0, score);
    data.stars[levelId] = Math.max(data.stars[levelId] || 0, stars);
    this.save(data);
    return data;
  },

  getTotalScore(data = this.load()) {
    return Object.values(data.bestScores).reduce((sum, val) => sum + (Number(val) || 0), 0);
  },
};
