class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    if (!this.registry.get('difficulty')) {
      this.registry.set('difficulty', 'medium');
    }

    // Scrolling starfield (3 parallax layers, no tiling)
    const tints = [0xffffff, 0xffffff, 0xffffff, 0xcce8ff, 0xfff5dd];
    this.bgStarObjs = [];
    [
      { tex: 'star-far',  count: 130, speed: 0.3, aMin: 0.2, aMax: 0.65, depth: -4 },
      { tex: 'star-mid',  count: 60,  speed: 0.8, aMin: 0.4, aMax: 0.85, depth: -3 },
      { tex: 'star-near', count: 22,  speed: 1.6, aMin: 0.6, aMax: 1.0,  depth: -2 },
    ].forEach(cfg => {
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

    // Title
    this.add.text(240, 130, 'STAR', {
      fontFamily: 'monospace', fontSize: '58px',
      color: '#00ccff', stroke: '#000000', strokeThickness: 8
    }).setOrigin(0.5);

    this.add.text(240, 198, 'WARDEN', {
      fontFamily: 'monospace', fontSize: '58px',
      color: '#ffffff', stroke: '#000000', strokeThickness: 8
    }).setOrigin(0.5);

    this.add.text(240, 255, 'TOP-DOWN SPACE SHOOTER', {
      fontFamily: 'monospace', fontSize: '12px', color: '#447799'
    }).setOrigin(0.5);

    // High score
    const hs = parseInt(localStorage.getItem('starWardenHighScore') || '0', 10);
    this.add.text(240, 300, `HIGH SCORE:  ${hs.toLocaleString()}`, {
      fontFamily: 'monospace', fontSize: '17px',
      color: '#ffdd00', stroke: '#000000', strokeThickness: 4
    }).setOrigin(0.5);

    // Difficulty label
    this.add.text(240, 358, 'SELECT DIFFICULTY', {
      fontFamily: 'monospace', fontSize: '12px', color: '#555555'
    }).setOrigin(0.5);

    // Difficulty buttons
    const diffs = [
      { key: 'easy',   label: 'EASY',   x: 120, color: '#44ff88' },
      { key: 'medium', label: 'MEDIUM', x: 240, color: '#ffdd00' },
      { key: 'hard',   label: 'HARD',   x: 360, color: '#ff4444' }
    ];

    this.diffButtons = {};
    const currentDiff = this.registry.get('difficulty');

    diffs.forEach(d => {
      const isActive = d.key === currentDiff;
      const btn = this.add.text(d.x, 388, d.label, {
        fontFamily: 'monospace', fontSize: '17px',
        color: isActive ? d.color : '#444444',
        stroke: '#000000', strokeThickness: 3,
        padding: { x: 14, y: 12 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      btn.on('pointerover', () => { if (this.registry.get('difficulty') !== d.key) btn.setColor('#aaaaaa'); });
      btn.on('pointerout',  () => { if (this.registry.get('difficulty') !== d.key) btn.setColor('#444444'); });
      btn.on('pointerdown', () => {
        this.registry.set('difficulty', d.key);
        diffs.forEach(dd => {
          this.diffButtons[dd.key].setColor(dd.key === d.key ? dd.color : '#444444');
        });
      });

      this.diffButtons[d.key] = btn;
    });

    // Start button
    const startBtn = this.add.text(240, 468, '[ START GAME ]', {
      fontFamily: 'monospace', fontSize: '24px',
      color: '#00ccff', stroke: '#000000', strokeThickness: 4,
      padding: { x: 20, y: 16 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    startBtn.on('pointerover', () => startBtn.setColor('#ffffff'));
    startBtn.on('pointerout',  () => startBtn.setColor('#00ccff'));
    startBtn.on('pointerdown', () => this.scene.start('Game'));

    this.tweens.add({ targets: startBtn, alpha: 0.55, duration: 700, yoyo: true, repeat: -1 });

    this.add.text(240, 535, 'SPACE or ENTER to start', {
      fontFamily: 'monospace', fontSize: '12px', color: '#444444'
    }).setOrigin(0.5);

    this.add.text(240, 600, 'Arrow Keys / WASD  ·  SPACE to fire  ·  P to pause', {
      fontFamily: 'monospace', fontSize: '11px', color: '#333333'
    }).setOrigin(0.5);

    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('Game'));
    this.input.keyboard.once('keydown-ENTER', () => this.scene.start('Game'));
  }

  update() {
    this.bgStarObjs.forEach(s => {
      s.img.y += s.speed;
      if (s.img.y > 650) {
        s.img.y = Phaser.Math.Between(-10, -2);
        s.img.x = Phaser.Math.Between(0, 480);
      }
    });
  }
}
