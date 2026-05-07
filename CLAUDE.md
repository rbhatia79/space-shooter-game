# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the Game

No build system. Serve via a local HTTP server (Phaser's asset loader requires HTTP, not `file://`):

```bash
python3 -m http.server 8080
# then open http://localhost:8080
```

## Architecture

**Pure browser JS — no bundler, no npm.** Five script tags in `index.html` load Phaser 3.60.0 from CDN, then each scene file, then `main.js`. All scene classes are globals.

Scene flow: `BootScene` → `TitleScene` → `GameScene` → `GameOverScene`

- **BootScene** (`src/BootScene.js`): Loads all assets, generates 4 procedural textures via `createStarTextures()` (`star-far`, `star-mid`, `star-near`, `enemy-orb`), and registers all animations. Everything used by later scenes is set up here.
- **TitleScene** (`src/TitleScene.js`): Difficulty selection (stored in `this.registry`), high score from `localStorage`. Has its own 3-layer parallax starfield.
- **GameScene** (`src/GameScene.js`): All gameplay — ~1100 lines. See architecture notes below.
- **GameOverScene** (`src/GameOverScene.js`): Score display, difficulty selector, restart/title buttons.

**Shared state** flows via `this.registry` (difficulty) and `localStorage` (high score). Score/wave are passed as `data` to `GameOverScene` via `scene.start('GameOver', { score, wave })`.

## GameScene Architecture

### Wave State Machine

`this.waveState` drives the main game loop:

```
idle → banner → spawning → clearing → done
                                        ↓ (every 3rd wave)
                               boss-warning → boss-fight → boss-dying
```

- `spawning`: formations from `this.formationQueue` are dispatched on a timer. When the queue empties, transitions to `clearing`.
- `clearing`: waits for `this.enemies.countActive(true) === 0`, then calls `checkWaveComplete()`.
- `done`: shows "WAVE X CLEAR!" banner, then either `startWave(n+1)` or `startBossSequence()` if `currentWave % 3 === 0`.
- Boss fight uses physics velocity (not tweens) for the boss entrance to avoid animation system conflicts.

### Physics Groups

All bullets, enemies, and projectiles live in `this.physics.add.group()` instances:
- `this.bullets` / `this.enemyBullets` / `this.bossProjectiles`
- `this.enemies` / `this.asteroids` / `this.powerups`

Out-of-bounds cleanup runs every frame in `update()` (~line 1059): destroyed sprites are removed from groups via `destroy()`.

### Parallax Starfield

The background is 212 individual `this.add.image()` sprites in `this.bgStarObjs = [{img, speed}]` — three layers (star-far, star-mid, star-near). Each scrolls independently by incrementing `img.y` in `update()` and wraps at y > 650. No tiling sprites — this avoids seam artifacts.

### Power-up System

Active power-up type stored in `this.activePowerUp` (string: `'pu-double'`, `'pu-speed'`, `'pu-shield'`). Timer in `this.powerUpTimer` (seconds). `deactivatePowerUp()` clears both. Shield state is a boolean `this.hasShield` with a visual `this.shieldGfx` (Graphics object drawn in `update()`).

## Critical Phaser 3.60 Gotcha — Overlap Parameter Order

**When `physics.add.overlap(group, sprite, callback)` is called with a group first and a sprite second, Phaser internally calls `collideSpriteVsGroup(sprite, group)` and fires `callback(sprite, groupMember)` — NOT `callback(groupMember, sprite)`.**

This has caused multiple bugs in this codebase. The rule for all overlap registrations:

| Registration | Phaser calls callback as |
|---|---|
| `overlap(sprite, group, cb)` | `cb(sprite, groupMember)` |
| `overlap(group, sprite, cb)` | `cb(sprite, groupMember)` ← swapped! |
| `overlap(group, group, cb)` | `cb(group1member, group2member)` |

All six collision handlers in `createColliders()` (line ~198) and `spawnBoss()` (line ~632) have been audited and fixed to match Phaser's actual callback order.

## Development Practices

### Manual Playtest Checklist

There is no automated test framework — correctness is verified by playing the game. Run this checklist after any change to game logic, collision, or the wave state machine:

**Core loop**
- [ ] Player moves in all 4 directions and stays within bounds (keyboard and touch drag)
- [ ] Bullets fire continuously while Space is held; double-shot fires two parallel bolts
- [ ] Enemy bullets hit the player: bullet disappears, life is lost, invincibility flash plays, player respawns
- [ ] Player collision with enemy body: same result as above
- [ ] Shield absorbs one hit, breaks with a blue flash, player is briefly invincible after break
- [ ] Taking damage resets the kill streak and score multiplier to ×1

**Wave progression**
- [ ] Wave 1 spawns, clears when all enemies are dead, "WAVE 1 CLEAR!" banner appears
- [ ] Wave 3 clear triggers "WARNING" flash, boss enters from the top under physics velocity
- [ ] Boss HP bar appears, boss takes damage from bullets (spark FX on hit)
- [ ] Boss phases change at 66% and 33% HP (ray spread, then side cannons)
- [ ] Boss death: chained explosions, screen flash, 2000 pts added, wave 4 begins
- [ ] Wave 6 also triggers a second boss fight (boss repeats every 3 waves)

**Scoring and persistence**
- [ ] Score increments correctly per enemy type (100 / 200 / 350 / 2000 for boss)
- [ ] Kill streak multiplier reaches ×2 at 10 kills, ×3 at 25 without being hit
- [ ] New high score saves to `localStorage` and shows "NEW HIGH SCORE!" on Game Over
- [ ] High score persists across page refresh

**UI and transitions**
- [ ] Difficulty change on Title Screen carries into the game (affects enemy speed / boss HP)
- [ ] Pause (P or Escape) freezes physics, tweens, and timers; resume restores all
- [ ] "Quit to Title" from pause menu works without leaving game in a broken state
- [ ] "Play Again" from Game Over starts a fresh game with reset score and lives

### Code Patterns to Follow

**Collision handlers** — always match the parameter order Phaser actually calls (see the overlap gotcha section). The pattern used throughout this codebase:

```javascript
// group second → cb(sprite, groupMember) — no swap needed
this.physics.add.overlap(this.player, this.enemies, this.onEnemyHitPlayer, null, this);

// group first → Phaser swaps → cb(sprite, groupMember) — handler must reflect the swap
this.physics.add.overlap(this.enemyBullets, this.player, this.onEnemyBulletHitPlayer, null, this);
// handler: onEnemyBulletHitPlayer(player, bullet) { ... }
```

**Delayed callbacks with dead-check** — any `this.time.delayedCall` that touches game objects must guard against the player dying during the delay:

```javascript
this.time.delayedCall(900, () => {
  if (this.dead) return;
  // ... safe to operate on sprites
});
```

**Sprite cleanup** — use `disableBody(true, true)` to deactivate mid-game (keeps the object pooled), and `destroy()` for permanent removal. The OOB cleanup loop in `update()` calls `destroy()` on out-of-bounds sprites — do not call `disableBody` in that loop.

**Active guard in collision handlers** — always check `!sprite.active` at the top of every collision callback. Multiple overlaps can fire in the same physics step for the same sprite:

```javascript
onBulletHitEnemy(bullet, enemy) {
  if (!bullet.active || !enemy.active) return;
  // ...
}
```

### Comments

Add a comment when the *why* is non-obvious: a Phaser quirk, a workaround for a specific engine behaviour, or an invariant that would surprise a reader. Do not comment what the code does — well-named methods and variables already do that.

```javascript
// Phaser calls overlap(group, sprite, cb) as cb(sprite, groupMember) — params are swapped
onEnemyBulletHitPlayer(player, bullet) { ... }

// Enter via physics velocity — avoids tween system conflicts with the wave state machine
this.boss.setVelocityY(130);
```

### When Adding a New Feature

1. Identify where in the wave state machine the feature lives (or whether it's a parallel system like power-ups).
2. Add the collision handler first, verify the parameter order against the overlap table before writing any logic.
3. Play through the manual checklist above, focusing on the sections most likely to be affected.
4. If the feature involves a new `time.delayedCall`, confirm the dead-check guard is present.

## Asset Pipeline

Runtime assets live in `/assets/` (pre-processed PNGs). Source art is in `/Legacy Collection/` and is never loaded directly. If replacing or adding a spritesheet, update both:
1. `BootScene.preload()` — load the asset
2. `BootScene.createAnimations()` — register the animation key

Enemy bullets use a procedurally generated `enemy-orb` texture (10×10 red orb, created in `createStarTextures()`), not the `pulse` spritesheet. The `pulse` spritesheet is loaded but currently unused.
