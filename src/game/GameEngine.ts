import { LOGICAL_HEIGHT, LOGICAL_WIDTH, WEAPONS, Z_HIT_TOLERANCE } from './constants';
import { GameMode, PlayStyle, Projectile } from './types';
import { SoundEngine, VoiceId } from '../audio/SoundEngine';
import { CombatSystem } from '../combat/CombatSystem';
import { ParticleSystem } from '../effects/ParticleSystem';
import { Enemy } from '../entities/Enemy';
import { Player } from '../entities/Player';
import { loadAllGameAssets } from '../graphics/AssetLoader';
import { BackgroundRenderer } from '../graphics/BackgroundRenderer';
import { PortraitBank } from '../graphics/PortraitBank';
import { SpriteBank } from '../graphics/SpriteBank';
import { InputManager } from '../input/InputManager';
import { HudRenderer } from '../ui/HudRenderer';
import { WeaponWheel } from '../ui/WeaponWheel';
import { EndlessManager } from '../world/EndlessManager';
import { StageManager } from '../world/StageManager';

export class GameEngine {
  private readonly renderScale = 4; // 1920x1080 exact integer: 4x bg, 2x 32-bit Hi-Bit sprites, 4x HD text!
  private displayCtx: CanvasRenderingContext2D;
  private worldCanvas: HTMLCanvasElement;
  private worldCtx: CanvasRenderingContext2D;
  private sprites: SpriteBank;
  private portraits: PortraitBank;
  private bg: BackgroundRenderer;
  private hud: HudRenderer;
  private wheel: WeaponWheel;
  private particles: ParticleSystem;

  public player: Player;
  public enemies: Enemy[] = [];
  public combat: CombatSystem;
  public stage: StageManager;
  public endless: EndlessManager;
  public sound: SoundEngine;
  public input: InputManager;

  public mode: GameMode = 'title';
  public playStyle: PlayStyle = 'story';
  public titleSelection: PlayStyle = 'story';
  public assetsLoaded = false;
  public assetLoadRatio = 0;
  private titleNavCooldown = 0;
  private time = 0;
  private hitstopTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private accumulator = 0;
  private readonly fixedDt = 1 / 60;

  private onMobileUiSync?: (state: { finisherReady: boolean; weaponLabel: string; paused: boolean }) => void;

