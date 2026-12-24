# Christmas

Six built-in scenes under **Christmas**, at the end of Composition. Five are after carols and one is original. The tunes are long in the public domain; the arrangements are our own, written out by note, copied from no edition, with no words.

| Scene | Source | View | Once through | Strikes a second |
| --- | --- | --- | --- | --- |
| Silent Night | Franz Gruber, 1818 | Pieces, Snowfall | 2 min 7 s, five rounds to the arc (10 min 35 s) | 0.7 to 3.4 |
| Shchedryk | Mykola Leontovych, first sung 1916, on an old Ukrainian chant | Pendulums | 3 min 12 s | 2.7 |
| Veni Emmanuel | plainsong, France, 15th century (O Come, O Come, Emmanuel) | Orbits | 8 min | 2.1 |
| Greensleeves | English, registered 1580 (What Child Is This) | Pieces, Seeds | 1 min 22 s | 2.8 |
| In the Bleak Midwinter | Gustav Holst, 1906 | Plate | 4 min | 1.5 |
| Star over Bethlehem | original | Orrery | 4 min 48 s | 1.3 |

## How a scene holds a tune

A tune repeats notes and does not climb in order, so a wave of voices cannot play one. There are two ways:

- **As a ground** (Silent Night, Greensleeves). The tune, its bass and its harmony are the piece's written notes, and variation voices sing over them.
- **As a music box** (Veni Emmanuel, In the Bleak Midwinter; `musicBox` in `score.ts`). Each note of the tune is a voice with a ring of its own. The rings turn together, once through the tune a turn, and a mark on a ring is a place where the tune has that note. A voice holds eight marks, so a note heard more often gets a second ring. The voices carry `written`, so the chords move under the tune without changing it.

Because a music box is made of voices at a whole number of turns, two of them at different speeds are a canon that closes exactly.

## The scenes

**Silent Night.** B flat, 34 beats a minute, three beats to a bar, 24 bars on the carol's own harmony. Five rounds make one arc (Rounds, Grow and return): the tune alone; low strings from a third of the way in, then celesta across every four bars, once in eight notes and once in five, over the tune's twelve beats; then harp, glass and vibraphone one by one, twice as fast in the third round; and all leave in reverse. The user asked for simple to complex and back, for the birth of the Savior. On Snowfall each note is a flake, the star grows as the parts gather, and the five rounds lie one under another so the changes can be seen. *Listen for* the falling notes meeting the tune on each fourth bar line.

**Shchedryk.** G minor. The four-note figure (B flat, A, B flat, G in its first set) is two against three. Each set has three pendulums at one speed: the top note rings each time its pendulum crosses the middle, twice a swing, and the lower two ring once each at the end of theirs. Five sets turn 64, 28, 15, 12 and 9 times a cycle, so the figure plays against itself at five speeds. The quickest, a glass bell, plays one figure every three seconds. Four chords of 48 s (Gm, F6/9, E♭maj7, Cm9). *Listen for* the figure staying the same as each chord changes its meaning.

**Veni Emmanuel.** D minor, 72 even beats, sung as plainsong with no bars. The low choir (Low Strings) sings the tune 8 times a cycle and the high one (Vibraphone) 7. They start as one, stand half a tune apart at four minutes, and meet again at eight. Six glass bells turn 17 down to 12 times above. Eight chords of 60 s, a verse of the low choir each, voiced open so either choir can be anywhere in the tune. For voices under it, set Pad instrument to Soft choir (Music). *Listen for* the echo growing into an answer.

**Greensleeves.** E minor, six eighth notes to a bar, 16 bars. A harp climbs four notes to a bar under the verse and five under the refrain, against the tune's six, and two voices add long notes after the first round. Each note plants a seed on a golden spiral. *Listen for* the harp meeting the tune at each bar line.

**In the Bleak Midwinter.** F major. The tune takes 48 s, a fifth of the cycle. It plays alone at the start, rests for two turns, and returns once with a harp a sixth below it, then rests again. Nine bells turn 32, 31, 29, 28, 26, 25, 23, 22 and 20 times throughout. Five chords of 48 s. On Plate each note draws its own pattern of still lines, and the grains gather on them like frost. *Listen for* the second voice joining the tune.

**Star over Bethlehem.** E major. The star, a singing bowl on the outermost orbit, goes round once and strikes at six stations. The bass moves with it and changes the chord there, so the harmony moves because the star has arrived. Twelve voices turn 31 down to 20 times and four celestas 16 down to 13. A ray joins each to the star and lights as it plays; at the meeting the rays close into one beam. No line is left behind (Rays only) and Line-up marks are off, so the outer circle shows only the star's six stations. Closer look brings the view slowly nearer and back. *Listen for* the swell at each station and the long run up after the meeting.

## Calm bar

The four scenes made of voices score 100. Silent Night and Greensleeves miss one check, as every piece does: they change chord with the carol, about every five to ten seconds (see [musicality.md](../musicality.md#pieces)).
