class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    const cx = 240, cy = 320;

    this.add.text(cx, cy - 40, 'STAR WARDEN', {
      fontFamily: 'monospace', fontSize: '28px', color: '#00ccff'
    }).setOrigin(0.5);

    this.add.text(cx, cy, 'LOADING...', {
      fontFamily: 'monospace', fontSize: '14px', color: '#888888'
    }).setOrigin(0.5);

    this.add.rectangle(cx, cy + 40, 302, 18, 0x222222);
    const bar = this.add.rectangle(cx - 150, cy + 40, 0, 16, 0x00ccff).setOrigin(0, 0.5);
    this.load.on('progress', v => { bar.width = 300 * v; });

    // Backgrounds
    this.load.image('bg-back',  'assets/bg-back.png');
    this.load.image('bg-stars', 'assets/bg-stars.png');
    this.load.image('bg-stage', 'assets/bg-stage.png');

    // Eclipse background props
    this.load.image('eclipse1', 'assets/eclipse1.png');
    this.load.image('eclipse2', 'assets/eclipse2.png');

    // Player
    this.load.spritesheet('ship',   'assets/ship.png',   { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('thrust', 'assets/thrust.png', { frameWidth: 16, frameHeight: 10 });

    // Player bullets
    this.load.spritesheet('bolt',    'assets/bolt.png',    { frameWidth: 48, frameHeight: 32 });
    this.load.spritesheet('charged', 'assets/charged.png', { frameWidth: 63, frameHeight: 48 });

    // Enemies
    this.load.spritesheet('enemy1',        'assets/enemy1.png',        { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet('enemy2',        'assets/enemy2.png',        { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet('enemy3',        'assets/enemy3.png',        { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet('enemy-explode', 'assets/enemy-explode.png', { frameWidth: 80, frameHeight: 80 });

    // Enemy bullet
    this.load.spritesheet('pulse', 'assets/pulse.png', { frameWidth: 63, frameHeight: 32 });

    // Hit FX
    this.load.spritesheet('hit', 'assets/hit.png', { frameWidth: 31, frameHeight: 32 });

    // Asteroids (static images)
    for (let i = 1; i <= 5; i++) {
      this.load.image('asteroid' + i, 'assets/asteroid' + i + '.png');
    }

    // Boss
    this.load.spritesheet('boss',       'assets/boss.png',       { frameWidth: 192, frameHeight: 144 });
    this.load.spritesheet('boss-thrust','assets/boss-thrust.png',{ frameWidth: 128, frameHeight: 48  });
    this.load.spritesheet('boss-bolt',  'assets/boss-bolt.png',  { frameWidth: 8,   frameHeight: 8   });
    this.load.spritesheet('boss-rays',  'assets/boss-rays.png',  { frameWidth: 64,  frameHeight: 224 });
    this.load.image('cannon-left',  'assets/cannon-left.png');
    this.load.image('cannon-right', 'assets/cannon-right.png');

    // Boss / FX projectiles
    this.load.spritesheet('waveform', 'assets/waveform.png', { frameWidth: 95, frameHeight: 32 });
    this.load.spritesheet('spark',    'assets/spark.png',    { frameWidth: 63, frameHeight: 32 });

    // Boss death explosion
    this.load.spritesheet('explode-d', 'assets/explode-d.png', { frameWidth: 128, frameHeight: 128 });
  }

  create() {
    this.createStarTextures();
    this.createAnimations();
    this.scene.start('Title');
  }

  createStarTextures() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    // Tiny far star — 2×2 solid dot
    g.fillStyle(0xffffff, 1);
    g.fillRect(0, 0, 2, 2);
    g.generateTexture('star-far', 2, 2);

    // Mid star — soft 4×4 circle
    g.clear();
    g.fillStyle(0xffffff, 0.5);
    g.fillCircle(2, 2, 2);
    g.fillStyle(0xffffff, 1);
    g.fillRect(1, 1, 2, 2);
    g.generateTexture('star-mid', 4, 4);

    // Near/bright star — 6×6 with bright centre
    g.clear();
    g.fillStyle(0xffffff, 0.3);
    g.fillCircle(3, 3, 3);
    g.fillStyle(0xffffff, 0.8);
    g.fillCircle(3, 3, 2);
    g.fillStyle(0xffffff, 1);
    g.fillRect(2, 2, 2, 2);
    g.generateTexture('star-near', 6, 6);

    // Enemy shot — small red photon-torpedo orb (direction-agnostic)
    g.clear();
    g.fillStyle(0xff0000, 0.30);
    g.fillCircle(5, 5, 5);
    g.fillStyle(0xff2200, 0.85);
    g.fillCircle(5, 5, 3);
    g.fillStyle(0xff9966, 1);
    g.fillCircle(5, 5, 1.5);
    g.generateTexture('enemy-orb', 10, 10);

    g.destroy();
  }

  createAnimations() {
    const a = this.anims;

    // Player
    a.create({ key: 'ship-idle',    frames: a.generateFrameNumbers('ship',    { start: 0, end: 4 }), frameRate: 8,  repeat: -1 });
    a.create({ key: 'thrust-anim',  frames: a.generateFrameNumbers('thrust',  { start: 0, end: 1 }), frameRate: 10, repeat: -1 });

    // Player bullets
    a.create({ key: 'bolt-anim',    frames: a.generateFrameNumbers('bolt',    { start: 0, end: 3 }), frameRate: 12, repeat: -1 });
    a.create({ key: 'charged-anim', frames: a.generateFrameNumbers('charged', { start: 0, end: 5 }), frameRate: 12, repeat: -1 });

    // Enemy bullets
    a.create({ key: 'pulse-anim',   frames: a.generateFrameNumbers('pulse',   { start: 0, end: 3 }), frameRate: 12, repeat: -1 });

    // Enemies
    a.create({ key: 'enemy1-idle',  frames: a.generateFrameNumbers('enemy1',  { start: 0, end: 4 }), frameRate: 8,  repeat: -1 });
    a.create({ key: 'enemy2-idle',  frames: a.generateFrameNumbers('enemy2',  { start: 0, end: 3 }), frameRate: 8,  repeat: -1 });
    a.create({ key: 'enemy3-idle',  frames: a.generateFrameNumbers('enemy3',  { start: 0, end: 3 }), frameRate: 8,  repeat: -1 });
    a.create({ key: 'enemy-explode',frames: a.generateFrameNumbers('enemy-explode', { start: 0, end: 6 }), frameRate: 14, repeat: 0 });

    // FX
    a.create({ key: 'hit-anim',     frames: a.generateFrameNumbers('hit',     { start: 0, end: 2 }), frameRate: 15, repeat: 0 });

    // Boss
    a.create({ key: 'boss-idle',        frames: a.generateFrameNumbers('boss',       { start: 0, end: 4  }), frameRate: 8,  repeat: -1 });
    a.create({ key: 'boss-thrust-anim', frames: a.generateFrameNumbers('boss-thrust',{ start: 0, end: 1  }), frameRate: 10, repeat: -1 });
    a.create({ key: 'boss-bolt-anim',   frames: a.generateFrameNumbers('boss-bolt',  { start: 0, end: 1  }), frameRate: 10, repeat: -1 });
    a.create({ key: 'boss-rays-anim',   frames: a.generateFrameNumbers('boss-rays',  { start: 0, end: 10 }), frameRate: 12, repeat: -1 });
    a.create({ key: 'waveform-anim',    frames: a.generateFrameNumbers('waveform',   { start: 0, end: 3  }), frameRate: 12, repeat: -1 });
    a.create({ key: 'spark-anim',       frames: a.generateFrameNumbers('spark',      { start: 0, end: 4  }), frameRate: 15, repeat: 0  });
    a.create({ key: 'explode-d-anim',   frames: a.generateFrameNumbers('explode-d',  { start: 0, end: 11 }), frameRate: 14, repeat: 0  });
  }
}
