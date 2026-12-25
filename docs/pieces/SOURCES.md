# Sources of the public-domain scores

Twelve of the sixteen scores in `resonance-desktop/src/pieces/` come from the [Mutopia Project](https://www.mutopiaproject.org/), which typesets music from public-domain editions and publishes the LilyPond source and MIDI file of each. The other four are [CC0 scores read against a print](#cc0-scores-read-against-a-print).

- **Downloaded:** 2026-12-23, with the user's approval. The scores were chosen for slow, serene piano music.
- **Licences kept:** Public Domain, and one CC BY 3.0, credited below. No CC BY-SA or non-commercial files were taken. (Mutopia's Gnossiennes, the Chopin nocturnes, most other preludes and Field's nocturne are CC BY-SA, so they were left out.)
- **Conversion:** each MIDI file was read by `smf.ts` (as **Open MIDI file** reads one) and saved as a Resonance note score (`piece.ts`, version 1). Only the converted scores are in the repository, not the MIDI files.
- **What was kept:** notes, velocities, tempo map, meter and pedal-held lengths, as the files give them. Repeats are as the file plays them.
- **Attribution:** each score's `after` field names the composer, the Mutopia Project, the typesetter and the licence, and the Pieces editor shows it when the score is chosen.

| Piece | Composer | Score | Licence | Typeset by (Mutopia maintainer) | Edition typeset from | Mutopia ID | Links |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Gymnopédie No. 1 | E. Satie (1866–1925) | `gymnopedie-1.json` | Public Domain | Evin Robertson | Dover Edition | Mutopia-2014/12/14-37 | [piece page](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=37) · [MIDI](https://www.mutopiaproject.org/ftp/SatieE/gymnopedie_1/gymnopedie_1.mid) |
| Gymnopédie No. 2 | E. Satie (1866–1925) | `gymnopedie-2.json` | Public Domain | Evin Robertson | Dover Edition | Mutopia-2012/12/23-38 | [piece page](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=38) · [MIDI](https://www.mutopiaproject.org/ftp/SatieE/gymnopedie_2/gymnopedie_2.mid) |
| Gymnopédie No. 3 | E. Satie (1866–1925) | `gymnopedie-3.json` | Public Domain | Evin Robertson | Dover Edition | Mutopia-2012/12/23-39 | [piece page](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=39) · [MIDI](https://www.mutopiaproject.org/ftp/SatieE/gymnopedie_3/gymnopedie_3.mid) |
| Das Wohltemperierte Clavier I, Praeludium I | J. S. Bach (1685–1750) | `bach-prelude-c.json` | Public Domain | Tobias Erbsland | Unknown | Mutopia-2011/09/12-5 | [piece page](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=5) · [MIDI](https://www.mutopiaproject.org/ftp/BachJS/BWV846/wtk1-prelude1/wtk1-prelude1.mid) |
| Prelude: Op. 28, No. 4 ('Suffocation') | F. F. Chopin (1810–1849) | `chopin-prelude-4.json` | Public Domain | Magnus Lewis-Smith | Peters, 1879 | Mutopia-2016/10/28-468 | [piece page](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=468) · [MIDI](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-4/Chop-28-4.mid) |
| Prelude: Op. 28, No. 6 | F. F. Chopin (1810–1849) | `chopin-prelude-6.json` | Public Domain | Magnus Lewis-Smith | Edition Peters | Mutopia-2015/01/17-469 | [piece page](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=469) · [MIDI](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-6/Chop-28-6.mid) |
| Prelude: Op. 28, No. 15 | F. F. Chopin (1810–1849) | `chopin-prelude-15.json` | Public Domain | Magnus Lewis-Smith | Edition Peters | Mutopia-2015/01/16-471 | [piece page](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=471) · [MIDI](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-15/Chop-28-15.mid) |
| Prelude: Op. 28, No. 20 | F. F. Chopin (1810–1849) | `chopin-prelude-20.json` | Public Domain | Magnus Lewis-Smith | Edition Peters | Mutopia-2011/06/19-472 | [piece page](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=472) · [MIDI](https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-20/Chop-28-20.mid) |
| Kinderscenen - Traümerei | R. Schumann (1810–1856) | `traumerei.json` | Public Domain | Ying-Chun Liu | Leichte Stucke, 1900 | Mutopia-2005/12/27-504 | [piece page](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=504) · [MIDI](https://www.mutopiaproject.org/ftp/SchumannR/O15/SchumannOp15No07/SchumannOp15No07.mid) |
| Consolation, S.172 No.3 | F. Liszt (1811–1886) | `consolation-3.json` | Creative Commons Attribution 3.0 | Ryan Prince | Breitkopf & Härtel, 1850 | Mutopia-2019/06/23-1647 | [piece page](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1647) · [MIDI](https://www.mutopiaproject.org/ftp/LisztF/S.172/liszt-consolation-no3/liszt-consolation-no3.mid) |
| Sonata No. 8 “Pathétique” (2nd Movement: Adagio cantabile) | L. V. Beethoven (1770–1827) | `pathetique-adagio.json` | Public Domain | Chris Sawer | Berners, 1908 (edited by A. Winterberger); Peters, 1910 | Mutopia-2011/10/25-295 | [piece page](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=295) · [MIDI](https://www.mutopiaproject.org/ftp/BeethovenLv/O13/pathetique-2/pathetique-2.mid) |
| The Seasons: January | P. I. Tchaikovsky (1840–1893) | `january.json` | Public Domain | Till Rettig | Rob. Forberg, Leipzig | Mutopia-2007/11/26-1171 | [piece page](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1171) · [MIDI](https://www.mutopiaproject.org/ftp/TchaikovskyPI/O37/Tschaikowsky-op37.1/Tschaikowsky-op37.1.mid) |

## Credit for the CC BY 3.0 score

*Consolation No. 3, S. 172*, by Franz Liszt, was typeset by Ryan Prince for the Mutopia Project, from the Breitkopf & Härtel edition of 1850. It is licensed under [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/). Resonance converted it from MIDI into its own note format; the notes are unchanged.

## CC0 scores, read against a print

Added 2026-12-24, with the user's approval to download public-domain note files. Each was shared on MuseScore by its maker under CC0 and is listed as `cc-zero` in the metadata of [PDMX](https://huggingface.co/datasets/openmusic/pdmx), a dataset of public-domain MusicXML, which is where the files were taken from. The licence is as PDMX records it: the MuseScore pages themselves could not be read. PDMX also flags files whose own copyright line differs from their page (`license_conflict`, read in its Zenodo copy, record 15571083): the Handel, Chopin and Satie have no conflict, and the Beethoven is flagged only because its file says "OpenScore (CC0)", which is the same licence. CC0 asks for no credit; it is given anyway.

| Piece | Score | PDMX file (MuseScore number) | Read against |
| --- | --- | --- | --- |
| L. van Beethoven (1770–1827), Sonata Op. 27 No. 2, first movement | `moonlight.json` | OpenScore edition (5421848) | Chris Sawer's engraving, dedicated to the public domain (Mutopia-2004/02/03-276) |
| E. Satie (1866–1925), Gnossienne No. 1 | `gnossienne-1.json` | 6024781 | Rouart, Lerolle, Paris 1913 (plate R.L. 9884), scanned by the Bibliothèque nationale de France |
| F. Chopin (1810–1849), Waltz in A minor, B. 150 | `chopin-waltz-a-minor.json` | 6237086 | Chopin's autograph (Bibliothèque nationale de France) |
| G. F. Handel (1685–1759), Passacaille from the Suite in G minor, HWV 432 | `handel-passacaille.json` | 5912365 (MIDI) | Kalmus print of the suites, pages 81 to 83 |

### What was checked

By eye, bar by bar, pitches and rhythm:

- **Moonlight:** all 69 bars agree with Sawer's engraving. A second CC0 encoding agrees in 68. The one difference (bar 48, third beat and a third: E, not F♯) was settled by the engraving, and so was bar 39, where two other copies add a D♯ to the D.
- **Gnossienne No. 1:** both pages of the 1913 print, 81 groups of four beats. One chord differs. The print has G for A♭ in the last chord of the first "Questionnez" group. Every parallel place has A♭, so A♭ is kept as a misprint corrected.
- **Waltz:** the autograph is a draft, so it checks the notes but is not the text we play. The right hand agrees in all 57 written bars, apart from a trill at bar 16 and rests in bar 17 that our score does not have. The left hand is written only as far as bar 47. There the chords agree, except that the draft has two notes where ours has three in bar 18, and a lone D for the last chord of bar 47. Four bass notes are an octave away (bars 6, 14 and 30 lower in the draft, bar 47 higher); two separate encodings agree on ours, so they stay. Where the encodings disagree (bars 8, 36 and 40) the autograph decides, and bar 48 follows its twin, bar 8. Bars 48 to 57 of the left hand rest on the two encodings alone.
- **Passacaille:** the theme and all fifteen variations. Three places in the MIDI file were corrected to the print: the first bass note of the last half bar of variation 9 (G, an octave higher), the run at the end of variation 11 (F♯ and E, not F and E♭), and seven ornaments the print does not have, taken out.

### What is ours

- Loudness. For Beethoven and Satie it follows the marks in the encodings. For Handel and Chopin, which have almost none, it is a slow rise and fall. The melody is a little louder than what goes with it.
- Tempo.
- Grace notes sound just before the beat. The waltz's trill is six even notes and its mordents are eighths of a beat. The Passacaille keeps the trills the file wrote out where the print marks one.
- Repeats are played: the waltz has 81 bars, the Passacaille 128.
- Bass, inner and melody parts, divided by staff and by note length.

### Left out

- **Halvorsen's Passacaglia** (1897, after Handel). No cleanly licensed score checked against an edition was found, so the piece here is Handel's own.
- **Gnossienne No. 3, Bach's Adagio BWV 974 and Goldberg Aria, Debussy's Clair de lune and La fille aux cheveux de lin.** CC0 files exist, but none was compared with a print, so none is included.

## Checks

Each converted score was checked for:

- its pitch range on a piano;
- its first tempo (slow, 36–80 BPM);
- its key, from the file's key signature (Bach's file has none and is set to C major).
- its bar count (`tests/pieces.test.mjs`), which matches the count commonly given for each piece, though not compared with a printed score: Bach 35 bars, Chopin No. 6 26, No. 15 89, No. 20 13, Träumerei 24 and a pickup, the Pathétique Adagio 73.

The built-in *Prelude in C* (bars 1–19, recalled before the download) matches this edition note for note.

### Bar counts read but not verified

These counts were read from the converted files but not compared with a printed score:

- Gymnopédie No. 1 (47), No. 2 (65) and No. 3 (60). Each MIDI file plays its own length; the printed No. 1 has a written-out repeat of its second half, which the file may not unfold.
- Consolation No. 3 (61) and January (103).
- Chopin's Prelude No. 4 reads as 26 bars of 2/2. The printed prelude has 25, so the file probably ends with an extra bar or counts its time differently.
