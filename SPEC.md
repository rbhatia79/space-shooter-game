# Star Warden — Retro Top-Down Space Shooter
### Game Specification v1.0

---

## Overview

A vertical-scrolling top-down space shooter in the style of 1942 and Galaga. The player pilots a gold twin-engine fighter through increasingly difficult waves of alien enemies, collects power-ups, dodges asteroids, and battles a massive boss every three waves. Classic arcade rules: score, lives, escalating difficulty.

---

## Tech Stack

| Item | Choice |
|------|--------|
| Framework | Phaser 3 (JavaScript) |
| Resolution | 480 × 640 (portrait) |
| Target | Browser (index.html) — desktop and mobile |
| Asset format | PNG spritesheets + individual frames |

---

## Requirements

### R1 — Player
- Ship moves in all 4 directions within screen bounds (arrow keys or WASD)
- Auto-fire: bullets stream upward continuously while holding Space (or configurable)
- Player has 3 lives; losing all lives ends the game
- Brief invincibility flash after being hit (1.5 sec)
- Ship displays a thrust flame animation when alive

### R1b — Touch Controls (Mobile)
- **Primary control:** touch and drag anywhere on screen — ship follows the finger with a fixed offset so the ship is never hidden under the thumb
- **Auto-fire:** fires automatically whenever a touch is active; no separate fire button needed
- **Virtual pause button:** small pause icon (top-right corner) tappable on mobile
- Phaser's built-in `pointer` input handles both mouse and touch with the same code path
- Canvas scales to fit the viewport via Phaser `ScaleManager` (`FIT` mode, portrait lock) so the game fills any phone screen without layout changes
- Touch targets for UI buttons (Start, Restart, difficulty) are minimum 48 × 48 px for thumb friendliness
- `<meta name="viewport">` set to prevent pinch-zoom and double-tap zoom on the game page

### R2 — Enemies
- **Enemy Type 1** (Drone): moves straight down, single shot
- **Enemy Type 2** (Scout): slow sine-wave movement, fires aimed shots
- **Enemy Type 3** (Commander): fast zigzag, fires spread shots, higher HP
- Enemies spawn in wave formations: rows, V-shape, and diagonal sweeps
- Enemies that reach the bottom of the screen are destroyed (no life penalty)

### R3 — Boss (every 3 waves)
- Large boss enters from the top, hovers in the upper third of the screen
- Three attack phases that unlock as HP drops:
  - Phase 1 (100%–66% HP): fires bolts straight down
  - Phase 2 (66%–33% HP): fires a spread of rays
  - Phase 3 (33%–0% HP): activates side cannons + increased bolt rate
- Boss death triggers a large explosion sequence and clears the screen

### R4 — Power-ups
- Drop randomly from destroyed enemies (~15% chance)
- Three types, visually distinct (use gem sprites as stand-ins until custom art added):
  - **Double Shot** — fires two parallel bolts
  - **Speed Boost** — increases ship movement speed for 8 seconds
  - **Shield** — absorbs one hit, visible shield ring around ship
- Power-ups scroll downward; disappear if they leave the screen

### R5 — Scoring
- Enemy Type 1: 100 pts
- Enemy Type 2: 200 pts
- Enemy Type 3: 350 pts
- Boss: 2000 pts
- Power-up collected: 50 pts bonus
- Score multiplier: x1 → x2 → x3 for consecutive hits without being hit
- High score persisted in `localStorage`

### R6 — Difficulty
- Player selects difficulty on the title screen: Easy / Medium / Hard
- Affects: enemy speed, enemy fire rate, number of enemies per wave, boss HP
- Easy: forgiving fire rate, slow enemies, 3 HP boss per phase
- Medium: balanced (default tuning)
- Hard: fast enemies, tight formations, aggressive boss, 2x fire rate

### R7 — Game Screens
1. **Title Screen** — game logo, difficulty selector, Start button, high score display
2. **Game** — main play loop with HUD
3. **Wave Clear** — brief "Wave X Complete" banner between waves
4. **Boss Warning** — flashing "WARNING" banner before boss spawns
5. **Game Over** — final score, high score, Restart / Title buttons
6. **Pause** — press P or Escape to pause; overlay with Resume / Quit

### R8 — HUD
- Top-left: current score
- Top-right: high score
- Bottom-left: lives (ship icons)
- Bottom-center: wave number
- Active power-up icon + remaining duration bar shown above lives

---

## Pixel Art Assets

All paths are relative to the project root.

### Player Ship

