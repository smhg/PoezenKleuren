# Poezen Kleuren: design record

A colour-by-number book for a tablet. You pick a black-and-white drawing cut into numbered fields, zoom in
with two fingers, choose a colour from the paint box and tap the fields with that number.
This file is the record: read it before changing anything.

## Who it is for

A child of about ten who draws very well and wants a challenge. So the drawings are dense
("zentangle" style: a clear subject whose parts are filled with patterns) and the hardest ones have
hundreds of fields and up to thirty colours. Harder means more colours and more fields.

## How it plays

- **Gallery**: one shelf per level (three levels). A card shows the empty sheet, or the sheet as far as it
  has been coloured, the number of colours and fields, and a tick when finished.
- **Colouring**: the sheet on the left, the paint box on the right (below the sheet when the tablet is
  held upright). Pinch to zoom, drag to move, tap a field to colour it.
- The fields of the chosen colour are tinted grey-blue so they can be found.
- A tap that just misses still colours a waiting field of the chosen colour close by.
- **A colour that is used up leaves the paint box** and the next colour is chosen.
- Buttons: back, whole sheet, find (jumps to the nearest waiting field of the chosen colour and rings it),
  start again (asks first).
- Finished: confetti and a note; the picture stays to look at.
- Progress is kept per picture on the tablet (localStorage), with a small picture for the gallery.
- No music and no sound effects (decided 2026-12-24, "for now").
- Dutch and Hungarian, chosen in the gallery.

## Decisions

- Plain HTML, CSS and JavaScript modules. No build step, no dependencies, nothing installed.
- Installable PWA, works offline (the service worker stores every file), hosted on GitHub Pages.
- Layout B (paint box at the side), chosen from the three mockups in `layouts/`.
- Pictures are vector data, not images: sharp at every zoom and small to download.
- The pictures are drawn as code with a small kit (`art/lib.mjs`) and baked into data files. The art is
  independent of the game: a picture is only a list of shapes, each with a colour number.

## The picture format

A baked picture `pics/<id>.js` is `{ id, nl, hu, level, fields, lw, pal, S, L }`:

- `pal`: the paint box, `#rrggbb` in number order.
- `S`: the shapes on a 1000 x 1000 sheet, **painted in order, later over earlier**. Each is one of
  - a field `{ d, b, c }`: SVG path, bounding box, colour number
  - already coloured `{ d, b, f: '#hex' }` (pupils; also fields too small to tap)
  - a drawn line `{ d, b, k: 2 }`, a shape that only cuts others `{ d, b, k: 4 }`
  - an outline drawn again `{ o: n }` (the silhouette line of part `n`, after its pattern)
  - `p: n` on any of them: cut off at the edge of shape `n` (how a pattern stays inside a silhouette).
- `L`: the numbers, `[shape, x, y, size]`, sorted by size.

Shapes overlap freely; nothing is cut at the desk. Tapping looks for the topmost shape under the finger.
A field that is split in two by a shape lying across it gets a number in each piece and both colour together.

## How a picture is made

1. Write `art/<id>.mjs` with the kit. `dev/ART-GUIDE.md` is the contract and the quality bar.
2. `node dev/bake.mjs <id>` works out what is visible, where the numbers go, drops hidden shapes, and
   prints a report (fields per colour, warnings). It writes `pics/<id>.js`.
3. Look: `sh dev/shot.sh "dev/preview.html?id=<id>&mode=both" dev/shots/<id>.png 2000 1000`
   (modes `color`, `numbers`, `lines`, `half`; `&zoom=3&cx=500&cy=400` to look closer).
4. Add the id to `ORDER` in `dev/index.mjs`, then `node dev/index.mjs` (gallery list) and
   `node dev/thumbs.mjs` (gallery pictures in `img/thumb/`).

`art/proef.mjs` is a test sheet that tries most of the kit. It is not in the gallery; the tests open it.

## Why it stays smooth

- The whole sheet is painted once onto one fixed-size canvas (2048 px, 1536 on tablets with little memory).
  Dragging and pinching only move and scale that canvas with a CSS transform: **nothing is repainted
  while fingers move**.
- When the fingers rest (110 ms), a second canvas the size of the screen is painted sharp at the current
  zoom and laid on top. It is hidden again the moment a finger moves.
- Colouring a field repaints only the box around that field, on both canvases. The box is cut on whole
  pixels: cutting along the field's own outline left faint seams.
- Choosing a colour repaints the sharp layer at once and the sheet underneath 40 ms later.
- Measured in headless Chrome without a graphics card, for the 685-field test sheet: whole sheet 52 ms,
  sharp layer 9 to 18 ms, one field 1.5 ms (`dev/tests/bench.json`).

## Code map

| File | What it does |
|---|---|
| `js/render.js` | Paints a picture onto a canvas, finds the shape under a point. Shared with the desk tools |
| `js/engine.js` | One colouring session: the two canvases, pinch and drag, taps, find, saving state |
| `js/main.js` | Start-up, gallery, paint box, progress, the notes, saving |
| `js/store.js`, `js/i18n.js` | localStorage (keys start with `poezenkleuren.`), the two languages |
| `pics/` | The baked pictures and `index.js`, the gallery list |
| `art/` | The pictures as code, and the drawing kit |
| `sw.js`, `sw-files.js` | Offline: every file is stored on the first visit |
| `dev/` | Desk tools: bake, preview, thumbnails, index, file list, local server, tests |
| `layouts/` | The three layout mockups the choice was made from |

## Checking and publishing

- `node dev/cdp.mjs dev/tests/<name>.json` plays the real game in headless Chrome and saves screenshots in
  `dev/shots/`: `first` (gallery, open, zoom, drag, find), `play` (tap, finish, start again, upright),
  `bench` (painting times), `offline` and `live`. Add `?debug` to the address for the `PK` object.
  The tests use the test sheet: `node dev/bake.mjs proef` first.
- `offline`: start `node dev/serve.mjs`, run the test, stop the server with `http://localhost:8378/__quit`.
- **Before every publish run `node dev/filelist.mjs`.** It rewrites `sw-files.js` (file list and version);
  without it installed tablets keep the old game.
- Icons: `sh dev/shot.sh "dev/icon.html" icons/icon-512.png 512 512` (also 192, and `?maskable=1`).
- Hosting: GitHub Pages from the `main` branch.

## Ideas kept for later

More pictures; sound; a left-handed layout (paint box on the left); colouring several fields in one stroke.
