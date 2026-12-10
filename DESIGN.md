---
name: Vocabolario
description: A bilingual school dictionary with a thumb index; EN, FR and ES cut into the right edge.
colors:
  paper: "#F3F4F1"
  paper-2: "#E8EAE5"
  ink: "#16191F"
  ink-2: "#4A505C"
  ink-3: "#5F6574"
  en: "#C8102E"
  en-tint: "#F6DADF"
  en-ink: "#FBE3E7"
  fr: "#0055A4"
  fr-tint: "#D9E5F2"
  fr-ink: "#DDE9F7"
  es: "#F1BF00"
  es-tint: "#FBEFC0"
  es-ink: "#4F3D00"
  es-on: "#16191F"
  es-text: "#7A5A00"
  ok: "#1F6B52"
  pen-red: "#C8231B"
  pen-blue: "#2350C8"
typography:
  display:
    fontFamily: "Source Serif 4, Georgia, Times New Roman, serif"
    fontSize: "clamp(2.25rem, 9vw, 3rem)"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Source Serif 4, Georgia, Times New Roman, serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Source Serif 4, Georgia, Times New Roman, serif"
    fontSize: "1.1875rem"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "Source Serif 4, Georgia, Times New Roman, serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  answer:
    fontFamily: "Source Serif 4, Georgia, Times New Roman, serif"
    fontSize: "1.75rem"
    fontWeight: 400
    lineHeight: 1.2
  label:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.16em"
  label-button:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.1em"
  label-meta:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.02em"
rounded:
  none: "0px"
spacing:
  xs: "6px"
  sm: "12px"
  md: "16px"
  gutter: "20px"
  lg: "28px"
  tabs: "44px"
  nav: "64px"
components:
  button:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label-button}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "50px"
  button-primary:
    backgroundColor: "{colors.fr}"
    textColor: "#FFFFFF"
    typography: "{typography.label-button}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "50px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "6px 12px"
    height: "34px"
  chip-pressed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  field:
    backgroundColor: "#FFFFFF"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "12px"
  header:
    backgroundColor: "{colors.fr}"
    textColor: "#FFFFFF"
    padding: "14px 20px 12px"
  thumb-tab:
    backgroundColor: "{colors.fr}"
    textColor: "#FFFFFF"
    width: "34px"
    height: "68px"
  thumb-tab-active:
    width: "{spacing.tabs}"
  nav:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-2}"
    height: "{spacing.nav}"
  icon-button:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    size: "46px"
---

# Design System: Vocabolario

## Overview

**Creative North Star: "The Thumb-Indexed Dictionary"**

The app is a bilingual school dictionary held in one hand. Every word is an entry, printed in a serif on cool off-white paper, and the three target languages are thumb-index tabs cut into the right edge of the book. Each language owns one flat binding-cloth colour; choosing a tab re-binds the whole book in that colour (header, labels, memory ramp, primary buttons, focus brackets). Everything else stays ink on paper.

Density is that of a reference book: hairline ink rules, tight vertical rhythm, tracked narrow capitals for running heads and section labels, and a large bold serif for the headword. The world is strictly flat: no radius, no shadows, no gradients. States are printed marks rather than glows: a disabled control is struck through, a pressed chip is inked solid, the current section is underlined, and quiz corrections are made in red and blue pen.

The world explicitly rejects the category default of rounded flashcards on grey with a green progress bar.

**Key Characteristics:**
- Cool paper ground, near-black ink, 1px ink rules.
- One binding colour per language, taken from its national flag (EN Union Jack red, FR French blue, ES Spanish yellow), applied flat; the active language drives `--lang`. A small flag at its true proportions (Union Jack 2:1 at 22 by 11px, France and Spain 3:2 at 18 by 12px) sits on each thumb tab; the header carries the language name only.
- Square corners everywhere; zero shadows.
- Serif for entries and content, narrow grotesk in tracked capitals for labels and controls.
- Lexicographic marks as content: ≈ synonyms, ≠ antonyms, the headword set bold inside italic examples.
- Memory shown as a 5-step ramp of small bars in the language colour.
- Two correction pens: red for a wrong answer, blue for an accent-only error.

## Colors

A neutral paper-and-ink book with three saturated binding cloths and two correction pens; colour carries meaning (which language, which kind of mistake), never decoration.

