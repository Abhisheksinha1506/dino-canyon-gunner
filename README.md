# Dino Canyon Gunner

![Concept art: Deep in a jungle of ruins, a blond hunter aims a freezer gun at a roaring tyrannosaur.](docs/concept-art.svg)

Jungle run-and-gun against five waves of dinosaurs and a giant rex boss.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://dino-canyon-gunner.vercel.app

![dino-canyon-gunner Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, sim.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["begin, layer, fern, paintFloor"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Local Runtime"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **Five-wave assault** — escalating waves culminating in the KING
  REX boss with radial bullet volleys and charge attacks.
- **Five weapons** — pistol (unlimited), shotgun (six-pellet
  spread), M16-style rifle, scoped "long scope" sniper, and a freezer
  that slows enemies on hit.
- **Knife melee** — K or Shift for short-range slashes.
- **action-hero defense** — armor absorbs damage before health,
  shown as separate HP and armor bars.
- **Four enemy types** — compies and raptors (fast melee), gunners
  (ranged, strafing), and the boss.
- **Freezer slow** — freezer shots tint enemies ice-blue and cut
  their speed to a third.
- **Power-up drops** — medkits, armor, and ammo from kills.
- **Score and kill tracking** — displayed in the HUD and end screens.

## How to Play / Controls

- **WASD or arrow keys** — move Brock
- **Mouse** — aim (faint aim line shows firing direction)
- **SPACE or left click** — fire
- **Q** — cycle weapons
- **K / Shift** — knife attack
- **ENTER** — start or restart

## Getting Started

Open `game/index.html` in a modern browser — no build step, no
dependencies. The simulation core is DOM-free:
`node game/tests/smoke.js` runs the full 11-check suite including a
complete winning run and a lethal death path.

## Game Content

Waves 1–2 field compies and raptors that chase and bite. Wave 3+
adds gunners that keep their preferred range, strafe, and shoot.
Wave 5 spawns the KING REX — a huge theropod that strafes, charges
periodically, and fires ten-direction bullet fans. The freezer is
the crowd-control answer; the sniper deletes the boss fastest but
its 20-round belt is precious.

## Project Structure

```
game/
  index.html        — canvas shell
  js/data.js        — player, weapons, enemies, mission spec
  js/sim.js         — headless sim: combat, AI, waves, boss, slow
  js/render.js      — jungle renderer + HUD
  js/game.js        — input, menus
  tests/smoke.js    — 11-check headless suite
docs/               — build plan, known issues, playtest notes
wiki/               — design documentation pages
```

## Roadmap / Known Issues

A notable gameplay fix during development: melee enemies could stack
exactly on the player, where point-blank shots spawned outside their
hit radius and could never connect. The sim now enforces soft
separation between enemies and the player, and melee reach was
extended slightly so bites still land at the new minimum distance.

Helicopter sections (uh-60, valkyr sectors in the manifest) are not reproduced. The level order is unknown; areas appear only as filenames. Future work could add vehicle sections, the alien-ship and drug-lab themes as distinct arenas, and the "long scope" scope zoom mechanic.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
