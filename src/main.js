const config = {
  type: Phaser.AUTO,
  width: 480,
  height: 640,
  backgroundColor: '#000011',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.NO_CENTER
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 0 }, debug: false }
  },
  scene: [BootScene, TitleScene, GameScene, GameOverScene]
};

new Phaser.Game(config);