### Primary (one per language, one active at a time)
- **Union Red Cloth** (en, #C8102E): English binding. Header fill, EN thumb tab, EN key badge, and every `--lang` role while English is active.
- **Tricolore Blue Cloth** (fr, #0055A4): French binding, and the default language. Same roles as above; also the PWA theme colour.
- **Rojigualda Yellow Cloth** (es, #F1BF00): Spanish binding. Same roles, but text on it is ink (`--es-on`), and wherever the language colour would be printed on paper (labels, nav, focus, ramp outline) it uses deep gold `--es-text` #7A5A00, because yellow is unreadable on paper.
- **Correct Green** (ok, #1F6B52): quiz verdicts, recap and the success note.

Each cloth has two companions:
- **Tint** (en-tint, fr-tint, es-tint): the unfilled steps of the memory ramp and the unfinished segments of the quiz progress bar. Never used for text.
- **Cloth Ink** (en-ink, fr-ink, es-ink): the pale secondary text colour printed on the cloth header (the word counts). Measured at 4.5:1 or more on its cloth.

### Tertiary (correction pens)
- **Red Pen** (pen-red): a wrong answer: struck-through typed answer, "Sbagliato" verdict border, red segment of the quiz bar, error notes.
- **Blue Pen** (pen-blue): an accent-only error: the wrong letters underlined in blue, the "Errore di accento" verdict, blue segment of the quiz bar.

### Neutral
- **Carta India** (paper): the page ground and the bottom nav background.
- **Faded Rule** (paper-2): the light dividers between list rows and recap rows.
- **Book Ink** (ink): body text, 1px rules, button and field borders, pressed chips, the toast.
- **Second Ink** (ink-2): Italian glosses, secondary lines, field labels, inactive nav items.
- **Pencil Grey** (ink-3): placeholders, hint text under fields, muted notes, the scrollbar thumb.
- **White** (#FFFFFF, not a token): text on the red and blue cloths (ink on yellow), and the fill of form fields, notes and accent keys so they read as paper slips laid on the page.

### Named Rules
**The One Binding Rule.** Only the active language's cloth appears in chrome. The other two cloths show only on their own thumb tabs, their own key badges in "Nelle altre lingue", and the per-language blocks of the add form.

**The Two Pens Rule.** Red marks a wrong answer and blue marks an accent-only error. Neither colour is used for anything else, so a blue mark always means "only the accent".

## Typography

**Display Font:** Source Serif 4 (with Georgia, Times New Roman)
**Label Font:** Archivo Narrow (with Arial Narrow)

**Character:** A sturdy text serif for everything a dictionary prints (headwords, translations, examples), paired with a condensed grotesk set in tracked capitals for the book's running heads, section labels and controls. Numbers are tabular throughout.

### Hierarchy
- **Display** (700, clamp(2.25rem, 9vw, 3rem), 1.02): the headword on an entry; the Italian prompt in a quiz (700, clamp(2rem, 9vw, 2.75rem)). Breaks anywhere rather than overflowing.
- **Headline** (700, 2rem, 1.05): view titles ("Nuova parola", "Interrogazione"). The quiz score uses the same face at 4rem.
- **Title** (700, 1.1875rem, 1.25): the target word in each list row; quiz mode names.
- **Body** (400, 1.0625rem, 1.5): synonyms, antonyms, field input, prose. Examples are set in italic at the same size with the headword bold and roman. Translations under examples drop to 0.9375rem in ink-2.
- **Answer** (400, 1.75rem, 1.2): the quiz answer field and the graded answer.
- **Label** (Archivo Narrow 700, 0.75rem, 0.16em, uppercase): section labels inside an entry (≈ Sinonimi, ≠ Contrari, Esempi), in the language colour; field labels at 0.14em in ink-2.
- **Label-button** (Archivo Narrow 700, 0.9375rem, 0.1em, uppercase): buttons; the header language name at 0.14em; nav items at 0.6875rem / 0.12em.
- **Label-meta** (Archivo Narrow 500, 0.9375rem, 0.02em, sentence case): the Italian word in list rows, search input, header counts.

### Named Rules
**The Serif Prints, The Grotesk Labels Rule.** Anything that is dictionary content (a word, a sentence, a translation) is set in the serif. Anything that names, counts or operates (labels, buttons, nav, counts) is set in narrow grotesk. A control is never set in the serif, and a word being studied is never set in tracked capitals.

**The Lexicographic Marks Rule.** Use ≈ before synonyms and ≠ before antonyms, and set the headword bold inside italic examples. These marks are content, not ornament.

## Layout

A single reading column for one-handed phone use. The page gutter is 20px on the left; on the right the column reserves the thumb-tab width plus 12px (56px) so content never sits under the tabs. The column is capped at 720px and centres from 760px upward with a 32px left gutter. The bottom of the column reserves the nav height plus the safe area plus 28px.

Fixed furniture: a sticky full-width header at the top (respects the top safe area), the thumb tabs fixed to the right edge at mid-height, and a 4-column bottom nav fixed to the bottom (respects the bottom safe area). The toast sits above the nav, clear of the tabs.

Rhythm follows a small step scale: 6px between tight siblings (chips, ramp gaps, tabs), 12px for row padding and small gaps, 16px between fields, 20px for the gutter and button padding, 22 to 28px before major blocks. Sections within an entry are divided by full-width 1px ink rules with 18px above and below. List rows are 12px top and bottom with a faded-rule divider.

## Elevation & Depth

None. The system is flat: no shadows, no gradients, no blur. Hierarchy comes from colour fill (the cloth header, inked chips, filled primary buttons), 1px and 2px ink rules, and white paper slips (fields, notes) set on the off-white page. The sticky header and fixed nav are separated from content by fill and a 1px ink top rule, not by shadow.

### Named Rules
**The Printed Page Rule.** Nothing floats. If an element needs to stand apart, give it a rule, a fill, or a white slip; never a shadow.

## Shapes

Every corner is square (0px), including fields (native rounding is reset), buttons, chips, tabs, notes, the toast and the ramp bars. Borders are 1px ink by default; emphasis is 2px (focused search underline, quiz answer underline, verdict boxes). Language identity appears as solid rectangles: thumb tabs (34 by 68px, 44px wide when active), 34px key badges, 44px minimum touch targets on chips and example play buttons, the 6px top band on each per-language form block, and the 7px square that marks a row as due for review.

## Components

### Buttons
Plain, typographic, square.
- **Shape:** square corners (0px), 1px border, 50px minimum height, 20px horizontal padding.
- **Default:** transparent fill, ink border and text, label-button type in tracked capitals.
- **Numbered steps:** the copy-and-paste route in "Nuova parola" is a real three-step sequence, so its buttons carry 1, 2, 3 in the label face.
- **Study pages:** section headings are serif; lists, mistakes and false friends reuse the ruled dictionary rows, never cards. The daily goal is the quiz progress bar, filled in ink.
- **Primary:** filled with the active language cloth, its `-on` text colour. After a quiz answer is graded the button turns ink ("Avanti"), and the quiz progress bar marks correct answers in ink, so red and blue on that screen belong only to the pens. Full-width (`block`) for the main action of a view.
- **Disabled:** struck through and faded to 55%, not-allowed cursor.
- **Busy:** progress cursor; the leading icon spins.
- **Focus:** printed brackets [ ] drawn in the active language colour at the control's left and right edges (white on filled controls); no outline.
- **Icon button:** 46px square, 1px ink border; on press it fills with the language cloth.
- **Back link:** borderless label-button with a chevron.

### Chips
- **Style:** 1px ink border, transparent, Archivo Narrow 600 at 0.8125rem, 34px minimum height; horizontally scrolling row with 6px gaps.
- **State:** pressed chips are inked solid (ink fill, paper text). There is no hover tint.

### Inputs / Fields
- **Style:** white slip, 1px ink border, square, 12px padding, body type. Label above in tracked capitals (ink-2), hint below in Pencil Grey.
- **Focus:** 2px outline in the language colour, inset by 1px.
- **Search:** borderless, a single 1px ink underline that thickens to 2px in the language colour on focus.
- **Quiz answer:** borderless, 2px ink underline that turns to the language colour on focus, answer type.

### Notes and verdicts
- **Note:** white slip with a 1px border; error notes in red pen, success notes bordered in correct green.
- **Verdict:** 2px box in the verdict colour (green correct, red wrong, blue accent), label in tracked capitals, the correct answer in bold serif ink.

### Navigation
- **Bottom nav:** paper background, 1px ink top rule, 4 equal columns, stroke icon above a tracked-capital label in ink-2. The current section takes the language colour and its label is underlined (2px, 5px offset).

### Thumb-Index Tabs (signature)
Three vertical cloth rectangles fixed to the right edge at mid-height, 6px apart, each in its own language colour with its flag above vertical tracked capitals (EN, FR, ES). The active tab widens from 34px to 44px with a 0.3s ease-out. Switching tabs re-binds the app: the header and every `--lang` role change colour together (header fill eases over 0.35s).

### Word List Row
Target word in bold serif, Italian gloss under it in label-meta ink-2, memory ramp right-aligned. A row due for review carries a 7px solid square in the language colour after the word; user-added words carry a small "mia" tag in the language colour.

### Memory Ramp (signature)
Five small bars (12 by 6px, 2px gap; 26 by 9px on the entry), filled in the language cloth up to the current box and in its tint beyond. The quiz progress bar uses the same idea as full-width 4px segments, with red and blue pen segments for wrong and accent-only answers.

### Graded Answer
The typed answer is reprinted in answer type: a wrong answer is struck through in red pen (2px), and the wrong letters of an accent-only error are underlined in blue pen (2px).

### Motion
One authored motion: a view enters by turning in like a page (clip from the right, 0.42s, cubic-bezier(.16,1,.3,1)). Tabs widen and the header recolours on the same curve. All motion is removed under reduced-motion.

## Do's and Don'ts

### Do:
- **Do** keep every corner square (0px) and every surface flat; separate with 1px ink rules, fills or white slips.
- **Do** route all language-dependent colour through `--lang`, `--lang-tint` and `--lang-ink` so a tab switch re-binds the whole screen.
- **Do** set dictionary content in Source Serif 4 and labels and controls in Archivo Narrow tracked capitals.
- **Do** show states as printed marks: struck through for disabled, inked solid for pressed, underlined for current.
- **Do** keep red pen for wrong answers and blue pen for accent-only errors, and name the accent error in words.
- **Do** put `lang` attributes on every foreign word and sentence.

### Don't:
- **Don't** use rounded flashcards, grey card stacks, or a green progress bar.
- **Don't** add shadows, gradients or blur to any element.
- **Don't** show two language cloths in the chrome at once; inactive cloths appear only on their own tabs, badges and form blocks.
- **Don't** use red or blue pen for anything other than grading.
- **Don't** set controls in the serif or study words in tracked capitals.
