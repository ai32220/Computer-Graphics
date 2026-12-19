# The Garden Dining Room

An interactive 3D interior built with Three.js: a dining room with a table and six chairs, a reading
corner, a chess corner and a small study, lit by sunlight from the garden or by lamps in the evening.

![The room by day](docs/room-day.jpg)

| Evening | Table |
| --- | --- |
| ![The room in the evening](docs/room-evening.jpg) | ![The dining table](docs/table-day.jpg) |

## Run it

Requires [Node.js](https://nodejs.org) 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the address shown in the terminal, usually http://localhost:5173.
`npm run build` writes a production version to `dist/`, and `npm run preview` serves it.

## Controls

| Action | Mouse | Touch |
| --- | --- | --- |
| Look around | Left drag | One finger |
| Zoom | Scroll | Pinch |
| Move sideways | Right drag | Two fingers |

The buttons at the bottom switch between five camera views and between day and evening light.

## Assignment requirements

| Requirement | Where |
| --- | --- |
| Ready-made 3D models | 36 glTF models from Poly Haven in `public/models/` |
| At least one table | Dining table in `src/furniture.js` (plus a desk, coffee table and side table) |
| At least four chairs | Six around the dining table, in `src/chairs.js` |
| Chairs scaled, positioned and rotated | The `CHAIRS` list in `src/chairs.js`, explained below |
| List of model sources | [SOURCES.md](SOURCES.md) |

## Chair transformations

Every chair starts as the same model at the origin, facing +Z. Each has its own entry in
`src/chairs.js`, for example the chair that is pulled out from the table:

```js
{
  name: 'front-right',
  position: [0.52, 0, 0.98],     // metres from the centre of the table
  rotation: [0, 207 * DEG, 0],   // turned around, and 27 degrees further
  scale: [1.04, 1.0, 1.0],       // slightly wider than the original
}
```

These values are then applied with the Three.js transformations:

```js
chair.scale.set(...config.scale)
chair.rotation.set(...config.rotation)
chair.position.set(...config.position)
chair.position.add(TABLE.position)
```

The last line makes the position relative to the table, so moving the table moves its chairs too.

## How it is built

| File | Content |
| --- | --- |
| `src/main.js` | Renderer, camera, OrbitControls, post-processing, buttons |
| `src/chairs.js` | The six dining chairs and their transformations |
| `src/furniture.js` | Table, other furniture and decorations |
| `src/room.js` | Walls, floor, windows, door, curtains, rugs, garden view |
| `src/lighting.js` | Sun, skylight, lamps, and the day and evening settings |
| `src/models.js` | Loads glTF models and places copies of them |

- **Light:** a shadow-casting sun, one area light per window, shadow-casting pendants, and an HDR
  image for ambient light and reflections.
- **Image:** ACES tone mapping, ambient occlusion (GTAO) for contact shadows, and 4x anti-aliasing.
- **Camera:** stays inside the room, with limits on zoom distance and vertical angle.
- **Performance:** models are loaded once and shared between copies, shadows are redrawn only when
  the light changes, and the resolution drops automatically on slower graphics cards.
