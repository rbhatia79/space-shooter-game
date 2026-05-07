// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

const DIFFICULTY_SETTINGS = {
  easy:   { speedMult: 0.70, fireRateMult: 1.6, asteroidDelay: 7000 },
  medium: { speedMult: 1.00, fireRateMult: 1.0, asteroidDelay: 4500 },
  hard:   { speedMult: 1.40, fireRateMult: 0.6, asteroidDelay: 2500 }
};

const ENEMY_CONFIGS = {
  1: { texture: 'enemy1', anim: 'enemy1-idle', hp: 1, speedY: 130, score: 100, fireRate: 3400 },
  2: { texture: 'enemy2', anim: 'enemy2-idle', hp: 1, speedY:  90, score: 200, fireRate: 2600 },
  3: { texture: 'enemy3', anim: 'enemy3-idle', hp: 2, speedY: 110, score: 350, fireRate: 2800 }
};

const FORMATIONS = {
  row:      [ {x:-160,y:0},  {x:-80,y:0},  {x:0,y:0},   {x:80,y:0},   {x:160,y:0}   ],
  vshape:   [ {x:-160,y:-60},{x:-80,y:-30},{x:0,y:0},   {x:80,y:-30},{x:160,y:-60}  ],
  diagonal: [ {x:-160,y:-80},{x:-80,y:-55},{x:0,y:-30}, {x:80,y:-5}, {x:160,y:20}   ]
};

// Procedurally build a formation queue for wave n.
// Later waves get more formations, heavier enemy types, and more variety.
function buildWave(n) {
  const rnd  = (a, b) => Phaser.Math.Between(a, b);
  const pick = arr  => arr[rnd(0, arr.length - 1)];

  // Scale formation count: 2 at wave 1, up to 5 by wave 6+
  const count = Phaser.Math.Clamp(1 + Math.floor(n * 0.7), 2, 5);

  // Type pool shifts toward heavier enemies as waves progress
  const typePool = [];
  if (n <= 2)                      typePool.push(1, 1, 1, 2);
  else if (n <= 4)                 typePool.push(1, 1, 2, 2, 3);
  else if (n <= 6)                 typePool.push(1, 2, 2, 3, 3);
  else                             typePool.push(2, 3, 3, 3);

  const patterns = ['row', 'vshape', 'diagonal'];
  const formations = [];

  for (let i = 0; i < count; i++) {
    const pattern = pick(patterns);
    // Mixed formation: centre enemy can differ from flanks on wave 3+
    const primaryType = pick(typePool);
    const mixType     = n >= 3 && rnd(0, 1) ? pick(typePool) : primaryType;
    formations.push({ pattern, type: primaryType, mixType });
  }

  return formations;
}

const BOSS_SETTINGS = {
  easy:   { hp: 30, phase1Rate: 2000, phase2Rate: 1600, phase3Rate: 1000 },
  medium: { hp: 20, phase1Rate: 1400, phase2Rate: 1100, phase3Rate:  700 },
  hard:   { hp: 12, phase1Rate:  900, phase2Rate:  700, phase3Rate:  450 }
};

// ─────────────────────────────────────────────────────────────────────────────
// GameScene
// ─────────────────────────────────────────────────────────────────────────────

class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create() {
    const diffKey = this.registry.get('difficulty') || 'medium';
    this.diff = DIFFICULTY_SETTINGS[diffKey];

    this.createBackground();
    this.createPlayer();
    this.createGroups();
    this.createPowerUpTextures();
    this.createInput();
    this.createColliders();
    this.initState();
    this.createHUD();
    this.createPauseUI();