  constructor(
    private canvas: HTMLCanvasElement,
    onMuteSync?: (muted: boolean) => void,
    onMobileUiSync?: (state: { finisherReady: boolean; weaponLabel: string; paused: boolean }) => void,
  ) {
    this.onMobileUiSync = onMobileUiSync;
    this.canvas.width = LOGICAL_WIDTH * this.renderScale;
    this.canvas.height = LOGICAL_HEIGHT * this.renderScale;
    const displayCtx = this.canvas.getContext('2d');
    if (!displayCtx) throw new Error('Canvas 2D context unavailable');
    displayCtx.imageSmoothingEnabled = false;
    this.displayCtx = displayCtx;

    this.worldCanvas = document.createElement('canvas');
    this.worldCanvas.width = LOGICAL_WIDTH;
    this.worldCanvas.height = LOGICAL_HEIGHT;
    const worldCtx = this.worldCanvas.getContext('2d');
    if (!worldCtx) throw new Error('Offscreen 2D context unavailable');
    worldCtx.imageSmoothingEnabled = false;
    this.worldCtx = worldCtx;

    this.sprites = new SpriteBank();
    this.portraits = new PortraitBank();
    this.bg = new BackgroundRenderer();
    this.hud = new HudRenderer();
    this.wheel = new WeaponWheel();
    this.particles = new ParticleSystem();
    this.player = new Player();
    this.combat = new CombatSystem();
    this.stage = new StageManager();
    this.endless = new EndlessManager();
    this.sound = new SoundEngine();
    this.input = new InputManager(() => {
      this.sound.setMusicMuted(!this.sound.musicMuted);
      onMuteSync?.(this.sound.musicMuted);
    });

    // Load Nano Banana 3 HD pixel art sheets, backdrops, portraits & FX asynchronously
    loadAllGameAssets((prog) => {
      this.assetLoadRatio = prog.ratio;
    }).then((assets) => {
      this.sprites.applyExternalAssets(assets);
      this.portraits.applyExternalPortraits(assets.portraits);
      this.bg.applyExternalBackdrops(assets.backgrounds);
      this.hud.applyExternalUiAssets(assets.titleKeyart, assets.titleLogo);
      this.assetsLoaded = true;
      this.assetLoadRatio = 1;
      this.sound.preloadVoices();
    });

    // Clicking/tapping canvas starts/switches mode or selects Weapon Wheel slices!
    this.canvas.addEventListener('pointerdown', (e) => {
      this.sound.unlock();
      if (!this.assetsLoaded) return;
      const rect = this.canvas.getBoundingClientRect();
      const normY = (e.clientY - rect.top) / Math.max(1, rect.height);
      const normX = (e.clientX - rect.left) / Math.max(1, rect.width);
      const logicalX = normX * LOGICAL_WIDTH;
      const logicalY = normY * LOGICAL_HEIGHT;

      if (this.mode === 'playing' && this.stage.briefingTimer > 0) {
        this.stage.skipBriefing();
        return;
      }

      if (this.mode === 'playing' && this.wheel.isOpen) {
        this.wheel.handlePointerTap(logicalX, logicalY, this.player, () => {
          this.sound.playWheelToggle(false);
        });
        return;
      }

      if (this.mode === 'paused') {
        this.mode = 'playing';
        return;
      }

      if (this.mode === 'title') {
        if (normY > 0.68 && normX > 0.5) {
          this.startEndlessMode();
        } else {
          this.startNewGame();
        }
      } else if (this.mode === 'gameover') {
        if (this.playStyle === 'endless') {
          this.startEndlessMode();
        } else {
          this.reviveCurrentWave();
        }
      } else if (this.mode === 'victory' && this.stage.victoryElapsed > 1.2) {
        if (this.stage.showTwistAlert && normX > 0.5) {
          this.startEndlessMode();
        } else {
          this.startNewGame();
        }
      }
    });
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - this.lastTimestamp) / 1000);
      this.lastTimestamp = now;
      this.accumulator += rawDt;

      while (this.accumulator >= this.fixedDt) {
        this.fixedUpdate(this.fixedDt);
        this.accumulator -= this.fixedDt;
      }

      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.sound.playBgm('none');
    this.input.destroy();
  }

  public startNewGame(): void {
    this.sound.unlock();
    this.playStyle = 'story';
    this.player.reset();
    this.enemies = [];
    this.combat.reset();
    this.stage.reset();
    this.particles.reset();
    this.wheel.reset();
    this.hitstopTimer = 0;
    this.shakeTimer = 0;
    this.mode = 'playing';
    this.sound.playBgm('stage');
    this.sound.playVoice('teacher_start', 'high');
  }

  public startEndlessMode(): void {
    this.sound.unlock();
    this.playStyle = 'endless';
    this.enemies = [];
    this.combat.reset();
    this.stage.reset();
    this.endless.reset(this.player);
    this.particles.reset();
    this.wheel.reset();
    this.hitstopTimer = 0;
    this.shakeTimer = 0;
    this.mode = 'playing';
    this.sound.playTwistAlarm();
    this.sound.playBgm('endless');
    this.sound.playVoice('teacher_endless', 'high');
  }

  public returnToTitle(): void {
    this.mode = 'title';
    this.sound.playBgm('none');
  }

  public togglePause(): void {
    if (this.mode === 'playing') {
      this.mode = 'paused';
    } else if (this.mode === 'paused') {
      this.mode = 'playing';
    }
  }

  public reviveCurrentWave(): void {
    this.stage.revivePlayerInWave(this.player);
    this.mode = 'playing';
    this.sound.playBgm('stage');
  }

  private fixedUpdate(realDt: number): void {
    this.time += realDt;
    const inp = this.input.poll();

    if (!this.assetsLoaded) {
      return;
    }

    if (this.mode === 'title') {
      if (this.titleNavCooldown > 0) this.titleNavCooldown = Math.max(0, this.titleNavCooldown - realDt);
      if (inp.weaponDigit === 1) {
        this.titleSelection = 'story';
      } else if (inp.weaponDigit === 2) {
        this.titleSelection = 'endless';
      } else if ((inp.left || inp.right || inp.up || inp.down) && this.titleNavCooldown === 0) {
        this.titleSelection = this.titleSelection === 'story' ? 'endless' : 'story';
        this.titleNavCooldown = 0.2;
      }
      if (inp.confirmPressed) {
        if (this.titleSelection === 'endless') {
          this.startEndlessMode();
        } else {
          this.startNewGame();
        }
      }
      return;
    }

    if (this.mode === 'gameover') {
      if (inp.pausePressed) {
        this.returnToTitle();
        return;
      }
      if (inp.confirmPressed) {
        if (this.playStyle === 'endless') {
          this.startEndlessMode();
        } else {
          this.reviveCurrentWave();
        }
      }
      return;
    }

    if (this.mode === 'paused') {
      if (inp.pausePressed) {
        this.mode = 'playing';
      }
      return;
    }

    if (inp.pausePressed && this.mode === 'playing') {
      this.mode = 'paused';
      return;
    }

    if (this.mode === 'victory') {
      if (this.stage.showTwistAlert && (inp.weaponDigit === 2 || inp.finisherPressed)) {
        this.startEndlessMode();
        return;
      }
      if (this.stage.victoryElapsed > 1.2 && inp.confirmPressed) {
        this.startNewGame();
        return;
      }
      this.stage.update(realDt, this.player, this.enemies, this.stageCallbacks());
      this.particles.spawnVictorySparkles(this.stage.camX);
      this.particles.update(realDt);
      return;
    }

    // --- PLAYING STATE ---
    // Allow instant skip of Cyber Steel-style Stage Briefing Card on attack/confirm
    if (
      this.playStyle === 'story' &&
      this.stage.briefingTimer > 0 &&
      (inp.confirmPressed || inp.punchPressed || inp.kickPressed)
    ) {
      this.stage.skipBriefing();
    }

    // During Cyber Steel-style Stage Briefing Card: brief dramatic pause (skippable anytime!)
    if (this.playStyle === 'story' && this.stage.briefingTimer > 0) {
      this.stage.briefingTimer = Math.max(0, this.stage.briefingTimer - realDt);
      if (this.stage.briefingTimer <= 0) {
        this.stage.activeBriefing = null;
      }
      this.particles.update(realDt * 0.25);
      return;
    }

    // Weapon wheel bullet time!
    this.wheel.update(
      realDt,
      inp,
      this.player,
      () => this.sound.playWheelToggle(false),
      (open) => this.sound.playWheelToggle(open),
    );

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - realDt);
    }

    // Hitstop freeze for punchy arcade impact!
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - realDt);
      return;
    }

    // Golden bullet-time slows enemies/projectiles during Perfect Dodge OR Weapon Wheel!
    const timeScale = this.wheel.isOpen
      ? 0.2
      : this.combat.perfectDodgeSlowTimer > 0
        ? 0.32
        : 1.0;
    const dt = realDt * timeScale;
    const playerDt = this.wheel.isOpen ? realDt * 0.2 : realDt; // Player stays snappy during Perfect Dodge!

    // Suppress attacks while weapon wheel is held open
    const effectiveInput = this.wheel.isOpen
      ? {
          ...inp,
          left: false,
          right: false,
          up: false,
          down: false,
          punchPressed: false,
          kickPressed: false,
          jumpPressed: false,
          dashPressed: false,
          finisherPressed: false,
        }
      : inp;

    const combatEvents = this.combatEvents();
    const isEndless = this.playStyle === 'endless';
    const arenaMinX = isEndless ? this.endless.arenaMinX : this.stage.arenaMinX;
    const arenaMaxX = isEndless ? this.endless.arenaMaxX : this.stage.arenaMaxX;
    const activeProps = isEndless ? [] : this.stage.props;
    const activeDestructibles = isEndless ? this.endless.destructibles : this.stage.destructibles;

    this.player.update(playerDt, effectiveInput, arenaMinX, arenaMaxX, {
      onSwingSound: (heavy, weapon) => this.sound.playSwing(heavy, weapon),
      onJumpSound: () => this.sound.playJump(),
      onDashSound: () => this.sound.playDash(),
      onDashStart: () => {
        this.combat.checkPerfectDodge(this.player, this.enemies, this.particles, combatEvents);
      },
      onWeaponSpecial: (weapon) => {
        this.combat.spawnWeaponSpecial(this.player, weapon, this.particles);
      },
      onGrabKnee: (enemyId) => {
        const target = this.enemies.find((e) => e.id === enemyId);
        if (target) {
          this.combat.executeGrabKnee(this.player, target, this.particles, combatEvents, activeProps);
        }
      },
      onGrabThrow: (enemyId, throwDir) => {
        const target = this.enemies.find((e) => e.id === enemyId);
        if (target) {
          this.sound.playVoice('teacher_throw');
          this.combat.executeGrabThrow(
            this.player,
            target,
            this.enemies,
            this.particles,
            combatEvents,
            activeProps,
            throwDir,
          );
        }
      },
      onPiledriverStart: (enemyId) => {
        const target = this.enemies.find((e) => e.id === enemyId);
        if (target) {
          this.sound.playVoice('teacher_piledriver', 'high');
          this.combat.startPiledriver(target, this.particles);
        }
      },
      onPiledriverSlam: (enemyId) => {
        const target = this.enemies.find((e) => e.id === enemyId);
        if (target) {
          this.combat.executePiledriverSlam(
            this.player,
            target,
            this.enemies,
            this.particles,
            combatEvents,
            activeProps,
          );
        }
      },
      onTryFinisher: () =>
        this.combat.tryExecuteFinisher(
          this.player,
          this.enemies,
          activeProps,
          this.particles,
          combatEvents,
        ),
    });

    // Update Enemies
    for (const enemy of this.enemies) {
      enemy.update(dt, this.player.x, this.player.z, arenaMinX, arenaMaxX, {
        onMeleeAttack: (attacker) => {
          if (
            Math.abs(attacker.x - this.player.x) <= attacker.profile.attackRange + 8 &&
            Math.abs(attacker.z - this.player.z) <= Z_HIT_TOLERANCE &&
            this.player.y < 30
          ) {
            const dir: 1 | -1 = this.player.x >= attacker.x ? 1 : -1;
            if (this.player.takeDamage(attacker.profile.attackDamage, dir)) {
              this.particles.spawnHitSpark(this.player.x, 22, this.player.z, false);
              this.sound.playPlayerHurt();
              this.triggerShake(3.5, 0.14);
            }
          }
        },
        onSpawnProjectile: (proj: Projectile) => {
          this.combat.projectiles.push(proj);
        },
        onWallBounce: (bounced) => {
          this.combat.addScore(30);
          this.particles.spawnHitSpark(bounced.x, bounced.y + 20, bounced.z, true);
          this.particles.spawnText(bounced.x, bounced.z - 42, '撞墙弹回 +30', '#ffd166', 0.95, 0.9);
          this.sound.playHit(true, 'fists');
          this.triggerShake(3, 0.1);
        },
        onThrowLand: (landed) => {
          this.combat.handleThrowLand(landed, this.particles, combatEvents);
        },
      });
    }

    // Combat collision resolution (with destructibles & pickups!)
    this.combat.update(
      dt,
      this.player,
      this.enemies,
      activeProps,
      activeDestructibles,
      this.particles,
      combatEvents,
    );

    // Cleanup faded-out defeated enemies
    this.enemies = this.enemies.filter((e) => !e.removed);

    // Check player defeat
    if (this.player.hp <= 0 && this.player.state === 'knockdown' && this.player.stateTimer <= 0) {
      if (isEndless) {
        this.endless.commitRecord(this.combat.score, this.combat.maxCombo);
      }
      this.mode = 'gameover';
      this.sound.playBgm('none');
      return;
    }

    // Update Stage OR Endless Morning Exercise manager
    if (isEndless) {
      this.endless.update(dt, this.player, this.enemies, () => {
        this.sound.playGoArrow();
      });
    } else {
      this.stage.update(dt, this.player, this.enemies, this.stageCallbacks());
    }
    this.particles.update(dt);

    // Sync mobile touch button indicators (Finisher golden glow + equipped weapon label)
    if (this.onMobileUiSync) {
      const hasReadyBoss = this.enemies.some((e) => e.isFinisherReady());
      this.onMobileUiSync({
        finisherReady: hasReadyBoss || this.player.rage >= this.player.maxRage,
        weaponLabel: WEAPONS[this.player.weapon].shortName,
        paused: false,
      });
    }
  }

  private combatEvents() {
    return {
      onHit: (heavy: boolean, weapon: Player['weapon']) => this.sound.playHit(heavy, weapon),
      onFinisher: (kind: Enemy['kind']) => {
        this.sound.playFinisher(kind);
        this.sound.playVoice('teacher_finisher', 'high');
      },
      onEnemyDefeated: (enemy: Enemy, wasFinisher: boolean) => {
        if (enemy.isBoss && wasFinisher && !enemy.profile.isFinalBoss) {
          window.setTimeout(() => this.sound.playVoice('boss_ko'), 450);
        }
        if (this.playStyle === 'story') {
          this.stage.notifyBossDefeated(enemy, this.player, this.stageCallbacks());
        }
      },
      onPlayerHurt: () => this.sound.playPlayerHurt(),
      onScreenShake: (intensity: number, duration: number) => this.triggerShake(intensity, duration),
      onHitstop: (duration: number) => {
        this.hitstopTimer = Math.max(this.hitstopTimer, duration);
      },
      onPerfectDodge: () => {
        this.sound.playPerfectDodge();
        this.sound.playVoice('teacher_dodge');
      },
      onDeflect: () => this.sound.playDeflect(),
      onPropBreak: () => this.sound.playPropBreak(),
      onPickup: () => this.sound.playPickup(),
      onGrab: () => this.sound.playGrab(),
      onSlam: () => this.sound.playSlam(),
      onTapeMute: () => this.sound.playVoice('teacher_tape'),
      onComboMilestone: (combo: number) => {
        // Cheering colleague tosses a supply pickup onto the floor every 10 hits!
        const minX = this.playStyle === 'endless' ? this.endless.arenaMinX : this.stage.arenaMinX;
        const maxX = this.playStyle === 'endless' ? this.endless.arenaMaxX : this.stage.arenaMaxX;
        const dropKind = this.player.hp < this.player.maxHp * 0.65 ? 'thermos' : 'coffee';
        const dropX = Math.max(minX + 40, Math.min(maxX - 40, this.player.x + this.player.facing * 52));
        this.combat.spawnPickup(dropKind, dropX, 212, 56);
        const msg = `${combo}连击！吃瓜同事声援空投「${dropKind === 'thermos' ? '枸杞保温杯' : '冰美式'}」!`;
        if (this.playStyle === 'endless') {
          this.endless.bannerText = msg;
          this.endless.bannerTimer = 2.4;
        } else {
          this.stage.showToast(msg, 2.4);
        }
        this.sound.playPickup();
      },
    };
  }

  private stageCallbacks() {
    return {
      onWaveStart: (wave: { id: number; bossKind: Enemy['kind'] }) => {
        if (wave.id >= 6) {
          this.sound.playBgm('boss');
        }
        // Play the named Boss's iconic Mandarin voice intro right on the Stage Briefing Card!
        if (wave.bossKind.startsWith('boss_')) {
          this.sound.playVoice(wave.bossKind as VoiceId, 'high');
        }
      },
      onWaveClear: () => {
        this.sound.playGoArrow();
      },
      onWantedChange: (_stars: number, cleared: boolean) => {
        if (!cleared) this.sound.playWantedUp();
      },
      onWeaponUnlocked: () => {
        this.sound.playWantedUp();
      },
      onVictoryStart: () => {
        this.mode = 'victory';
        this.sound.playBgm('victory');
        this.sound.playVoice('teacher_victory', 'high');
      },
      onTwistTrigger: () => {
        this.sound.playTwistAlarm();
      },
    };
  }

  private triggerShake(intensity: number, duration: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  private render(): void {
    const dctx = this.displayCtx;
    const wctx = this.worldCtx;
    const S = this.renderScale;

    dctx.setTransform(1, 0, 0, 1, 0, 0);
    dctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    wctx.setTransform(1, 0, 0, 1, 0, 0);
    wctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    if (!this.assetsLoaded) {
      dctx.save();
      dctx.scale(S, S);
      dctx.imageSmoothingEnabled = false;
      this.hud.renderLoading(dctx, this.assetLoadRatio, this.time);
      dctx.restore();
      return;
    }

    if (this.mode === 'title') {
      dctx.save();
      dctx.scale(S, S);
      dctx.imageSmoothingEnabled = false;
      this.hud.renderTitle(dctx, this.time, this.sprites, this.titleSelection, this.endless.record);
      dctx.restore();
      return;
    }

    const isEndless = this.playStyle === 'endless';
    const camX = isEndless ? 0 : this.stage.camX;
    const activeDestructibles = isEndless ? this.endless.destructibles : this.stage.destructibles;

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      shakeX = Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity);
      shakeY = Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity);
    }

    // === PASS 1: Background (Direct 1080p HD Nano Banana 3 art when loaded, else 480x270 fallback) ===
    const useHdBg = this.bg.hasHighRes(isEndless);
    if (!useHdBg) {
      wctx.save();
      wctx.translate(shakeX, shakeY);
      if (isEndless) {
        this.bg.renderDawnPlayground(wctx, this.time, this.sprites);
      } else {
        this.bg.render(
          wctx,
          camX,
          this.time,
          this.stage.props,
          this.sprites,
          this.stage.victoryActive,
        );
      }
      wctx.restore();
      dctx.imageSmoothingEnabled = false;
      dctx.drawImage(this.worldCanvas, 0, 0, this.canvas.width, this.canvas.height);
    }

    // === PASS 2: HD Backdrops + Transparent Multi-Frame Sprites + Crisp 1080p Text & HUD ===
    dctx.save();
    dctx.scale(S, S);
    dctx.imageSmoothingEnabled = false;

    dctx.save();
    dctx.translate(shakeX, shakeY);
    if (useHdBg) {
      if (isEndless) {
        this.bg.renderDawnPlaygroundHighRes(dctx, this.time);
      } else {
        this.bg.renderHighRes(
          dctx,
          camX,
          this.time,
          this.stage.props,
          this.sprites,
          this.stage.victoryActive,
        );
      }
    }
    if (isEndless) {
      this.bg.renderDawnSigns(dctx, this.time);
    } else {
      this.bg.renderSigns(dctx, camX);
    }

    // Depth-sorted 32-bit Hi-Bit sprites (Player, Enemies, Trash Bin, Destructibles, Pickups)
    dctx.save();
    dctx.translate(-Math.round(camX), 0);

    type DrawItem = { z: number; draw: () => void };
    const drawList: DrawItem[] = [];

    if (!isEndless) {
      const bin = this.stage.props.find((p) => p.kind === 'trashBin');
      if (bin) {
        drawList.push({
          z: bin.z,
          draw: () => {
            const spr =
              bin.state === 'stuffed' ? this.sprites.trashBinStuffed : this.sprites.trashBinIntact;
            const wiggle = bin.state === 'stuffed' && Math.floor(this.time * 8) % 2 === 0 ? 1 : 0;
            dctx.fillStyle = 'rgba(18, 10, 22, 0.38)';
            dctx.beginPath();
            dctx.ellipse(Math.round(bin.x), Math.round(bin.z), 15, 4.5, 0, 0, Math.PI * 2);
            dctx.fill();
            dctx.drawImage(
              spr.canvas,
              Math.round(bin.x - spr.logicalAnchorX + wiggle),
              Math.round(bin.z - spr.logicalAnchorY),
              spr.logicalWidth,
              spr.logicalHeight,
            );
          },
        });
      }
    }

    for (const prop of activeDestructibles) {
      drawList.push({
        z: prop.z,
        draw: () => {
          const spr =
            prop.kind === 'waterCooler'
              ? prop.broken
                ? this.sprites.waterCoolerBroken
                : this.sprites.waterCoolerIntact
              : prop.broken
                ? this.sprites.supplyBoxBroken
                : this.sprites.supplyBoxIntact;
          const shake = prop.shakeTimer > 0 && Math.floor(this.time * 40) % 2 === 0 ? 2 : 0;
          dctx.fillStyle = 'rgba(18, 10, 22, 0.36)';
          dctx.beginPath();
          dctx.ellipse(
            Math.round(prop.x),
            Math.round(prop.z),
            prop.kind === 'waterCooler' ? 14 : 15,
            4.5,
            0,
            0,
            Math.PI * 2,
          );
          dctx.fill();
          dctx.drawImage(
            spr.canvas,
            Math.round(prop.x - spr.logicalAnchorX + shake),
            Math.round(prop.z - spr.logicalAnchorY),
            spr.logicalWidth,
            spr.logicalHeight,
          );
        },
      });
    }

    for (const item of this.combat.pickups) {
      drawList.push({
        z: item.z,
        draw: () => {
          const spr = this.sprites.pickups[item.kind];
          const bob = Math.sin(item.bobPhase) * 2.5;
          dctx.fillStyle = 'rgba(255, 224, 102, 0.35)';
          dctx.beginPath();
          dctx.ellipse(Math.round(item.x), Math.round(item.z), 9, 3, 0, 0, Math.PI * 2);
          dctx.fill();
          dctx.drawImage(
            spr.canvas,
            Math.round(item.x - spr.logicalAnchorX),
            Math.round(item.z - item.y - spr.logicalAnchorY + bob),
            spr.logicalWidth,
            spr.logicalHeight,
          );
        },
      });
    }

    drawList.push({
      z: this.player.z,
      draw: () => this.player.render(dctx, this.sprites),
    });

    for (const enemy of this.enemies) {
      drawList.push({
        z: enemy.z,
        draw: () => enemy.render(dctx, this.sprites),
      });
    }

    drawList.sort((a, b) => a.z - b.z);
    for (const item of drawList) {
      item.draw();
    }

    // World particles + Nano Banana 3 multi-frame hit FX drawn cleanly above characters
    dctx.restore();
    this.particles.renderParticles(dctx, camX, this.sprites.fx);

    // Overhead nameplates, speech bubbles, pickup labels & projectiles
    dctx.save();
    dctx.translate(-Math.round(camX), 0);
    for (const enemy of this.enemies) {
      enemy.renderOverlay(dctx, this.sprites);
    }
    // Crisp labels above ground pickups & destructibles
    for (const item of this.combat.pickups) {
      const label =
        item.kind === 'thermos' ? '枸杞杯 +HP' : item.kind === 'coffee' ? '冰美式 加速' : '粉笔盒 +发疯';
      const bob = Math.sin(item.bobPhase) * 2.5;
      const py = Math.round(item.z - item.y - 24 + bob);
      dctx.font = 'bold 7px "PingFang SC", "Microsoft YaHei", sans-serif';
      dctx.textAlign = 'center';
      dctx.fillStyle = 'rgba(18, 11, 24, 0.84)';
      dctx.fillRect(Math.round(item.x - 24), py - 9, 48, 10);
      dctx.fillStyle = item.kind === 'thermos' ? '#6bff95' : item.kind === 'coffee' ? '#7bdff2' : '#ffe066';
      dctx.fillText(label, Math.round(item.x), py - 1.5);
    }
    for (const p of this.combat.projectiles) {
      const px = Math.round(p.x);
      const py = Math.round(p.z - p.y);
      if (p.kind === 'snackBox') {
        const icon = this.sprites.weaponIcons.snackBox;
        dctx.save();
        dctx.translate(px, py);
        dctx.rotate(this.time * 13 * Math.sign(p.vx || 1));
        dctx.imageSmoothingEnabled = true;
        dctx.drawImage(icon.canvas, -12, -12, 24, 24);
        dctx.restore();
      } else if (p.kind === 'examFan') {
        const icon = this.sprites.weaponIcons.examPapers;
        dctx.save();
        dctx.translate(px, py);
        dctx.rotate(this.time * 16 * Math.sign(p.vx || 1));
        dctx.imageSmoothingEnabled = true;
        dctx.drawImage(icon.canvas, -10, -10, 20, 20);
        dctx.restore();
      } else {
        dctx.fillStyle = p.reflected
          ? '#ffd166'
          : p.kind === 'chat'
            ? '#95ec69'
            : '#ffffff';
        dctx.fillRect(px - 22, py - 8, 44, 14);
        dctx.strokeStyle = p.reflected ? '#e63946' : '#1c121e';
        dctx.lineWidth = 1;
        dctx.strokeRect(px - 21.5, py - 7.5, 43, 13);
        dctx.fillStyle = '#1c121e';
        dctx.textAlign = 'center';
        dctx.font = 'bold 7.5px "PingFang SC", "Microsoft YaHei", sans-serif';
        dctx.fillText(p.text, px, py + 2);
      }
    }
    dctx.restore();

    this.particles.renderTexts(dctx, camX);
    dctx.restore(); // end shake

    // Golden edge tint during Perfect Dodge bullet-time!
    if (this.combat.perfectDodgeSlowTimer > 0) {
      dctx.fillStyle = 'rgba(255, 214, 102, 0.14)';
      dctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      dctx.strokeStyle = 'rgba(255, 224, 102, 0.7)';
      dctx.lineWidth = 3;
      dctx.strokeRect(1.5, 1.5, LOGICAL_WIDTH - 3, LOGICAL_HEIGHT - 3);
    }

    // Screen-anchored HD HUD & GTA Weapon Wheel
    this.hud.renderInGameHud(
      dctx,
      this.mode,
      this.playStyle,
      this.time,
      this.player,
      this.enemies,
      this.combat,
      this.stage,
      this.endless,
      this.sprites,
      this.portraits,
    );

    this.wheel.render(dctx, this.player, this.sprites);
    dctx.restore();
  }
}
