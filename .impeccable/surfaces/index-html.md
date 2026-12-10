---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Surface: app shell (index.html)

Mode: Operate. Single student on a phone; tasks: look up a word, read its entry in EN/FR/ES, add a word, take a quiz.

## Direction contract

THESIS: Every word is a bilingual-dictionary entry and the three languages are three thumb-index tabs cut into the right edge. Refuses the category default of rounded flashcards on grey with a green progress bar.

OWN-WORLD: Cool "carta india" ground #F3F4F1, ink #16191F, 1px ink rules, no radius, no shadows. Each language owns a flat binding-cloth colour that fills the header: EN indigo #1D3C8C, FR carminio #B0243A, ES verde bottiglia #1F6B52. Serif entry face (Source Serif 4), narrow grotesk for labels (Archivo Narrow, tracked caps). ≈ synonyms, ≠ antonyms, ~ stands for the headword in italic examples. Memory = 5-step ramp in the language colour. States as printed marks: struck = disabled, [brackets] = focus. Quiz grading: grave error = red pen #C8231B, accent-only error = blue pen #2350C8.

STORY: The student opens the app, sees the list for the active language with how many words are due, taps a word to read its entry, switches language by tapping a tab, adds new words (Claude fills synonyms, antonyms, examples), and is quizzed by typing the word; accent mistakes are marked blue and named.

FIRST VIEWPORT: Full-width flat header in the active language colour with language name and counts; search field under it; word list (Italian word, target word, memory ramp) filling the screen; three tabs EN/FR/ES on the right edge at mid-height, active one wider; bottom nav Voci · Interroga · Aggiungi · Impostazioni. Primary action: tap a word / Interroga tab.

FORM: Bilingual school dictionary with thumb-index, candidate 3 of 7 on my list; seed:13d4d7fa942b645f. Raises: darkroom (tonal ramp), centre-rail (printed-mark states, no radius), zoo map (flat colour), gate board (due rows stay marked).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Cited adaptations

- Examples show the headword in upright bold instead of the dictionary "~": the student practises spelling, so the inflected form must stay readable in context.
- On desktop (≥760px) the thumb tabs are anchored to the right edge of the 720px content column, not the window edge.
