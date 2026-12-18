/**
 * game.js
 * Core game state machine, update loop, and orchestration.
 */

class Game {
  constructor(renderer, input) {
    this.renderer = renderer;
    this.input = input;
    this.stateManager = new StateManager(GAME_STATES.MENU);
    this.running = false;
    this.lastTime = 0;
    this.elapsedTime = 0;
    this.level = 1;
    this.levelConfig = getLevelConfig(this.level);
    this.levelDuration = this.levelConfig.duration;
    this.timeRemaining = this.levelDuration;
    this.tutorialStep = 0;
    this.tutorialWatchTimer = 0;
    this.introBannerTimer = 0;
    this.player = new Player();
    this.comboSystem = new ComboSystem();
    this.meters = new Meters();
    this.spawner = new EntitySpawner();
    this.pickups = new PickupSystem();
    this.hazards = new HazardSystem();
    this.zones = new SafeZoneSystem();
    this.sequences = new SequenceChallengeSystem();
    this.effects = new EffectsSystem();
    this.hud = new HUD();
    this.saveData = Storage.load();
    this.fireworkTimer = 0;
    this.menuSelectedIndex = 0;
    this.menuHoveredIndex = -1;
    this.menuButtons = this._createMenuButtons();
    this._loop = this._loop.bind(this);

    this._registerStates();
  }

  _createMenuButtons() {
    const btnW = 280;
    const btnH = 52;
    const btnX = CONFIG.CANVAS.WIDTH / 2 - btnW / 2;
    const startY = 230;
    const gap = 18;

    return [
      { label: 'PLAY', x: btnX, y: startY, w: btnW, h: btnH, target: GAME_STATES.PLAYING },
      { label: 'LEVEL SELECT', x: btnX, y: startY + (btnH + gap), w: btnW, h: btnH, target: GAME_STATES.LEVEL_UP },
      { label: 'HOW TO PLAY', x: btnX, y: startY + (btnH + gap) * 2, w: btnW, h: btnH, target: GAME_STATES.TUTORIAL },
    ];
  }

  resetRun() {
    this.levelConfig = getLevelConfig(this.level);
    this.levelDuration = this.levelConfig.duration;
    this.timeRemaining = this.levelDuration;
    this.tutorialStep = 0;
    this.tutorialWatchTimer = 0;
    this.introBannerTimer = 2.2;
    this.player.reset();
    this.comboSystem.reset();
    this.comboSystem.windowDuration = this.levelConfig.comboWindow;
    this.meters.reset();
    this.meters.decayRate = this.levelConfig.decayRate;
    this.spawner.reset(this.levelConfig);
    this.pickups.reset();
    this.hazards.reset();
    this.zones.reset(this.levelConfig);
    this.sequences.reset(this.levelConfig);
    this.effects.reset();
  }

  _registerStates() {
    const sm = this.stateManager;

    sm.register(GAME_STATES.MENU, {
      enter: () => {
        this.menuSelectedIndex = 0;
        this.menuHoveredIndex = -1;
      },
      exit: () => {},
      update: (dt) => {
        this.renderer.updateMenuParticles(dt);

        // Keyboard navigation
        if (this.input.justPressed('ArrowUp') || this.input.justPressed('KeyW')) {
          this.menuSelectedIndex =
            (this.menuSelectedIndex - 1 + this.menuButtons.length) % this.menuButtons.length;
        } else if (this.input.justPressed('ArrowDown') || this.input.justPressed('KeyS')) {
          this.menuSelectedIndex =
            (this.menuSelectedIndex + 1) % this.menuButtons.length;
        }

        // Mouse hover detection
        const mx = this.input.mouse.x;
        const my = this.input.mouse.y;
        this.menuHoveredIndex = -1;
        for (let i = 0; i < this.menuButtons.length; i++) {
          const b = this.menuButtons[i];
          if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
            this.menuHoveredIndex = i;
            this.menuSelectedIndex = i;
            break;
          }
        }

        // Activate via keyboard or mouse click
        const activateKeyboard =
          this.input.justPressed('Enter') || this.input.justPressed('Space');
        const activateMouse =
          this.menuHoveredIndex !== -1 && this.input.wasMouseJustPressed();

        if (activateKeyboard || activateMouse) {
          const chosen = this.menuButtons[this.menuSelectedIndex];
          if (chosen) {
            sm.setState(chosen.target);
          }
        }
      },
      render: (r) => {
        r.drawMenu(
          this.elapsedTime,
          this.menuButtons,
          this.menuSelectedIndex,
          this.menuHoveredIndex
        );
      },
    });