| Asset | File |
|-------|------|
| Ship 02 idle (5 frames) | `Legacy Collection/Assets/Warped/Characters/top-down-shooter-ship/sprites/ship 02/_0000_Layer-1.png` → `_0004_Layer-5.png` |
| Ship 02 spritesheet (yellow) | `Legacy Collection/Assets/Warped/Characters/top-down-shooter-ship/spritesheets/yellow/ship-02.png` |
| Ship 02 spritesheet (red — alt/damage tint) | `Legacy Collection/Assets/Warped/Characters/top-down-shooter-ship/spritesheets/red/ship-02.png` |
| Thrust animation (ship 01 frames — reuse) | `Legacy Collection/Assets/Warped/Characters/top-down-shooter-ship/sprites/thrust/01/_0000_Layer-2.png`, `_0001_Layer-1.png` |
| Thrust spritesheet | `Legacy Collection/Assets/Warped/Characters/top-down-shooter-ship/spritesheets/thrust/ship-01.png` |

### Enemies

| Asset | File |
|-------|------|
| Enemy 01 spritesheet (5 frames) | `Legacy Collection/Assets/Warped/Characters/top-down-shooter-enemies/spritesheets/enemy-01.png` |
| Enemy 02 spritesheet (4 frames) | `Legacy Collection/Assets/Warped/Characters/top-down-shooter-enemies/spritesheets/enemy-02.png` |
| Enemy 03 spritesheet (4 frames) | `Legacy Collection/Assets/Warped/Characters/top-down-shooter-enemies/spritesheets/enemy-03.png` |
| Enemy explosion (7 frames) | `Legacy Collection/Assets/Warped/Characters/top-down-shooter-enemies/spritesheets/enemy-explosion.png` |
| Enemy 01 individual frames | `Legacy Collection/Assets/Warped/Characters/top-down-shooter-enemies/sprites/enemy-01/` |
| Enemy 02 individual frames | `Legacy Collection/Assets/Warped/Characters/top-down-shooter-enemies/sprites/enemy-02/` |
| Enemy 03 individual frames | `Legacy Collection/Assets/Warped/Characters/top-down-shooter-enemies/sprites/enemy-03/` |
| Enemy death frames | `Legacy Collection/Assets/Warped/Characters/top-down-shooter-enemies/sprites/enemy-death/` |

### Boss

| Asset | File |
|-------|------|
| Boss idle (5 frames) | `Legacy Collection/Assets/Warped/Characters/top-down-boss/PNG/spritesheets/boss.png` |
| Boss thrust | `Legacy Collection/Assets/Warped/Characters/top-down-boss/PNG/spritesheets/boss-thrust.png` |
| Boss bolt projectile | `Legacy Collection/Assets/Warped/Characters/top-down-boss/PNG/spritesheets/bolt.png` |
| Boss rays attack (11 frames) | `Legacy Collection/Assets/Warped/Characters/top-down-boss/PNG/spritesheets/rays.png` |
| Boss cannon left | `Legacy Collection/Assets/Warped/Characters/top-down-boss/PNG/spritesheets/cannon-left.png` |
| Boss cannon right | `Legacy Collection/Assets/Warped/Characters/top-down-boss/PNG/spritesheets/cannon-right.png` |
| Boss helmet (detail layer) | `Legacy Collection/Assets/Warped/Characters/top-down-boss/PNG/spritesheets/helmet.png` |
| Boss individual frames | `Legacy Collection/Assets/Warped/Characters/top-down-boss/PNG/sprites/boss/` |

### Backgrounds & Environment

| Asset | File |
|-------|------|
| **Primary BG** — teal nebula stage | `Legacy Collection/Assets/Warped/Environments/top-down-space-environment/PNG/layers/stage-back.png` |
| Parallax — deep space (blue) | `Legacy Collection/Assets/Warped/Environments/space_background_pack/Blue Version/layered/blue-back.png` |
| Parallax — stars layer | `Legacy Collection/Assets/Warped/Environments/space_background_pack/Blue Version/layered/blue-stars.png` |
| Parallax — stars + nebula combined | `Legacy Collection/Assets/Warped/Environments/space_background_pack/Blue Version/layered/blue-with-stars.png` |
| Parallax — large planet prop | `Legacy Collection/Assets/Warped/Environments/space_background_pack/Blue Version/layered/prop-planet-big.png` |
| Parallax — small planet prop | `Legacy Collection/Assets/Warped/Environments/space_background_pack/Blue Version/layered/prop-planet-small.png` |
| Alt BG — dark cinematic space | `Legacy Collection/Assets/Warped/Environments/space_background_pack/Old Version/layers/parallax-space-backgound.png` |
| Alt BG — stars layer | `Legacy Collection/Assets/Warped/Environments/space_background_pack/Old Version/layers/parallax-space-stars.png` |
| Alt BG — big planet | `Legacy Collection/Assets/Warped/Environments/space_background_pack/Old Version/layers/parallax-space-big-planet.png` |
| Alt BG — ring planet | `Legacy Collection/Assets/Warped/Environments/space_background_pack/Old Version/layers/parallax-space-ring-planet.png` |
| Alt BG — far planets | `Legacy Collection/Assets/Warped/Environments/space_background_pack/Old Version/layers/parallax-space-far-planets.png` |

