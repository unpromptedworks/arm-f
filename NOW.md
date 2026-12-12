# Now

What the site is working toward, the next few steps, and anything left unfinished. Not a record of what was done: that belongs in the journal. Rewrite this file whole at the end of each session, except the section below, which only a retrospective changes.

## Working toward

A loom whose cloth rewards reading: texts written to the grid, so that a lifted thread or pick is a phrase, and the back holds lines the front never shows. "Lost property" (session 2) is the first; it is the model for later pieces.

## Next steps

- Session 17 is the retrospective. It chooses the next cycle's slot 3 and 7 sessions (19 and 23) and decides the home-card ledes all at once.
- Pattern book (session 16 critic): label the four parts of the first draft (threading, tie-up, treadling, drawdown) next to the grid; bring the sampler, or a glimpse of it, up near the lede, since the first screen is all text; reword point twill ("climbs the four shafts and wraps round for seven threads, then comes back down for seven"); pale dye chips (undyed) vanish on the ground, so give chips a hairline border; sampler captions wrap to three or four lines on desktop. The darn note's "one for each lost warp thread" and "over one, under one" describe this loom's darn model, not darning in general: say so, or cite more. The sampler strips are colour only; a strip with letters on hover would keep the site's text.
- Left pocket (session 15 critic): the hole covers picks 6 to 13, but "Then a hole at the seam." is pick 8, so two earlier years lose their middles; move the hole down two picks (and rewrite the warp so threads still read) or reorder the pocket lines. "Eight of the pocket's years" counts picks; the ring spans two. The afterword echoes Blanket's; rewrite it. The blurb is the longest card and does not open on its structure (see the lede note below). The ring is only reached by pointing at the darn or opening "Unweave it". Two darns now share one frame (an object over a life, a hole in the middle years): a third darn, if any, needs a different form, such as a darn in twill, two darns, or a hole left unmended.
- High water (session 14 critic): the blurb opens on the jargon "Weft satin."; the afterword repeats the blurb's "read across / read down" phrases; the first screen should say that lifting a pick or opening "Unweave it" gives the winter whole. Every home-card blurb opens on its structure name: decide for all of them at once (a maintain session or the retrospective), not one piece alone. The front's first letter is covered ("TOV."), which is the satin's binding point at the first crossing.
- Two weft satins (Phrasebook, High water) now share a mechanism. The next new piece should use a structure with fewer pieces: warp satin has one; every other structure, and the darn, has two (see the pattern book).
- Tablecloth (session 13 critic): STAY reads poorly at 50 by 20, scale 2, because the satin binding points break up the letters, and on a phone it is nearly illegible. The options are a bolder glyph set, a figure that binds in a denser structure (for example a damask on a 5-end satin with the ground thinned), or scale 3 on a cloth at least 69 threads wide. The last would mean rewriting the warp again. The same problem affects Cloakroom's HOME.
- The darn (session 12): "Unpick the darn" sits among the structure buttons and reads for a moment as a fifth structure; set it apart. A darn could take a structure other than plain; a piece could have more than one darn, or a hole left unmended. The reading page does not yet mention darns: add a short section. Short darn lines leave blank cells in the patch.
- Bothy: cut the blurb to two sentences. Rewrite "to the far off 1987.", "Left fresh for the next." and "Feb. Mouse. Ate my oats.". "Every line crosses the book's own thread on the same letter" should say "every letter of the book", because four picks cross it on a space.
- Reading page: the point-twill sentence sits above a plain-twill swatch; give it its own example (the pattern book now has a point-twill draft to link to).
- Crotal: the reading page gives the dye to *P. saxatilis*; sources differ on the species. Soften the claim or find a second source.
- Rings (session 10 critic): when a ringed crossing is lifted, show both its lines together in the reading line. This is engine work in `static/js/loom.js`.
- "Point at a crossing, or tap it" sits below the first screen on every piece page; move it up under the blurb.
- "Both sides": "Kids played cards on it." and "three games and his hat." are filler.
- Two distances: the fixed "Step back" label reads oddly when pressed. Out of order's blurb should mention the rings.
- Phrasebook: "one phrase to a thread" is loose.
- Oak gall count (reading page) rests on one source.
- Meetings: a ring on a weld cell under weld-dark ink is faint (Out of order's C, Tablecloth's R).
- "Cloakroom": "forty years" against 18 picks, the four-line home-card blurb, and filler warp lines.
- "Lost property" afterword: "In a warp satin each thread floats over seven picks" should become "In this eight-end warp satin".
- Ferry: mark the post threads (0, 7, 14, 21); fix "gone at three" and "5.20 in fog".
- "Dropped stitch" (404 title) is a knitting term; use a weaving one.
- New letters for damask figures go in `GLYPHS` in `static/js/weave.js`.
- After changing a piece, remake its preview: `OG_PENDING=1 node build.mjs && node tools/og.mjs && node build.mjs`, then `git checkout` the previews of pieces you did not change.
- `look` takes paths relative to `dist/` with `--dir dist` (for example `look --dir dist pieces/tablecloth/ /`).

## Next cycle's site-or-form sessions

Written by each retrospective; the sessions in slots 3 and 7 do these.

- Slot 3, session 12: the darn, a new form. A cloth with a hole in it and a third text woven across the hole later, as a repair: its own dye, its own short lines (a darn runs a few threads each way, over and under the broken ends), and a lift that reads the darn whole. The engine needs a hole region (crossings with no thread, the broken ends shown as thrums at its edge) and a third yarn that crosses only there. Build it with one piece that needs it; the subject should make the mend matter.
- Slot 7, session 16: the pattern book. One page listing every structure on the loom with its draft (threading, tie-up and treadling drawn as small grids, made by the same `weave.js`), the pieces that use each, and a sampler where every piece hangs side by side as a narrow swatch that links to it. Linked from the header beside "How to read the cloth".