    sm.register(GAME_STATES.TUTORIAL, {
      update: (dt) => {
        this.renderer.updateMenuParticles(dt);
        if (this.input.justPressed('Enter') || this.input.justPressed('Space')) {
          sm.setState(GAME_STATES.PLAYING);
        } else if (this.input.justPressed('Escape') || this.input.justPressed('Backspace')) {
          sm.setState(GAME_STATES.MENU);
        }
      },
      render: (r) => {
        r.drawHowToPlay();
      },
    });

    sm.register(GAME_STATES.PLAYING, {
      enter: (prevState) => {
        if (prevState !== GAME_STATES.PAUSED) {
          this.resetRun();
        }
      },
      update: (dt) => {
        const hudAction = this.hud.handlePlayingInput(this.input);
        if (hudAction === 'pause' || this.input.justPressed('Escape') || this.input.justPressed('KeyP')) {
          sm.setState(GAME_STATES.PAUSED);
          return;
        }
        if (hudAction === 'restart' || this.input.justPressed('KeyR')) {
          this.resetRun();
          return;
        }

        this.effects.update(dt);
        const scaledDt = dt * this.effects.getTimeScale();

        this.timeRemaining -= scaledDt;
        if (this.timeRemaining <= 0) {
          this.timeRemaining = 0;
          sm.setState(GAME_STATES.VICTORY);
          return;
        }

        this.player.update(scaledDt, this.input);
        const isFinal20 =
          this.levelConfig.escalatingFinal &&
          this.timeRemaining <= this.levelConfig.escalatingFinal;
        this.spawner.update(scaledDt * (isFinal20 ? 1.25 : 1));
        this.pickups.update(scaledDt, this.levelConfig, this.spawner.blockers, this.player);
        this.pickups.checkPickups(this.player, this.comboSystem, this.meters, this.effects);
        this.hazards.update(scaledDt, this.levelConfig, this.player, this.meters);
        this.zones.update(scaledDt, this.player, this.meters);
        this.sequences.update(scaledDt, this.player, this.meters, this.effects);
        const comboBroke = this.comboSystem.update(scaledDt);
        if (comboBroke) {
          this.meters.onComboBreak();
          this.effects.triggerComboBroken(this.player.x, this.player.y);
        }
        this.meters.update(scaledDt);

        if (this.input.justPressed('Space')) {
          this.sequences.onSpacePressed(this.player, this.comboSystem, this.meters, this.effects);
          if (this.comboSystem.triggerAction(this.player.x, this.player.y)) {
            this.comboSystem.registerSuccess(this.player.x, this.player.y - 24, 100);
            this.meters.onSuccess(this.comboSystem.multiplier);
            this.effects.emitComboBurst(this.player.x, this.player.y, this.comboSystem.multiplier);
            this.effects.emitEnergySparkle(this.player.x, this.player.y);
            this.effects.checkMilestone(this.comboSystem.combo, this.player.x, this.player.y);
          }
        }

        // Collision: Player vs Blockers
        if (!this.player.isInvulnerable()) {
          const playerSprite = this.player.getCurrentSprite();
          for (const blocker of this.spawner.blockers) {
            if (checkSpriteCollision(this.player, playerSprite, blocker, SPRITES.blocker)) {
              this.meters.applyHit(20);
              if (this.comboSystem.combo > 0) {
                this.effects.triggerComboBroken(this.player.x, this.player.y);
              }
              this.comboSystem.breakCombo();
              this.player.applyKnockback(blocker.x, blocker.y, 380);
              this.effects.emitHitDebris(this.player.x, this.player.y);
              this.effects.triggerSlowMo(0.14, 0.25);
              this.renderer.triggerShake(10, 0.25);
              this.renderer.triggerFlash(CONFIG.COLORS.ENEMY_BASE, 0.22);
              break;
            }
          }
        }

        this._updateTutorialPrompts(dt);
        if (this.introBannerTimer > 0) {
          this.introBannerTimer = Math.max(0, this.introBannerTimer - dt);
        }

        if (this.meters.lost) {
          sm.setState(GAME_STATES.GAME_OVER);
          return;
        }

        if (this.input.justPressed('KeyL')) {
          sm.setState(GAME_STATES.LEVEL_UP);
        } else if (this.input.justPressed('KeyG')) {
          sm.setState(GAME_STATES.GAME_OVER);
        } else if (this.input.justPressed('KeyV')) {
          sm.setState(GAME_STATES.VICTORY);
        }
      },
      render: (r) => {
        this.zones.render(r.ctx, this.elapsedTime);
        this.hazards.render(r.ctx);
        this.spawner.render(r.ctx);
        this.pickups.render(r.ctx);
        this.sequences.render(r.ctx, this.elapsedTime);
        this.effects.renderTierAura(r.ctx, this.player, this.comboSystem.multiplier, this.elapsedTime);
        this.effects.render(r.ctx);
        this.comboSystem.render(r.ctx);
        this.meters.render(r.ctx, this.elapsedTime);
        this.hud.renderPlayingHUD(r.ctx, {
          level: this.level,
          timeRemaining: this.timeRemaining,
        });
        this.player.render(r.ctx);
        this._renderTutorialPrompt(r.ctx);
        this._renderIntroBanner(r.ctx);
      },
    });