### Asteroids & Props

| Asset | File |
|-------|------|
| Asteroid 01 | `Legacy Collection/Assets/Warped/Environments/top-down-space-environment/PNG/layers/cut-out-sprites/asteroid-01.png` |
| Asteroid 02 | `Legacy Collection/Assets/Warped/Environments/top-down-space-environment/PNG/layers/cut-out-sprites/asteroid-02.png` |
| Asteroid 03 | `Legacy Collection/Assets/Warped/Environments/top-down-space-environment/PNG/layers/cut-out-sprites/asteroid-03.png` |
| Asteroid 04 | `Legacy Collection/Assets/Warped/Environments/top-down-space-environment/PNG/layers/cut-out-sprites/asteroid-04.png` |
| Asteroid 05 | `Legacy Collection/Assets/Warped/Environments/top-down-space-environment/PNG/layers/cut-out-sprites/asteroid-05.png` |
| Eclipse / dark ring 1 | `Legacy Collection/Assets/Warped/Environments/top-down-space-environment/PNG/layers/cut-out-sprites/eclipse-1.png` |
| Eclipse / dark ring 2 | `Legacy Collection/Assets/Warped/Environments/top-down-space-environment/PNG/layers/cut-out-sprites/eclipse-2.png` |
| Planet prop | `Legacy Collection/Assets/Warped/Environments/top-down-space-environment/PNG/layers/cut-out-sprites/planet.png` |
| Asteroid alt set (5 variants) | `Legacy Collection/Assets/Warped/Misc/asteroid-fighter Pack/PNG/asteroids/asteroid-1.png` → `asteroid-5.png` |

### Projectiles

| Asset | File |
|-------|------|
| Player bullet — Bolt spritesheet (4 frames) | `Legacy Collection/Assets/Explosions and Magic/Warped shooting fx/Bolt/spritesheet.png` |
| Player bullet — Bolt frames | `Legacy Collection/Assets/Explosions and Magic/Warped shooting fx/Bolt/sprites/bolt1.png` → `bolt4.png` |
| Power-up shot — Charged spritesheet (6 frames) | `Legacy Collection/Assets/Explosions and Magic/Warped shooting fx/charged/spritesheet.png` |
| Enemy bullet — Pulse spritesheet (4 frames) | `Legacy Collection/Assets/Explosions and Magic/Warped shooting fx/Pulse/spritesheet.png` |
| Boss rays — Waveform spritesheet (4 frames) | `Legacy Collection/Assets/Explosions and Magic/Warped shooting fx/waveform/spritesheet.png` |
| Spark (secondary FX) | `Legacy Collection/Assets/Explosions and Magic/Warped shooting fx/spark/spritesheet.png` |

### Explosions & Hit Effects

| Asset | File |
|-------|------|
| Enemy death — standard (8 frames) | `Legacy Collection/Assets/Explosions and Magic/EnemyDeath/spritesheet.png` |
| Enemy death frames | `Legacy Collection/Assets/Explosions and Magic/EnemyDeath/Sprites/enemy-death1.png` → `enemy-death8.png` |
| Bullet hit flash (3 frames) | `Legacy Collection/Assets/Explosions and Magic/Hit/Sprites/hit1.png` → `hit3.png` |
| Hit spritesheet | `Legacy Collection/Assets/Explosions and Magic/Hit/hit.png` |
| Ground explosion (9 frames) | `Legacy Collection/Assets/Explosions and Magic/Ground Explosion/sprites/explosion-animation1.png` → `explosion-animation9.png` |
| Ground explosion spritesheet | `Legacy Collection/Assets/Explosions and Magic/Ground Explosion/spritesheet/explosion-animation.png` |
| Large explosion A | `Legacy Collection/Assets/Explosions and Magic/Explosions pack/explosion-1-a/` |
| Large explosion B | `Legacy Collection/Assets/Explosions and Magic/Explosions pack/explosion-1-b/` |
| Large explosion C | `Legacy Collection/Assets/Explosions and Magic/Explosions pack/explosion-1-c/` |
| Large explosion D (boss death) | `Legacy Collection/Assets/Explosions and Magic/Explosions pack/explosion-1-d/` |
| Hit effect variants 1–6 | `Legacy Collection/Assets/Explosions and Magic/Warped shooting fx/hits/hits-1/spritesheet.png` → `Hits-6/spritesheet.png` |

---

## Milestone 1 — Core Flight & Combat
**Goal:** A flying, shooting, dying, restarting game loop.

