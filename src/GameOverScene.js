class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(data) {
    const score = data?.score ?? 0;
    const wave  = data?.wave  ?? 1;
    const currentDiff   = this.registry.get('difficulty') || 'medium';
    const isNewHighScore = this.registry.get('newHighScore') === true;
    const highScore = parseInt(localStorage.getItem('starWardenHighScore') || '0', 10);

    this.add.rectangle(240, 320, 480, 640, 0x000000, 0.85);

    this.add.text(240, 130, 'GAME OVER', {
      fontFamily: 'monospace', fontSize: '42px',
      color: '#ff3333', stroke: '#000000', strokeThickness: 6
    }).setOrigin(0.5);

    this.add.text(240, 195, `SCORE: ${score.toLocaleString()}`, {
      fontFamily: 'monospace', fontSize: '26px',
      color: '#ffffff', stroke: '#000000', strokeThickness: 4
    }).setOrigin(0.5);

    this.add.text(240, 232, `Reached wave ${wave}`, {
      fontFamily: 'monospace', fontSize: '16px',
      color: '#888888', stroke: '#000000', strokeThickness: 3
    }).setOrigin(0.5);

    if (isNewHighScore) {
      const nhsText = this.add.text(240, 270, '★  NEW HIGH SCORE!  ★', {
        fontFamily: 'monospace', fontSize: '16px',
        color: '#ffdd00', stroke: '#000000', strokeThickness: 3
      }).setOrigin(0.5);
      this.tweens.add({ targets: nhsText, alpha: 0.3, duration: 500, yoyo: true, repeat: -1 });
    } else {
      this.add.text(240, 270, `HIGH SCORE: ${highScore.toLocaleString()}`, {
        fontFamily: 'monospace', fontSize: '15px',
        color: '#ffdd00', stroke: '#000000', strokeThickness: 3
      }).setOrigin(0.5);
    }

    // Difficulty selector
    this.add.text(240, 328, 'DIFFICULTY', {
      fontFamily: 'monospace', fontSize: '13px', color: '#666666'
    }).setOrigin(0.5);

    const diffs = [
      { key: 'easy',   label: 'EASY',   x: 130, color: '#44ff88' },
      { key: 'medium', label: 'MEDIUM', x: 240, color: '#ffdd00' },
      { key: 'hard',   label: 'HARD',   x: 350, color: '#ff4444' }
    ];

    this.diffButtons = {};
    diffs.forEach(d => {
      const isActive = d.key === currentDiff;
      const btn = this.add.text(d.x, 356, d.label, {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: isActive ? d.color : '#444444',
        stroke: '#000000',
        strokeThickness: 3,
        padding: { x: 12, y: 10 }
      })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      btn.on('pointerover',  () => { if (this.registry.get('difficulty') !== d.key) btn.setColor('#aaaaaa'); });
      btn.on('pointerout',   () => { if (this.registry.get('difficulty') !== d.key) btn.setColor('#444444'); });
      btn.on('pointerdown',  () => {
        this.registry.set('difficulty', d.key);
        diffs.forEach(dd => {
          this.diffButtons[dd.key].setColor(dd.key === d.key ? dd.color : '#444444');
        });
      });

      this.diffButtons[d.key] = btn;
    });

    // Play Again button
    const playBtn = this.add.text(240, 440, '[ PLAY AGAIN ]', {
      fontFamily: 'monospace', fontSize: '22px',
      color: '#00ccff', stroke: '#000000', strokeThickness: 4,
      padding: { x: 20, y: 14 }
    })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    playBtn.on('pointerover',  () => playBtn.setColor('#ffffff'));
    playBtn.on('pointerout',   () => playBtn.setColor('#00ccff'));
    playBtn.on('pointerdown',  () => {
      this.registry.set('newHighScore', false);
      this.scene.start('Game');
    });

    this.tweens.add({ targets: playBtn, alpha: 0.55, duration: 700, yoyo: true, repeat: -1 });

    // Title button
    const titleBtn = this.add.text(240, 510, '[ TITLE ]', {
      fontFamily: 'monospace', fontSize: '17px',
      color: '#667788', stroke: '#000000', strokeThickness: 3,
      padding: { x: 16, y: 12 }
    })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    titleBtn.on('pointerover',  () => titleBtn.setColor('#aabbcc'));
    titleBtn.on('pointerout',   () => titleBtn.setColor('#667788'));
    titleBtn.on('pointerdown',  () => {
      this.registry.set('newHighScore', false);
      this.scene.start('Title');
    });

    this.add.text(240, 570, 'SPACE or ENTER to play again', {
      fontFamily: 'monospace', fontSize: '13px', color: '#444444'
    }).setOrigin(0.5);

    this.input.keyboard.once('keydown-SPACE', () => {
      this.registry.set('newHighScore', false);
      this.scene.start('Game');
    });
    this.input.keyboard.once('keydown-ENTER', () => {
      this.registry.set('newHighScore', false);
      this.scene.start('Game');
    });
  }
}