    sm.register(GAME_STATES.PAUSED, {
      enter: () => {
        this.hud.resetPauseSelection();
      },
      update: () => {
        if (this.input.justPressed('Escape') || this.input.justPressed('KeyP')) {
          sm.setState(GAME_STATES.PLAYING);
          return;
        }
        if (this.input.justPressed('KeyR')) {
          this.resetRun();
          sm.setState(GAME_STATES.PLAYING);
          return;
        }
        if (this.input.justPressed('KeyM')) {
          sm.setState(GAME_STATES.MENU);
          return;
        }

        const action = this.hud.handlePauseInput(this.input);
        if (action === 'resume') {
          sm.setState(GAME_STATES.PLAYING);
        } else if (action === 'restart') {
          this.resetRun();
          sm.setState(GAME_STATES.PLAYING);
        } else if (action === 'menu') {
          sm.setState(GAME_STATES.MENU);
        }
      },
      render: (r) => {
        this.zones.render(r.ctx, this.elapsedTime);
        this.hazards.render(r.ctx);
        this.spawner.render(r.ctx);
        this.comboSystem.render(r.ctx);
        this.meters.render(r.ctx, this.elapsedTime);
        this.hud.renderPlayingHUD(r.ctx, {
          level: this.level,
          timeRemaining: this.timeRemaining,
        });
        this.player.render(r.ctx);
        this.hud.renderPauseOverlay(r.ctx);
      },
    });

    sm.register(GAME_STATES.LEVEL_UP, {
      enter: () => {
        this.saveData = Storage.load();
      },
      update: (dt) => {
        this.renderer.updateMenuParticles(dt);
        if (this.input.justPressed('Escape') || this.input.justPressed('Backspace')) {
          sm.setState(GAME_STATES.MENU);
          return;
        }
        const chosenLevel = this.hud.handleLevelSelectInput(this.input, this.saveData);
        if (chosenLevel) {
          this.level = chosenLevel;
          this.resetRun();
          sm.setState(GAME_STATES.PLAYING);
        }
      },
      render: (r) => {
        r.drawMenuParticles();
        this.hud.renderLevelSelect(r.ctx, this.saveData);
      },
    });

    sm.register(GAME_STATES.GAME_OVER, {
      enter: () => {
        this.hud.setupEndButtons('gameover');
      },
      update: () => {
        if (this.input.justPressed('KeyR')) {
          this.resetRun();
          sm.setState(GAME_STATES.PLAYING);
          return;
        }
        if (this.input.justPressed('KeyM')) {
          sm.setState(GAME_STATES.MENU);
          return;
        }

        const action = this.hud.handleEndInput(this.input);
        if (action === 'retry') {
          this.resetRun();
          sm.setState(GAME_STATES.PLAYING);
        } else if (action === 'menu') {
          sm.setState(GAME_STATES.MENU);
        }
      },
      render: (r) => {
        const cause = this.meters.lost ? 'Safety Meter Depleted (0%)' : 'Arena Overwhelmed';
        this.hud.renderGameOverScreen(r.ctx, {
          cause,
          score: this.comboSystem.score,
        });
      },
    });

