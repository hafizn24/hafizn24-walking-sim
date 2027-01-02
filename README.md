# Kampung Melur

A quiet low-poly walking simulator. Wander a Malaysian kampung by the river, a mansion estate, or the USJ 20 neighbourhood. No goals, no timer.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000. Build with `npm run build`.

## Controls

| Action | Keyboard and mouse | Phone (landscape) |
|---|---|---|
| Walk | WASD or arrows | Left stick |
| Look | Drag | Drag |
| Zoom | Wheel | Pinch |
| Run | Hold Shift | Run button |
| Jump | Space | Jump button |
| Play a mini game | E | Play button |
| Hide overlay | H | Hide button |
| Pause | Esc | Pause button |

## Layout

- `src/main.js`: game loop, movement, camera and UI wiring
- `src/world/`: asset kit, the three worlds and the sky
- `src/game/`: input, minimap and mini games
- `src/player.js`: the explorer and its animation
- `src/audio.js`: synthesized soundscape