    this.time.delayedCall(600, () => this.startWave(1));
  }

  // ── Background ─────────────────────────────────────────────────────────────

  createBackground() {
    // Three parallax star layers — individual sprites so there is no tiling pattern
    const starCfg = [
      { tex: 'star-far',  count: 130, speed: 0.3, aMin: 0.2, aMax: 0.65, depth: -4 },
      { tex: 'star-mid',  count: 60,  speed: 0.8, aMin: 0.4, aMax: 0.85, depth: -3 },
      { tex: 'star-near', count: 22,  speed: 1.6, aMin: 0.6, aMax: 1.0,  depth: -2 },
    ];
    // Colour tints: mostly white, occasional ice-blue or warm-white
    const tints = [0xffffff, 0xffffff, 0xffffff, 0xcce8ff, 0xfff5dd];

    this.bgStarObjs = [];
    starCfg.forEach(cfg => {
      for (let i = 0; i < cfg.count; i++) {
        const img = this.add.image(
          Phaser.Math.Between(0, 480),
          Phaser.Math.Between(0, 640),
          cfg.tex
        ).setDepth(cfg.depth)
         .setAlpha(Phaser.Math.FloatBetween(cfg.aMin, cfg.aMax))
         .setTint(tints[Phaser.Math.Between(0, tints.length - 1)]);
        this.bgStarObjs.push({ img, speed: cfg.speed });
      }
    });

    // Distant planet props — kept for atmosphere, slightly dimmer
    this.eclipseProps = [
      this.add.image(Phaser.Math.Between(40, 440), Phaser.Math.Between(-300, 200), 'eclipse1').setDepth(-1).setAlpha(0.35),
      this.add.image(Phaser.Math.Between(40, 440), Phaser.Math.Between(-600,-100), 'eclipse2').setDepth(-1).setAlpha(0.28),
      this.add.image(Phaser.Math.Between(40, 440), Phaser.Math.Between(-900,-400), 'eclipse1').setDepth(-1).setAlpha(0.22)
    ];
  }

  // ── Player ─────────────────────────────────────────────────────────────────

  createPlayer() {
    this.player = this.physics.add.sprite(240, 540, 'ship')
      .setCollideWorldBounds(true)
      .setDepth(5);
    this.player.setBodySize(36, 36, true);
    this.player.play('ship-idle');

    this.thrustSprite = this.add.sprite(240, 578, 'thrust')
      .setScale(3).setDepth(3);
    this.thrustSprite.play('thrust-anim');

    this.shieldGfx = this.add.graphics().setDepth(6);
  }

  // ── Physics groups ─────────────────────────────────────────────────────────

  createGroups() {
    this.bullets         = this.physics.add.group();
    this.enemyBullets    = this.physics.add.group();
    this.enemies         = this.physics.add.group();
    this.powerups        = this.physics.add.group();
    this.asteroids       = this.physics.add.group();
    this.bossProjectiles = this.physics.add.group();
  }

  // ── Procedural power-up textures ───────────────────────────────────────────

  createPowerUpTextures() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    g.fillStyle(0xffdd00, 1);
    g.fillRect(11, 3, 10, 26);
    g.fillRect(3, 11, 26, 10);
    g.generateTexture('pu-double', 32, 32);

    g.clear();
    g.fillStyle(0x00ffcc, 1);
    g.fillTriangle(16, 2, 3, 30, 29, 30);
    g.fillStyle(0x006644, 1);
    g.fillRect(10, 18, 12, 12);
    g.generateTexture('pu-speed', 32, 32);

    g.clear();
    g.fillStyle(0x2244ff, 1);
    g.fillCircle(16, 16, 16);
    g.fillStyle(0x000022, 1);
    g.fillCircle(16, 16, 10);
    g.fillStyle(0x88aaff, 1);
    g.fillCircle(16, 16, 5);
    g.generateTexture('pu-shield', 32, 32);

    g.destroy();
  }

  // ── Input ──────────────────────────────────────────────────────────────────

  createInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up:    Phaser.Input.Keyboard.KeyCodes.W,
      left:  Phaser.Input.Keyboard.KeyCodes.A,
      down:  Phaser.Input.Keyboard.KeyCodes.S,
      right: Phaser.Input.Keyboard.KeyCodes.D
    });
    this.spaceKey  = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.pauseKey  = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.escKey    = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    this.touch = { active: false, x: 240, y: 540 };
    this.input.on('pointerdown', ptr => { this.touch.active = true;  this.touch.x = ptr.x; this.touch.y = ptr.y; });
    this.input.on('pointermove', ptr => { if (this.touch.active) { this.touch.x = ptr.x; this.touch.y = ptr.y; } });
    this.input.on('pointerup',   ()  => { this.touch.active = false; });
  }

  // ── Colliders ──────────────────────────────────────────────────────────────

  createColliders() {
    this.physics.add.overlap(this.bullets,      this.enemies,  this.onBulletHitEnemy,      null, this);
    this.physics.add.overlap(this.player,        this.enemies,  this.onEnemyHitPlayer,       null, this);
    this.physics.add.overlap(this.enemyBullets,  this.player,   this.onEnemyBulletHitPlayer, null, this);
    this.physics.add.overlap(this.player,        this.asteroids,this.onAsteroidHitPlayer,    null, this);
    this.physics.add.overlap(this.player,        this.powerups, this.onCollectPowerUp,        null, this);
    this.physics.add.overlap(this.bossProjectiles,this.player,  this.onBossProjectileHitPlayer, null, this);
  }

  // ── State ──────────────────────────────────────────────────────────────────

  initState() {
    this.score       = 0;
    this.lives       = 3;
    this.invincible  = false;
    this.dead        = false;
    this.gamePaused  = false;
    this.fireTimer   = 0;
    this.fireRate    = 180;
    this.playerSpeed = 220;

    this.killStreak = 0;
    this.multiplier = 1;

    this.activePowerUp   = null;
    this.powerUpTimer    = 0;
    this.powerUpDuration = 8000;
    this.doubleShot      = false;
    this.hasShield       = false;

    this.currentWave    = 0;
    this.waveState      = 'idle';
    this.formationQueue = [];
    this.formationTimer = 0;
    this.formationDelay = 3500;

    this.asteroidTimer = 0;

    // Boss
    this.boss         = null;
    this.bossHp       = 0;
    this.bossMaxHp    = 0;
    this.bossPhase    = 0;
    this.bossFireTimer= 0;
    this.bossFireRate = 1400;
    this.bossSpawnTime= 0;

    // High score
    this.highScore = parseInt(localStorage.getItem('starWardenHighScore') || '0', 10);
  }

  // ── HUD ────────────────────────────────────────────────────────────────────

  createHUD() {
    const ts = { fontFamily: 'monospace', fontSize: '16px', color: '#ffffff', stroke: '#000000', strokeThickness: 4 };
    const ss = { fontFamily: 'monospace', fontSize: '12px', color: '#aaaaaa', stroke: '#000000', strokeThickness: 3 };

    this.scoreText = this.add.text(10, 10, 'SCORE: 0', ts).setDepth(10);
    this.multText  = this.add.text(10, 30, '',
      { fontFamily: 'monospace', fontSize: '13px', color: '#ffdd00', stroke: '#000000', strokeThickness: 3 }
    ).setDepth(10);

    this.highScoreText = this.add.text(470, 10, 'BEST: 0', {
      fontFamily: 'monospace', fontSize: '14px', color: '#ffdd00', stroke: '#000000', strokeThickness: 3
    }).setOrigin(1, 0).setDepth(10);

    this.waveText = this.add.text(240, 10, '', { ...ts, fontSize: '14px' })
      .setOrigin(0.5, 0).setDepth(10);

    this.add.text(10, 606, 'LIVES:', ss).setDepth(10);
    this.lifeIcons = [];
    for (let i = 0; i < 3; i++) {
      this.lifeIcons.push(
        this.add.sprite(64 + i * 28, 614, 'ship', 0).setScale(0.28).setDepth(10)
      );
    }

    this.puIcon  = this.add.sprite(452, 614, 'pu-double').setVisible(false).setScale(0.75).setDepth(10);
    this.puBarBg = this.add.rectangle(418, 628, 60, 7, 0x333333).setVisible(false).setDepth(10);
    this.puBar   = this.add.rectangle(388, 628, 60, 7, 0x00ccff).setVisible(false).setOrigin(0, 0.5).setDepth(10);

    // Boss HP bar (hidden until boss fight)
    this.bossHpBg  = this.add.rectangle(240, 14, 440, 10, 0x442222).setDepth(15).setVisible(false);
    this.bossHpBar = this.add.rectangle(20, 14, 440, 10, 0xff2222).setOrigin(0, 0.5).setDepth(15).setVisible(false);
    this.bossLabel = this.add.text(240, 14, 'BOSS', {
      fontFamily: 'monospace', fontSize: '9px', color: '#ffffff', stroke: '#000000', strokeThickness: 2
    }).setOrigin(0.5).setDepth(16).setVisible(false);

    // Virtual pause button (top-right)
    const pauseBtn = this.add.text(462, 10, '⏸', {
      fontFamily: 'monospace', fontSize: '18px', color: '#666666',
      padding: { x: 8, y: 8 }
    }).setDepth(10).setInteractive({ useHandCursor: true });
    pauseBtn.on('pointerover',  () => pauseBtn.setColor('#aaaaaa'));
    pauseBtn.on('pointerout',   () => pauseBtn.setColor('#666666'));
    pauseBtn.on('pointerdown',  () => this.togglePause());
  }

  refreshHUD() {
    this.scoreText.setText('SCORE: ' + this.score.toLocaleString());
    this.multText.setText(this.multiplier > 1 ? 'x' + this.multiplier + ' COMBO' : '');
    const hs = Math.max(this.score, this.highScore);
    this.highScoreText.setText('BEST: ' + hs.toLocaleString());
    this.lifeIcons.forEach((icon, i) => icon.setVisible(i < this.lives));
    if (this.currentWave > 0) this.waveText.setText('WAVE ' + this.currentWave);
  }

  updatePowerUpHUD(delta) {
    if (!this.activePowerUp) {
      this.puIcon.setVisible(false);
      this.puBarBg.setVisible(false);
      this.puBar.setVisible(false);
      return;
    }
    this.puIcon.setVisible(true);
    this.puBarBg.setVisible(true);
    this.puBar.setVisible(true);

    this.powerUpTimer -= delta;
    const ratio = Math.max(0, this.powerUpTimer / this.powerUpDuration);
    this.puBar.width = 60 * ratio;
    this.puBar.x = 388;

    if (this.powerUpTimer <= 0) this.deactivatePowerUp();
  }

  updateBossHpBar() {
    if (!this.boss) return;
    const ratio = Math.max(0, this.bossHp / this.bossMaxHp);
    this.bossHpBar.width = 440 * ratio;
    // Colour shifts red→orange→yellow as HP drops
    const color = ratio > 0.66 ? 0xff2222 : ratio > 0.33 ? 0xff8800 : 0xffdd00;
    this.bossHpBar.setFillStyle(color);
  }

  // ── Pause ──────────────────────────────────────────────────────────────────

  createPauseUI() {
    this.pauseOverlay = this.add.rectangle(240, 320, 480, 640, 0x000000, 0.72).setDepth(50).setVisible(false);

    this.add.text(0, 0, '').setDepth(51); // dummy to ensure depth order

    this.pauseTitleText = this.add.text(240, 230, 'PAUSED', {
      fontFamily: 'monospace', fontSize: '42px',
      color: '#ffffff', stroke: '#000000', strokeThickness: 6
    }).setOrigin(0.5).setDepth(51).setVisible(false);

    const resumeBtn = this.add.text(240, 330, '[ RESUME ]', {
      fontFamily: 'monospace', fontSize: '22px',
      color: '#00ccff', stroke: '#000000', strokeThickness: 4,
      padding: { x: 20, y: 14 }
    }).setOrigin(0.5).setDepth(51).setVisible(false).setInteractive({ useHandCursor: true });
    resumeBtn.on('pointerover',  () => resumeBtn.setColor('#ffffff'));
    resumeBtn.on('pointerout',   () => resumeBtn.setColor('#00ccff'));
    resumeBtn.on('pointerdown',  () => this.togglePause());

    const titleBtn = this.add.text(240, 400, '[ QUIT TO TITLE ]', {
      fontFamily: 'monospace', fontSize: '18px',
      color: '#888888', stroke: '#000000', strokeThickness: 3,
      padding: { x: 20, y: 14 }
    }).setOrigin(0.5).setDepth(51).setVisible(false).setInteractive({ useHandCursor: true });
    titleBtn.on('pointerover',  () => titleBtn.setColor('#ffffff'));
    titleBtn.on('pointerout',   () => titleBtn.setColor('#888888'));
    titleBtn.on('pointerdown',  () => this.scene.start('Title'));

    this.pauseUIElements = [this.pauseOverlay, this.pauseTitleText, resumeBtn, titleBtn];
  }

  togglePause() {
    if (this.dead) return;
    this.gamePaused = !this.gamePaused;

    if (this.gamePaused) {
      this.physics.pause();
      this.tweens.pauseAll();
      this.time.paused = true;
    } else {
      this.physics.resume();
      this.tweens.resumeAll();
      this.time.paused = false;
    }

    this.pauseUIElements.forEach(el => el.setVisible(this.gamePaused));
  }

  // ── Wave system ────────────────────────────────────────────────────────────

  startWave(n) {
    if (this.dead) return;
    this.currentWave    = n;
    this.waveState      = 'banner';
    this.formationQueue = buildWave(n);
    this.formationTimer = 0;
    this.enemyBullets.getChildren().filter(b => b.active).forEach(b => b.disableBody(true, true));
    this.refreshHUD();

    this.showBanner('WAVE ' + n, 0x00ccff, () => {
      this.waveState = 'spawning';
      this.spawnNextFormation();
    });
  }

  spawnNextFormation() {
    if (this.formationQueue.length === 0) {
      this.waveState = 'clearing';
      return;
    }
    const def = this.formationQueue.shift();
    this.spawnFormation(def);
  }

  checkWaveComplete() {
    if (this.dead) return;
    if (this.enemies.countActive(true) > 0) return;
    this.waveState = 'done';

    this.showBanner('WAVE ' + this.currentWave + ' CLEAR!', 0x00ff88, () => {
      if (this.dead) return;
      if (this.currentWave % 3 === 0) {
        this.startBossSequence();
      } else {
        this.startWave(this.currentWave + 1);
      }
    });
  }

  showBanner(text, color, onComplete) {
    const hex = '#' + color.toString(16).padStart(6, '0');
    const banner = this.add.text(240, 280, text, {
      fontFamily: 'monospace', fontSize: '28px',
      color: hex, stroke: '#000000', strokeThickness: 6
    }).setOrigin(0.5).setDepth(20).setAlpha(0);

    this.tweens.add({
      targets: banner, alpha: 1, duration: 280,
      yoyo: true, hold: 1400,
      onComplete: () => { banner.destroy(); if (onComplete) onComplete(); }
    });
  }

  // ── Enemy spawning ─────────────────────────────────────────────────────────

  spawnFormation(def) {
    // Random horizontal lane shift so formations don't always enter from centre
    const shift = Phaser.Math.Between(-80, 80);
    // Randomly flip diagonal formations left↔right
    const flipX = def.pattern === 'diagonal' && Phaser.Math.Between(0, 1) ? -1 : 1;

    FORMATIONS[def.pattern].forEach((offset, i) => {
      const x = Phaser.Math.Clamp(240 + offset.x * flipX + shift, 36, 444);
      const y = -50 + offset.y;
      // Centre slot (index 2) can be a different type for mixed formations
      const type = (i === 2 && def.mixType) ? def.mixType : def.type;
      this.spawnEnemy(type, x, y);
    });
  }

  spawnEnemy(type, x, y) {
    const cfg      = ENEMY_CONFIGS[type];
    const speedY   = cfg.speedY   * this.diff.speedMult;
    const fireRate = cfg.fireRate * this.diff.fireRateMult;

    const enemy = this.enemies.create(x, y, cfg.texture);
    enemy.setVelocityY(speedY).setDepth(4);
    enemy.setBodySize(30, 30, true);
    enemy.play(cfg.anim);
    enemy.setData({
      type, hp: cfg.hp, score: cfg.score, speedY, fireRate,
      lastFire:  this.time.now - fireRate + Phaser.Math.Between(400, 1800),
      sineBaseX: x,
      spawnTime: this.time.now,
      zigDir:    Phaser.Math.Between(0, 1) ? 1 : -1
    });
  }

  updateEnemyMovement(enemy, time) {
    const type = enemy.getData('type');

    if (type === 2) {
      const A = 60, omega = 0.002;
      const t = time - enemy.getData('spawnTime');
      enemy.setVelocityX(A * omega * 1000 * Math.cos(omega * t));
    } else if (type === 3) {
      const t      = time - enemy.getData('spawnTime');
      const flip   = Math.floor(t / 1400) % 2 === 0 ? 1 : -1;
      const zigDir = enemy.getData('zigDir');
      enemy.setVelocityX(zigDir * flip * 130 * this.diff.speedMult);
    }
  }

  enemyFire(enemy) {
    if (!enemy.active || this.dead) return;
    const type = enemy.getData('type');

    if (type === 1) {
      this.spawnEnemyBullet(enemy.x, enemy.y, 0, 300);
    } else if (type === 2) {
      const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
      const spd = 260;
      this.spawnEnemyBullet(enemy.x, enemy.y, Math.cos(angle) * spd, Math.sin(angle) * spd);
    } else {
      [-22, 0, 22].forEach(deg => {
        const rad = Phaser.Math.DegToRad(90 + deg);
        this.spawnEnemyBullet(enemy.x, enemy.y, Math.cos(rad) * 280, Math.sin(rad) * 280);
      });
    }
  }

  spawnEnemyBullet(x, y, vx, vy) {
    const b = this.enemyBullets.create(x, y + 20, 'enemy-orb');
    b.setVelocity(vx, vy).setDepth(6);
    b.setBodySize(8, 8, true);
  }

  // ── Player bullets ─────────────────────────────────────────────────────────

  fireBullet() {
    if (this.doubleShot) {
      [-18, 18].forEach(ox => {
        const b = this.bullets.create(this.player.x + ox, this.player.y - 36, 'charged');
        b.setVelocityY(-520).setAngle(-90).setDepth(6);
        b.play('charged-anim');
      });
    } else {
      const b = this.bullets.create(this.player.x, this.player.y - 36, 'bolt');
      b.setVelocityY(-520).setAngle(-90).setDepth(6);
      b.play('bolt-anim');
    }
  }

  // ── Asteroids ──────────────────────────────────────────────────────────────

  spawnAsteroid() {
    const key  = 'asteroid' + Phaser.Math.Between(1, 5);
    const x    = Phaser.Math.Between(40, 440);
    const rock = this.asteroids.create(x, -70, key);
    rock.setVelocityY(Phaser.Math.Between(55, 100)).setDepth(3);
    rock.setAngularVelocity(Phaser.Math.Between(-60, 60) || 30);
  }

  // ── Power-ups ──────────────────────────────────────────────────────────────

  dropPowerUp(x, y) {
    if (Math.random() > 0.15) return;
    const key = Phaser.Utils.Array.GetRandom(['pu-double', 'pu-speed', 'pu-shield']);
    const pu  = this.powerups.create(x, y, key);
    pu.setVelocityY(85).setDepth(7).setData('puType', key);
  }

  onCollectPowerUp(player, pu) {
    if (!pu.active) return;
    const type = pu.getData('puType');
    pu.disableBody(true, true);
    this.score += 50;
    this.activatePowerUp(type);
    this.refreshHUD();
  }

  activatePowerUp(type) {
    this.deactivatePowerUp();
    this.activePowerUp  = type;
    this.powerUpTimer   = this.powerUpDuration;
    this.puIcon.setTexture(type);

    if      (type === 'pu-double') { this.doubleShot  = true; }
    else if (type === 'pu-speed')  { this.playerSpeed = 340;  }
    else if (type === 'pu-shield') { this.hasShield   = true; }
  }

  deactivatePowerUp() {
    if (!this.activePowerUp) return;
    const type = this.activePowerUp;
    this.activePowerUp = null;

    if      (type === 'pu-double') { this.doubleShot  = false; }
    else if (type === 'pu-speed')  { this.playerSpeed = 220;   }
    else if (type === 'pu-shield') { this.hasShield   = false; this.shieldGfx.clear(); }
  }

  // ── Boss sequence ──────────────────────────────────────────────────────────

  startBossSequence() {
    if (this.dead) return;
    this.waveState = 'boss-warning';

    // Flash WARNING 6 times before boss enters
    let flashes = 0;
    const flash = () => {
      if (this.dead) return;
      if (flashes >= 6) { this.spawnBoss(); return; }
      const color = flashes % 2 === 0 ? '#ff3333' : '#ff8800';
      const w = this.add.text(240, 280, '! WARNING !', {
        fontFamily: 'monospace', fontSize: '36px', color,
        stroke: '#000000', strokeThickness: 7
      }).setOrigin(0.5).setDepth(20);
      this.time.delayedCall(280, () => { w.destroy(); flashes++; flash(); });
    };
    flash();
  }

  spawnBoss() {
    if (this.dead) return;
    this.waveState = 'boss-fight';

    const diffKey     = this.registry.get('difficulty') || 'medium';
    const bs          = BOSS_SETTINGS[diffKey] || BOSS_SETTINGS['medium'];
    this.bossMaxHp    = bs.hp;
    this.bossHp       = bs.hp;
    this.bossPhase    = 1;
    this.bossFireTimer= 0;
    this.bossFireRate = bs.phase1Rate;
    this.bossSpawnTime= 0; // reset; set when boss reaches fight position

    this.boss = this.physics.add.sprite(240, -160, 'boss').setDepth(4);
    this.boss.play('boss-idle');
    this.boss.body.allowGravity = false;
    this.boss.setBodySize(150, 110, true);
    // Enter via physics velocity — avoids tween system entirely
    this.boss.setVelocityY(130);

    // Thrust flame — follows boss y manually in updateBoss
    this.bossThrust = this.add.sprite(240, -74, 'boss-thrust').setDepth(3).setScale(1.2);
    this.bossThrust.play('boss-thrust-anim');

    // Cannons (Phase 3) — hidden, parked off-screen until phase 3
    this.cannonLeft  = this.add.image(-200, -200, 'cannon-left').setDepth(4).setVisible(false);
    this.cannonRight = this.add.image(-200, -200, 'cannon-right').setDepth(4).setVisible(false);

    // HP bar
    this.bossHpBg.setVisible(true);
    this.bossHpBar.setVisible(true);
    this.bossLabel.setVisible(true);
    this.updateBossHpBar();

    // Bullet collider
    this.bossBulletOverlap = this.physics.add.overlap(
      this.bullets, this.boss, this.onBulletHitBoss, null, this
    );
  }

  updateBoss(time, delta) {
    if (!this.boss || !this.boss.active) return;

    const entered = this.boss.y >= 145;

    if (!entered) {
      // Still entering — clamp at destination and sync thrust
      this.bossThrust.x = this.boss.x;
      this.bossThrust.y = this.boss.y + 86;
      return;
    }

    // Lock y at fight position once arrived
    if (this.boss.body.velocity.y > 0) {
      this.boss.setVelocityY(0);
      this.boss.y = 145;
      this.bossThrust.y = 145 + 86;
      this.bossSpawnTime = time; // start sine clock from arrival
    }

    const elapsed = time - this.bossSpawnTime;
    const newX    = 240 + Math.sin(elapsed * 0.0007) * 80;
    this.boss.x       = newX;
    this.bossThrust.x = newX;

    if (this.cannonLeft.visible) {
      this.cannonLeft.x  = newX - 110;
      this.cannonRight.x = newX + 110;
      this.cannonLeft.y  = 145 + 30;
      this.cannonRight.y = 145 + 30;
    }

    this.bossFireTimer += delta;
    if (this.bossFireTimer >= this.bossFireRate) {
      this.bossFire();
      this.bossFireTimer = 0;
    }
  }

  bossFire() {
    if (!this.boss || !this.boss.active || this.dead) return;
    const bx = this.boss.x;
    const by = this.boss.y + 60;

    if (this.bossPhase === 1) {
      this.spawnBossProjectile(bx, by, 0, 300, 'boss-bolt', 'boss-bolt-anim', 3);
    } else if (this.bossPhase === 2) {
      // Fan of waveform shots
      [-35, -15, 0, 15, 35].forEach(deg => {
        const rad = Phaser.Math.DegToRad(90 + deg);
        this.spawnBossProjectile(bx, by, Math.cos(rad) * 280, Math.sin(rad) * 280, 'waveform', 'waveform-anim', 1);
      });
    } else {
      // Center bolt + cannon bolts
      this.spawnBossProjectile(bx, by, 0, 340, 'boss-bolt', 'boss-bolt-anim', 3);
      if (this.cannonLeft.visible) {
        this.spawnBossProjectile(this.cannonLeft.x,  this.cannonLeft.y,  -70, 320, 'boss-bolt', 'boss-bolt-anim', 3);
        this.spawnBossProjectile(this.cannonRight.x, this.cannonRight.y,  70, 320, 'boss-bolt', 'boss-bolt-anim', 3);
      }
    }
  }

  spawnBossProjectile(x, y, vx, vy, texture, anim, scale) {
    const p = this.bossProjectiles.create(x, y, texture);
    p.setVelocity(vx, vy).setDepth(6).setScale(scale || 1);
    p.setAngle(Phaser.Math.RadToDeg(Math.atan2(vy, vx)));
    p.setBodySize(14, 14, true);
    p.play(anim);
  }

  updateBossPhase() {
    if (!this.bossMaxHp) return; // guard against divide-by-zero / NaN
    const ratio = this.bossHp / this.bossMaxHp;
    if (!isFinite(ratio)) return;
    const diffKey = this.registry.get('difficulty') || 'medium';
    const bs      = BOSS_SETTINGS[diffKey] || BOSS_SETTINGS['medium'];

    let newPhase = 1;
    if (ratio <= 0.33)      newPhase = 3;
    else if (ratio <= 0.66) newPhase = 2;

    if (newPhase !== this.bossPhase) {
      this.bossPhase    = newPhase;
      this.bossFireRate = newPhase === 1 ? bs.phase1Rate : newPhase === 2 ? bs.phase2Rate : bs.phase3Rate;

      if (newPhase === 2) {
        // Phase 2 flash
        this.boss.setTint(0xff8800);
        this.time.delayedCall(300, () => { if (this.boss && this.boss.active) this.boss.clearTint(); });
      } else if (newPhase === 3) {
        // Phase 3: show cannons
        this.boss.setTint(0xff3333);
        this.time.delayedCall(300, () => { if (this.boss && this.boss.active) this.boss.clearTint(); });
        this.cannonLeft.setVisible(true);
        this.cannonRight.setVisible(true);
      }
    }
  }

  // Phaser calls overlap(group, sprite, cb) as cb(sprite, groupMember) → (boss, bullet)
  onBulletHitBoss(boss, bullet) {
    if (!bullet.active || !boss.active) return;
    bullet.disableBody(true, true);

    // Spark FX at impact
    const spark = this.add.sprite(bullet.x, bullet.y, 'spark').setDepth(9).setScale(1.2);
    spark.play('spark-anim');
    spark.once('animationcomplete', () => spark.destroy());

    this.bossHp--;
    this.updateBossHpBar();

    if (this.bossHp > 0) {
      boss.setTint(0xff6666);
      this.time.delayedCall(80, () => { if (boss.active) boss.clearTint(); });
      this.updateBossPhase();
      return;
    }

    this.triggerBossDeath();
  }

  onBossProjectileHitPlayer(player, proj) {
    if (!proj.active || this.invincible || this.dead) return;
    proj.disableBody(true, true);
    this.damagePlayer();
  }

  triggerBossDeath() {
    // Guard: waveState is set to 'boss-dying' on first call, blocking any re-entry
    // from a second bullet landing in the same physics step.
    if (this.waveState === 'boss-dying' || !this.boss) return;
    this.waveState = 'boss-dying';

    if (this.bossBulletOverlap) {
      this.physics.world.removeCollider(this.bossBulletOverlap);
      this.bossBulletOverlap = null;
    }

    // Snapshot position before disabling so explosion chain has stable coords.
    const bossX = this.boss.x;
    const bossY = this.boss.y;

    this.boss.disableBody(true, true);
    this.score += 2000;
    this.refreshHUD();

    // Hide HP bar immediately — don't leave it orphaned if anything below errors.
    this.bossHpBg.setVisible(false);
    this.bossHpBar.setVisible(false);
    this.bossLabel.setVisible(false);

    // Chain of explosions across the boss body
    const positions = [
      {x:0,y:0},{x:-60,y:-20},{x:60,y:-20},{x:-30,y:30},{x:30,y:30},
      {x:0,y:-40},{x:-50,y:10},{x:50,y:10}
    ];
    positions.forEach((offset, i) => {
      this.time.delayedCall(i * 140, () => {
        const boom = this.add.sprite(bossX + offset.x, bossY + offset.y, 'explode-d')
          .setScale(0.9).setDepth(9);
        boom.play('explode-d-anim');
        boom.once('animationcomplete', () => boom.destroy());
      });
    });

    // Screen flash then clean up
    this.time.delayedCall(positions.length * 140 + 200, () => {
      const flash = this.add.rectangle(240, 320, 480, 640, 0xffffff, 0.8).setDepth(25);
      this.tweens.add({ targets: flash, alpha: 0, duration: 400, onComplete: () => flash.destroy() });

      if (this.boss)        { this.boss.destroy();        this.boss = null; }
      if (this.bossThrust)  { this.bossThrust.destroy();  this.bossThrust = null; }
      if (this.cannonLeft)  { this.cannonLeft.destroy();  this.cannonLeft = null; }
      if (this.cannonRight) { this.cannonRight.destroy(); this.cannonRight = null; }

      this.bossProjectiles.getChildren().filter(p => p.active).forEach(p => p.disableBody(true, true));

      this.time.delayedCall(800, () => {
        if (this.dead) return;
        this.startWave(this.currentWave + 1);
      });
    });
  }

  // ── Collision handlers ─────────────────────────────────────────────────────

  onBulletHitEnemy(bullet, enemy) {
    if (!bullet.active || !enemy.active) return;

    const { x, y } = enemy;
    const score    = enemy.getData('score') || 100;
    const hp       = enemy.getData('hp') - 1;
    bullet.disableBody(true, true);

    const hitFx = this.add.sprite(x, y, 'hit').setDepth(9);
    hitFx.play('hit-anim');
    hitFx.once('animationcomplete', () => hitFx.destroy());

    if (hp > 0) {
      enemy.setData('hp', hp);
      enemy.setTint(0xff6666);
      this.time.delayedCall(120, () => { if (enemy.active) enemy.clearTint(); });
      return;
    }

    enemy.disableBody(true, true);

    const boom = this.add.sprite(x, y, 'enemy-explode').setDepth(9);
    boom.play('enemy-explode');
    boom.once('animationcomplete', () => boom.destroy());

    this.killStreak++;
    this.multiplier = this.killStreak >= 25 ? 3 : this.killStreak >= 10 ? 2 : 1;
    this.score += score * this.multiplier;
    this.dropPowerUp(x, y);
    this.refreshHUD();
  }

  onEnemyHitPlayer(player, enemy) {
    if (!enemy.active || this.invincible || this.dead) return;
    enemy.disableBody(true, true);
    this.damagePlayer();
  }

  onEnemyBulletHitPlayer(player, bullet) {
    if (!bullet.active || this.invincible || this.dead) return;
    bullet.disableBody(true, true);
    this.damagePlayer();
  }

  onAsteroidHitPlayer(player, asteroid) {
    if (!asteroid.active || this.invincible || this.dead) return;
    asteroid.disableBody(true, true);
    this.damagePlayer();
  }

  // ── Player damage / respawn ────────────────────────────────────────────────

  damagePlayer() {
    if (this.hasShield) {
      this.deactivatePowerUp();
      this.invincible = true;
      this.player.setTint(0x4488ff);
      this.time.delayedCall(300, () => {
        if (this.player.body) this.player.clearTint();
        this.invincible = false;
      });
      return;
    }

    this.killStreak = 0;
    this.multiplier = 1;
    this.lives--;
    this.refreshHUD();

    if (this.lives <= 0) { this.triggerGameOver(); return; }

    this.invincible = true;
    this.player.body.enable = false;
    this.player.setVisible(false);
    this.thrustSprite.setVisible(false);

    const boom = this.add.sprite(this.player.x, this.player.y, 'enemy-explode')
      .setScale(1.4).setDepth(10);
    boom.play('enemy-explode');
    boom.once('animationcomplete', () => boom.destroy());

    this.time.delayedCall(900, () => {
      if (this.dead) return;
      this.player.body.reset(240, 540);
      this.player.body.enable = true;
      this.player.setAlpha(1).setVisible(true);
      this.thrustSprite.setAlpha(1).setVisible(true);
      this.thrustSprite.setPosition(240, 577);

      this.tweens.add({
        targets: [this.player, this.thrustSprite],
        alpha: 0, duration: 100,
        yoyo: true, repeat: 9,
        onComplete: () => {
          this.player.setAlpha(1);
          this.thrustSprite.setAlpha(1);
          this.invincible = false;
        }
      });
    });
  }

  triggerGameOver() {
    this.dead = true;
    this.tweens.killTweensOf([this.player, this.thrustSprite]);
    this.player.setVisible(false);
    this.thrustSprite.setVisible(false);
    this.shieldGfx.clear();

    // Save high score
    const hs = parseInt(localStorage.getItem('starWardenHighScore') || '0', 10);
    const newHs = this.score > hs;
    if (newHs) localStorage.setItem('starWardenHighScore', String(this.score));
    this.registry.set('newHighScore', newHs);

    const boom = this.add.sprite(this.player.x, this.player.y, 'enemy-explode')
      .setScale(1.6).setDepth(10);
    boom.play('enemy-explode');

    this.time.delayedCall(1400, () => {
      this.scene.start('GameOver', { score: this.score, wave: this.currentWave });
    });
  }

  // ── Update ─────────────────────────────────────────────────────────────────

  update(time, delta) {
    // Scroll star layers — always runs so background moves even when paused/dead
    this.bgStarObjs.forEach(s => {
      s.img.y += s.speed;
      if (s.img.y > 650) {
        s.img.y = Phaser.Math.Between(-10, -2);
        s.img.x = Phaser.Math.Between(0, 480);
      }
    });

    // Eclipse props scroll at medium speed
    this.eclipseProps.forEach(e => {
      e.y += 0.6;
      if (e.y > 750) {
        e.y = Phaser.Math.Between(-300, -80);
        e.x = Phaser.Math.Between(40, 440);
      }
    });

    // Pause toggle checked before any early returns
    if (Phaser.Input.Keyboard.JustDown(this.pauseKey) || Phaser.Input.Keyboard.JustDown(this.escKey)) {
      this.togglePause();
    }
    if (this.gamePaused) return;
    if (this.dead) return;

    // Player movement
    if (this.touch.active) {
      const tx   = Phaser.Math.Clamp(this.touch.x, 32, 448);
      const ty   = Phaser.Math.Clamp(this.touch.y - 90, 32, 608);
      const dx   = tx - this.player.x;
      const dy   = ty - this.player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 4) {
        const spd = Math.min(dist * 7, this.playerSpeed * 1.4);
        this.player.setVelocity((dx / dist) * spd, (dy / dist) * spd);
      } else {
        this.player.setVelocity(0, 0);
      }
    } else {
      const L = this.cursors.left.isDown  || this.wasd.left.isDown;
      const R = this.cursors.right.isDown || this.wasd.right.isDown;
      const U = this.cursors.up.isDown    || this.wasd.up.isDown;
      const D = this.cursors.down.isDown  || this.wasd.down.isDown;
      this.player.setVelocity(
        L ? -this.playerSpeed : R ? this.playerSpeed : 0,
        U ? -this.playerSpeed : D ? this.playerSpeed : 0
      );
    }

    // Thrust + shield follow ship
    this.thrustSprite.setPosition(this.player.x, this.player.y + 37);
    if (this.hasShield) {
      this.shieldGfx.clear();
      this.shieldGfx.lineStyle(3, 0x88aaff, 0.85);
      this.shieldGfx.strokeCircle(this.player.x, this.player.y, 40);
    }

    // Auto-fire
    this.fireTimer += delta;
    if ((this.spaceKey.isDown || this.touch.active) && this.fireTimer >= this.fireRate) {
      this.fireBullet();
      this.fireTimer = 0;
    }

    // Enemy AI (skip during boss fight)
    if (this.waveState !== 'boss-fight' && this.waveState !== 'boss-dying') {
      this.enemies.getChildren().forEach(e => {
        if (!e.active) return;
        this.updateEnemyMovement(e, time);
        if (time - e.getData('lastFire') >= e.getData('fireRate')) {
          this.enemyFire(e);
          e.setData('lastFire', time);
        }
      });
    }

    // Wave state machine
    if (this.waveState === 'spawning') {
      // If queue is empty and all enemies gone, skip the extra timer tick
      if (this.formationQueue.length === 0 && this.enemies.countActive(true) === 0) {
        this.waveState = 'clearing';
      } else {
        this.formationTimer += delta;
        if (this.formationTimer >= this.formationDelay) {
          this.spawnNextFormation();
          this.formationTimer = 0;
        }
      }
    } else if (this.waveState === 'clearing') {
      this.checkWaveComplete();
    } else if (this.waveState === 'boss-fight') {
      this.updateBoss(time, delta);
    }

    // Asteroid spawning (pause during boss for cleaner fight)
    if (this.waveState !== 'boss-fight' && this.waveState !== 'boss-dying') {
      this.asteroidTimer += delta;
      if (this.asteroidTimer >= this.diff.asteroidDelay) {
        this.spawnAsteroid();
        this.asteroidTimer = 0;
      }
    }

    // Power-up HUD
    this.updatePowerUpHUD(delta);

    // Cleanup off-screen / deactivated objects
    const oob = obj => obj.y > 720 || obj.y < -120 || obj.x < -80 || obj.x > 560;
    this.bullets.getChildren().filter(b => !b.active || oob(b)).forEach(b => b.destroy());
    this.enemyBullets.getChildren().filter(b => !b.active || oob(b)).forEach(b => b.destroy());
    this.bossProjectiles.getChildren().filter(b => !b.active || oob(b)).forEach(b => b.destroy());
    this.enemies.getChildren().filter(e => !e.active || e.y > 720).forEach(e => e.destroy());
    this.powerups.getChildren().filter(p => !p.active || p.y > 720).forEach(p => p.destroy());
    this.asteroids.getChildren().filter(a => !a.active || a.y > 720).forEach(a => a.destroy());
  }
}