    sm.register(GAME_STATES.VICTORY, {
      enter: () => {
        const score = this.comboSystem.score;
        const target = this.levelConfig.targetScore || 1000;
        const stars = score >= target ? 3 : score >= target * 0.5 ? 2 : 1;
        this.saveData = Storage.recordLevelComplete(this.level, score, stars);
        this.fireworkTimer = 0;

        if (this.level >= LEVELS.length) {
          this.hud.setupEndButtons('gameover'); // Retry (Play Again) + Menu
        } else {
          this.hud.setupEndButtons('victory');
        }
      },
      update: (dt) => {
        if (this.level >= LEVELS.length) {
          this.effects.update(dt);
          this.fireworkTimer -= dt;
          if (this.fireworkTimer <= 0) {
            this.fireworkTimer = 0.45;
            const fx = 140 + Math.random() * (CONFIG.CANVAS.WIDTH - 280);
            const fy = 90 + Math.random() * 200;
            this.effects.emitComboBurst(fx, fy, 1 + Math.floor(Math.random() * 5));
          }
        }

        if (this.input.justPressed('KeyR')) {
          if (this.level >= LEVELS.length) this.level = 1;
          this.resetRun();
          sm.setState(GAME_STATES.PLAYING);
          return;
        }
        if (this.input.justPressed('KeyM')) {
          sm.setState(GAME_STATES.MENU);
          return;
        }

        const action = this.hud.handleEndInput(this.input);
        if (action === 'next') {
          this.level = Math.min(LEVELS.length, this.level + 1);
          this.resetRun();
          sm.setState(GAME_STATES.PLAYING);
        } else if (action === 'retry') {
          if (this.level >= LEVELS.length) this.level = 1;
          this.resetRun();
          sm.setState(GAME_STATES.PLAYING);
        } else if (action === 'menu') {
          sm.setState(GAME_STATES.MENU);
        }
      },
      render: (r) => {
        if (this.level >= LEVELS.length) {
          this.effects.render(r.ctx);
          const totalScore = Storage.getTotalScore(this.saveData);
          const rank =
            totalScore >= 30000
              ? 'S-RANK: NEON LEGEND'
              : totalScore >= 18000
                ? 'A-RANK: CYBER ACE'
                : 'B-RANK: SURVIVOR';
          this.hud.renderFinalVictoryScreen(r.ctx, { totalScore, rank });
          return;
        }

        const score = this.comboSystem.score;
        const target = this.levelConfig.targetScore || 1000;
        const stars = score >= target ? 3 : score >= target * 0.5 ? 2 : 1;

        this.hud.renderVictoryScreen(r.ctx, {
          level: this.level,
          score,
          maxCombo: this.comboSystem.maxCombo,
          timeSeconds: this.levelDuration,
          stars,
        });
      },
    });
  }

  _updateTutorialPrompts(dt) {
    const prompts = this.levelConfig.tutorialPrompts || [];
    if (this.tutorialStep >= prompts.length) return;

    if (this.tutorialStep === 0) {
      const moved =
        this.input.isDown('KeyW') ||
        this.input.isDown('KeyA') ||
        this.input.isDown('KeyS') ||
        this.input.isDown('KeyD') ||
        this.input.isDown('ArrowUp') ||
        this.input.isDown('ArrowDown') ||
        this.input.isDown('ArrowLeft') ||
        this.input.isDown('ArrowRight');
      if (moved) {
        this.tutorialStep = 1;
      }
    } else if (this.tutorialStep === 1) {
      if (this.input.justPressed('Space')) {
        this.tutorialStep = 2;
        this.tutorialWatchTimer = 3.5;
      }
    } else if (this.tutorialStep === 2) {
      this.tutorialWatchTimer -= dt;
      if (this.tutorialWatchTimer <= 0) {
        this.tutorialStep = 3;
      }
    }
  }

  _renderTutorialPrompt(ctx) {
    const prompts = this.levelConfig.tutorialPrompts || [];
    if (this.tutorialStep >= prompts.length) return;

    const text = prompts[this.tutorialStep];
    const cx = CONFIG.CANVAS.WIDTH / 2;
    const y = CONFIG.CANVAS.HEIGHT - 44;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.COMBO_ACCENT;
    ctx.shadowColor = CONFIG.COLORS.COMBO_ACCENT;
    ctx.shadowBlur = 10;
    ctx.fillText(text, cx, y);
    ctx.restore();
  }

  _renderIntroBanner(ctx) {
    if (this.introBannerTimer <= 0) return;
    const alpha = Math.min(1, this.introBannerTimer * 1.4);
    const cx = CONFIG.CANVAS.WIDTH / 2;
    const cy = 112;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 26px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.shadowColor = CONFIG.COLORS.PLAYER;
    ctx.shadowBlur = 14;
    ctx.fillText(
      `LEVEL ${this.level} — ${this.levelConfig.name.toUpperCase()}`,
      cx,
      cy
    );
    ctx.restore();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    requestAnimationFrame(this._loop);
  }

  _loop(now) {
    if (!this.running) return;

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), CONFIG.TIMERS.MAX_DT);

    this.update(dt);
    this.render();

    requestAnimationFrame(this._loop);
  }

  update(dt) {
    this.elapsedTime += dt;
    this.renderer.updateEffects(dt);
    this.stateManager.update(dt);
    this.input.endFrame();
  }

  render() {
    this.renderer.clear();
    this.renderer.beginShake();
    this.renderer.drawNeonGrid(this.elapsedTime);
    this.stateManager.render(this.renderer);
    this.renderer.endShake();
    this.renderer.drawFlash();
  }
}