### Deliverables
- [ ] Phaser 3 project scaffolded (`index.html`, `src/`, `assets/`)
- [ ] `index.html` includes viewport meta tag (no pinch-zoom, portrait lock)
- [ ] Phaser ScaleManager configured: `FIT` mode, 480×640, portrait
- [ ] Scrolling parallax space background (2 layers)
- [ ] Player ship (Ship 02) moves with arrow keys / WASD, stays in bounds
- [ ] **Touch:** drag anywhere → ship follows finger with upward offset
- [ ] **Touch:** auto-fire activates while finger is on screen
- [ ] Thrust flame animation plays while ship is alive
- [ ] Player fires Bolt projectiles upward (hold Space or touch active)
- [ ] Enemy Type 1 spawns in rows, flies straight down
- [ ] Bullet ↔ enemy collision: enemy death animation plays, score increases
- [ ] Enemy ↔ player collision: lose a life, invincibility flash
- [ ] 3-lives system; reaching 0 → Game Over screen
- [ ] Game Over screen shows score with Restart button (48px min touch target)
- [ ] HUD: score (top-left), lives (bottom-left)

**Assets used:** Ship 02, Bolt, Enemy 01, enemy-explosion, EnemyDeath, Hit, parallax BG layers, stage-back

---

## Milestone 2 — Waves, Enemies & Power-ups
**Goal:** A complete wave-loop with variety, challenge, and rewards.

### Deliverables
- [ ] Wave system: waves 1–3 before boss triggers
- [ ] Enemy Type 2 (sine-wave movement, aimed shots using Pulse)
- [ ] Enemy Type 3 (zigzag, spread shot, higher HP)
- [ ] Enemy formations: rows, V-shape, diagonal sweep
- [ ] Enemies fire back at player using Pulse spritesheet
- [ ] Asteroids scroll down as obstacles (5 variants, random rotation)
- [ ] Power-ups drop from enemies (Double Shot, Speed Boost, Shield)
  - Double Shot uses Charged spritesheet
  - Shield shows a visual ring tint around ship
- [ ] Wave Clear banner between waves
- [ ] HUD expanded: wave number (bottom-center), active power-up icon + timer bar
- [ ] Score multiplier (consecutive hits without being hit)
- [ ] Difficulty setting applied to enemy speed and fire rate

**Assets used:** Enemy 02, Enemy 03, Pulse, Charged, asteroid-01–05, planet prop, hits-1–6, explosion-1-a/b/c

---

## Milestone 3 — Boss, Difficulty & Full Polish
**Goal:** Complete, shippable game with title screen, boss, difficulty, and high score.

### Deliverables
- [ ] Title screen: game name, difficulty selector (Easy / Medium / Hard), Start, high score — all buttons 48px min height
- [ ] Virtual pause button rendered in-game (top-right corner, 48×48px tap target)
- [ ] Boss fight triggers after wave 3 (and every 3 waves thereafter)
  - "WARNING" flashing banner before boss enters
  - Boss idle + thrust animation
  - Phase 1: fires Bolt straight down
  - Phase 2: fires Rays spread attack
  - Phase 3: activates Cannon Left + Cannon Right + increased bolt rate
  - Boss HP bar displayed at top of screen
  - Boss death: chained explosions (explosion-1-d), screen flash, 2000 pts
- [ ] High score saved/loaded from `localStorage`
- [ ] Pause screen (P / Escape): Resume / Quit to Title
- [ ] Game Over screen: final score, high score, Restart / Title
- [ ] Hit flash tint on enemies when damaged (not just on death)
- [ ] Waveform spritesheet used for boss ray projectiles
- [ ] Spark FX on bullet impacts against boss
- [ ] Eclipse / dark ring props scroll in background as atmosphere

**Assets used:** Boss (all spritesheets), Waveform, Spark, explosion-1-c/d, eclipse-1/2, all previous assets

---

## Asset Coverage Summary

| Game Element | Status |
|---|---|
| Player ship + thrust | Covered |
| 3 enemy types + death | Covered |
| Boss + 3 attack modes | Covered |
| Parallax space backgrounds | Covered |
| Asteroids (5 types) | Covered |
| Player bullet | Covered |
| Enemy bullet | Covered |
| Power-up bullet (double shot) | Covered |
| Boss projectiles (bolt, rays, cannon) | Covered |
| Explosions (small, medium, large, boss) | Covered |
| Hit flash effects | Covered |
| Background props (planets, eclipses) | Covered |
| Power-up pickup icons | **Gap — use gem sprites as placeholders** |
| UI / HUD elements | **Gap — draw with Phaser graphics primitives** |
| Sound effects / music | **Gap — not in collection; add freely licensed SFX separately** |
