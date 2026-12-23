# Sources of the public-domain scores

The scores in `resonance-desktop/src/pieces/` come from the [Mutopia Project](https://www.mutopiaproject.org/), which typesets music from public-domain editions and publishes the LilyPond source and MIDI file of each.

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
