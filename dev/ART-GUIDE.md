# Art guide: how a colouring picture is made

The game is a colour-by-number book for a girl of almost ten who draws very well and wants a challenge.
Every picture is a black-and-white line drawing cut into numbered fields; each number is one colour from
that picture's paint box. Finished, a picture should look like a page from a good "zentangle" colouring
book: a clear subject whose parts are filled with patterns, on a patterned ground.

## The contract

One picture is one file `art/<id>.mjs` that exports

```js
export const meta = { id: 'poes-zit', nl: 'Zittende poes', hu: 'Ülő cica', level: 0 };
export function draw() { const p = new Pic(); /* ... */ return p; }
```

- The sheet is 1000 x 1000 units, x to the right, y down.
- Shapes are painted in the order you add them: a later shape covers an earlier one. You never cut
  shapes yourself; you just paint over. Baking works out what is still visible.
- `p.field(path, colour, { clip })` is a field to colour. `clip` is the number of an earlier shape:
  the new shape is cut off at that shape's edge. That is how a pattern stays inside a silhouette.
- `p.fixed(path, '#hex')` is already coloured (pupils, a shine in an eye). `p.ink(path)` is a drawn
  line that is not a field (whiskers, mouth, veins). Use both sparingly.
- Colours come from `p.col('#hex')` / `p.cols(...)`. The order in which you name them is the order of
  the numbers in the game, so name related colours together.
- The first shape must be `rect(0, 0, 1000, 1000)` so no bit of the sheet stays without a field.
- Keep silhouettes at least 15 units away from the sheet edge.

`art/lib.mjs` is the drawing kit: read it, every function has a comment. `art/proef.mjs` is a small
working example that uses most of it (not a model for quality, only for how things are written).
If the kit lacks a shape or pattern you want, write it in your own picture file. Do not change
`art/lib.mjs`, `dev/bake.mjs`, `js/render.js` or another picture; if you find a fault in them, work
around it and say so in your report.

## Bake and look

```
node dev/bake.mjs <id>
sh dev/shot.sh "dev/preview.html?id=<id>&mode=both" dev/shots/<id>.png 2000 1000
sh dev/shot.sh "dev/preview.html?id=<id>&mode=lines" dev/shots/<id>-lines.png 1000 1000
sh dev/shot.sh "dev/preview.html?id=<id>&mode=numbers&zoom=3&cx=500&cy=400" dev/shots/<id>-z1.png 1000 1000
```

`both` shows the finished picture on the left and the numbered sheet on the right. Then open the png
with your file-reading tool and really look at it. Zoom in (`zoom`, `cx`, `cy`) on the face and on the
busiest places. Expect to go round this loop many times: write, bake, look, fix.

Read the bake report every time. It lists fields per colour and warns about colours with almost no
fields, fields that are too big, and pictures that are too fiddly.

## What a good picture has

1. **A subject you recognise at once in `lines` mode**, without colour and without numbers. Cats must
   look like cats and be charming: big head, clear ears, expressive eyes, a nose, a mouth, whiskers.
   Get the silhouette right before adding any pattern; look at it in `lines` mode first.
2. **Every part its own pattern.** Body, head, tail, wings, petals, ground: each gets a different
   fill (scales, stripes, flowers, rings, tiles, leaves ...) so the picture is rich. Vary the size of
   the motifs: some bold, some fine.
3. **A face that stays readable.** Keep patterns away from eyes, nose and mouth (`avoid` in `scatter`),
   and paint the face features last.
4. **A paint box that makes a beautiful finished picture.** Choose a real colour scheme: for example
   a warm subject on a cool ground. Each colour clearly different from the others. No colour lighter
   than about #f4f0e8 (it would look unpainted) and none so dark that the black lines disappear in it
   (stay lighter than about #3a3a3a). Light and dark versions of the same hue next to each other look
   good.
5. **Fields of a sensible size.** Most fields should have room for a circle of radius 5 or more.
   Nothing smaller than radius 2.2 becomes a field at all: such a sliver takes its colour together
   with the field it touches most. No single field larger than 12% of the sheet. Every colour is
   used by at least 4 fields.
6. **The right amount of work for its level.**

   | level | fields | colours |
   |---|---|---|
   | 0 | 220 to 320 | 14 to 16 |
   | 1 | 360 to 480 | 18 to 22 |
   | 2 | 520 to 700 | 24 to 30 |

7. **A tidy file.** The baked file `pics/<id>.js` should stay under about 300 KB. Patterns that tile a
   whole part make many hidden shapes (they are dropped, that is fine), but do not lay several full
   tilings over each other.

## Things that go wrong

- A pattern that covers its part completely hides the part's own colour: that is fine, but then that
  colour may end up unused. The report tells you.
- A shape clipped to a part that a later shape covers (a body pattern under the head) simply vanishes
  where it is covered. Paint parts back to front: ground, things behind, body and its pattern, head
  and its pattern, face.
- If you add shapes clipped to part A, then paint part B over it, then clip more shapes to A, the
  late ones show through B. Finish a part's pattern before painting the next part over it.
- Thin slivers (a band cut off by an edge, a petal mostly hidden) become tiny fields, or lose their
  own number and follow a neighbour. Check the zoomed views for confetti and move or resize motifs
  to get rid of it.
- Things the kit does not do, so write them in your own file when you need them: a round end on a
  `ribbon`, oval `rings` (use `wedge(...).at(cx, cy, 0, rx, ry)`), stripes that follow a curved band,
  shifting where a tiling starts, mirrored patterns (paint each shape and its `flipX` copy).
- Symmetric subjects: build one side and mirror it with `.flipX()` (around x = 500).
- Angles are radians, clockwise on screen, 0 pointing right.

## Working rules on this machine

- Work only inside `/home/smhg/Projects/Games/PoesjeTekening`. Write only your own `art/<id>.mjs`
  files; baking writes `pics/<id>.js`, screenshots go in `dev/shots/` with your picture's id in the name.
- One plain command per shell call (no `&&`, pipes or loops). Never delete files, never install
  anything, never use git.
