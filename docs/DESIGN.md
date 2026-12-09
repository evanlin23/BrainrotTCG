# Design

How Brainrot TCG looks and behaves. The values live in `src/styles/tokens.css`; the shared pieces in
`src/styles/base.css` and `src/components/ui/`. Each component imports the stylesheet for the classes
it renders, because a lazy screen only gets the CSS its own chunk imports (`tests/browser/lazy-styles.spec.ts`).
Most players are on phones, opening packs one-handed between other things, so every rule below starts
from a 390 px wide screen.

## Principles

1. **The pack is the hero.** Each screen has one primary action: on the home screen it's opening the
   pack; during a reveal it's the next card; in the summary it's opening the set again (Open {set name} again). Everything else
   steps back (smaller, quieter, or out of the way). A new player's home screen is the logo (mark
   and wordmark), the gear and the pack: the tabs, the era picker and the quiet Card guide link come
   once their first pack is saved and they leave it (#898, #628).
   The tear line is the wrapper's seam (#267): a white perforation over a soft brand-and-foil band, with
   a brand arrowhead at each end. A swipe can start anywhere in the top third of the pack (at least 80px
   under the seam), not only on it, and may drift up or down by up to 1.5 times its distance across
   (#626). One covering 12% of the pack opens it on release (over and back counts by its span),
   three tenths while still moving; a mostly vertical drag never does, and a swipe under 12% is
   let go without opening. These are design choices (`RELEASE_CUT_RATIO` 0.12, `DRAG_CUT_RATIO` 0.3,
   `MAX_DRIFT_RATIO` 1.5, the start band and a 32px floor in `usePackCutter.ts`, checked in
   `tests/browser/pack-swipe.spec.ts`).
   The pack itself is the one control, named "Open pack, {set name}" (#628): a tap or click, or Space
   or Enter with focus on it, opens it exactly as a finished swipe does, and the click a swipe ends in
   is swallowed (a press that moved more than `TAP_SLOP_PX`, 10px, is a drag). The keys work only with
   focus on the pack, never from the page. While the ticket works its name reads "Opening…" and input
   is ignored. If the player leaves early while that ticket is still pending, the pack appears sealed
   again, and a press, swipe, Space or Enter shows "Taking a moment…" (announcing "Opening the pack…")
   while hiding the swipe hint until the ticket lands (#1277). Once a first pack is saved, a quiet "Card guide" link under the pack (44px target, hidden
   from the tear until the pack is put away) opens the selected set's card guide. The row carries no
   news: the latest unread entry arrives as a toast (see What's new, below). The next goal (#212) takes
   its place in the same row, to the right of the Card guide link, which stays centred under the pack
   with the goal or without it (the row is three columns, the guide alone in the middle; the left column
   is empty but for **Change pack**, item 8 of the Flow below): one two-line, 44px chip (a small card-back picture when the reward is a
   card back, the name, a percentage or count, and "Cosmetic, odds unchanged" or the cards still to
   go), a link to Profile rewards or the binder. A master set's count names its unit once, beside the count ("8/12 holos", with "4 to go" under it), so it is not read as set completion (#898); a Complete goal's bare count is plainly cards. Where a level holds two rewards (12: Gold foil and
   Meme Historian; 20: Prismatic card back and Aura Farmer) the chip names the choosable cosmetic
   (with its card-back picture when it is a card back) and not the title that equips itself; the
   Profile "Next:" line names both (#212). The chip comes from the same verified-pack level and set
   counts the profile shows, adds no height and has no animation. It keeps its place, except on an upright
   phone, where it drops a line with the guide while **Change pack** (item 8 of the Flow) shows and moves back
   up once the Packs sheet is first opened. It hides on a phone on its
   side and in a row of 20rem or less (a 320px phone, enlarged text), rather
   than shift or squeeze the guide. In a row up to 34rem (every phone) the column beside the centred
   guide is small, so the chip shrinks to one line, the name (an ellipsis if long), the percentage and
   the progress bar; the picture and the cue line are not drawn there, but the cue stays in its accessible
   name and tooltip, and a cosmetic shows a one-word "Cosmetic" under the name (it takes the cue's slot, so the name
   keeps its width, and only a cosmetic has one) so a phone player sees that the reward changes no rarity or odds. A master set's count, "8/12 holos", is too wide to sit beside the name there, so it takes
   the second line under the name; past about 135% text, where two lines no longer fit, it sits beside the name
   again with its unit, and the name ellipsizes further, so the unit is never dropped (#898). From 34rem it is the whole chip, capped at 18rem wide so on a desktop it stays near
   the pack instead of running to the screen's edge. Past about 135% text the two lines and the bar no longer fit in 44px, so
   the cue line (or the phone's "Cosmetic" tag) gives way and the name and progress stay on one line; at 120% and 125% both lines are still drawn (`tests/browser/pack-milestone.spec.ts`
   measures every reward's name at 580 and 600px and the compact chip at 360 and 390px, its text at 120% to 200% on 768 and 1280px, and
   `pack-guide-centred.spec.ts` that the guide's centre is the pack's within 1px with and without the goal).
   The chip is a size container inside the row's, and Chromium keeps a descendant's answer to an outer named container
   through a window resize, so only the chip reads the row's width and its descendants read what it passes down in
   custom properties (`pack-milestone-resize.spec.ts` walks the window across the 34rem line and
   compares each width with a fresh load).
   The summary lists the cards in the order they were revealed (best last), each opening up close, where
   its Share makes an image of it linking to the pack; nothing is shared mid-reveal. Its actions keep their own row under
   the scrolling cards, above the phone's home indicator, and wrap their labels at large text. Under the
   revealed card, one quiet line (game, site, set and card number) says where a screenshot came from; a
   narrow phone wraps the set and number onto a second line, never cutting them off.
2. **Nothing overlaps the game.** Navigation is a bottom tab bar on phones (in the thumb zone) and a top
   bar on wide screens, laid out around the content rather than floating over it.
3. **Focus mode while opening.** Once a pack is cut, the tabs and the era picker get out of the way
   until the pack is done, so the reveal owns the screen. Every stage of a pack, from the tear to the
   summary, has the same top bar with one X ("Back to packs"), and Escape and the browser's Back do
   what it does. Tapping empty space never leaves a pack.
   The sealed pack falls in from above only the first time the packs screen is on screen after the page
   loads (a load straight into #/cards waits until the packs screen is shown). The fall passes over the
   header and any warning banner, so the pack takes no presses until it first reaches its place: a tap on
   the gear or a banner's Download then reaches them. Every return (Back, Escape,
   the X, Open again) uses a short entrance instead: it fades in while rising about 24px over 180 ms, with
   no rotation, so the stage never passes over the header or the gear and takes a tap as soon as it is at
   rest. Reduced motion makes the return instant (#720).
4. **Places are pages, moments are sheets.** Cards, Rankings, Profile and Settings are pages with an
   address (`#/cards` and so on), a title and the browser's Back; the packs screen stays mounted under
   them so a pack in progress survives. Sheets are only for things over the current place: sharing,
   a shared pull or profile, the broken-link notice and confirms. Every sheet is the same: a bottom
   sheet on phones, a centred dialog on wide screens, with the same header, close button, Escape key,
   focus handling and backdrop.
5. **Readable before flashy.** Rubik Glitch is for the logo's wordmark only, misprinted ink then
   brand in the header. The mark beside it (nine squares,
   `src/styles/logoMark.ts`) is one path drawn everywhere: header, icons, share and
   link images (not on pack wrappers, #1138). Headings and big numbers use Lilita One; everything else is
   Archivo, whose condensed widths set labels like a grading slab. Numbers are tabular.
6. **Colour carries meaning.** Surfaces are a binder-black ramp with card-stock white text. There is
   one accent, price-sticker yellow, and it only marks the thing to do next (primary buttons,
   progress, the "New" set). Foil (`--foil`) only marks holo: holo cards, holo copies and the Master
   badge; the pack wrapper's foil is a separate level reward. Rarity colours are identical
   everywhere and always come with their symbol (● ◆ ★ ★★ ★★★ ✦), so colour is never the only cue.
7. **Celebrate in proportion.** A common card gets a flip; a Brainrot pull gets the confetti.
   Achievement toasts arrive one at a time, small and out of the way; a burst of unlocks becomes one
   grouped toast instead of a wall.
8. **Speak the device's language.** Phones say "Tap", desktops say "Click or press Space". Hints that
   only make sense with a mouse (tilt the card) only show with a mouse.
9. **Accessible by default.** Text meets WCAG AA contrast; every control is reachable by keyboard with a
   visible focus ring; touch targets are at least 44 px; panels trap focus and close with Escape;
   motion is reduced when the OS asks for it.
10. **Fast and steady.** Images have fixed aspect ratios so nothing jumps while loading. Card art shows a
    placeholder while it loads: a shimmer only when motion is allowed, and a lighter wash on the
    26-30px thumbs in Rankings and pull rows so they don't read as dark boxes. A finish caption waits
    for the art. The placeholder gives way once the art has loaded. Art that fails becomes a hatched
    slot. The faces a screen shows first are fetched at high priority (#762). The next pack's art
    isn't fetched if a page, a shared pull, a profile or a share sheet covers the Open screen when
    its ticket is asked for; it is asked for again once the cover closes. A cover that opens later
    doesn't stop it. The card viewer offers Retry, and failed art also retries when the device comes
    back online. Standard UI transitions are 120–320 ms (rare pull celebrations and card shimmers run
    longer, and specific card/reveal effects animate properties like box-shadow or clip-path).
11. **Zero-backend by design.** The project runs no server, database or account service (#243, #85
    and #490 are closed as rejected). Proofs are re-derivable by anyone, GitHub Pages hosts the site
    (Cloudflare Pages when configured, see Hosting), and GitHub Issues and Actions run the Hall of
    Fame.

## First-pack flow decision (#898)

Accepted direction, written before any implementation; the slices below build it. Where it
disagrees with the Principles or the headline rules, **this section wins**; the slice that changes
each screen reconciles the older text (marked "superseded" where it stands).

**Story.** *Tear a sealed pack, find the card worth showing, chase a better one.* The goal on
landing is to tear one pack. The payoff is the best card (it comes last) and one number, the pack's Brainrot
Score (card points added up, times the combo). A pull is worth sharing when the card is rare or the score is high; another pack is worth
opening because the score can be beaten and the set checklist (SOS 007/012) has holes.

**Result metric: Brainrot Score, not 1-in-X.** The Hall of Fame, Profile, shared pulls and proofs
already use it, so it is one idea everywhere, bigger is better, and it is something to beat. "1 in N
packs score this high" needs a population, a direction and a "Most packs" fallback that stings
(#778). Rarity is still told by the card's own badge. The combo name and multiplier stay: they are
how the score is built, not a second metric. `scoreAtLeastChance` and every calculation stay in the engine, but no surface shows the
chance: the Card guide is per set and has no pack score to compare, and its only caller is the
results line (`PackSummaryUI.tsx`) that goes.

### Flow, phone first (390 px), then desktop

1. **Landing.** The header logo is the only Brainrot TCG brand on screen. The wrapper carries the
   set's identity itself (#1138): one hero brainrot from the set and the set's name, printed on the
   art in Luckiest Guy on the set's colours. The name is not drawn over the art as text (no ribbon or
   tag): it is the pack's accessible name, "Open pack, {set name}". No wordmark or mark on the wrapper,
   no era label ("Jul-Oct" stays in the picker, shelf and collection), no site logo and no card
   faces, which suggest the body swipes to another pack. A new player sees logo, gear, pack and one cue: no Card guide link, era picker or
   tabs until the first pack is saved. The guide stays in Settings, Help and on the summary.
2. **Opening cue.** The pack is one control named "Open pack, {set name}". Swipe along the seam,
   tap or click, or Space or Enter with focus on it: all run the same single opening (the click a
   swipe ends in is swallowed; keys are scoped to the focused pack, never the page). No separate
   Open pack button. Focus is a visible ring on the wrapper; while the ticket works it reads
   "Opening..." and further input is ignored. A finger and a partial tear play along the seam, at
   most twice (counted per device, never part of a save), and stop at the first touch. After that, and
   for every player, a sealed pack left untouched keeps one quiet cue that never retires: its top
   strip lifts about 1.5% of the pack's height (roughly 10px on a phone) along the seam every few
   seconds and settles back, a gap opening from nothing, with no slit or clip animated: only
   transform moves, so it runs off the main thread. It stops at a press (the finger's whole time down,
   wherever it landed), the missed-press nudge, the refusal and the finger cue, and after the cut. It
   returns once a short swipe's hint has gone. Only the
   picture moves; the tear line and the pack's box stay put. Reduced motion has no gap (an open slit
   can read as a damaged pack): a short still dashed perforation shows just above the tear line. A press that
   wanders more than a tap's slop (10px) is a drag and never opens the pack, even back where it began.
   The focus ring is drawn inside the pack's edge so the stage never clips it. Reduced motion shows the arrowheads and a caption
   ("Swipe across to open"; desktop "Drag across, or click") with no motion. Swiping the pack body
   only ever opens it; switching packs is never a swipe on the pack.
3. **First-card cue.** On the first card of a player's first pack only, the back lifts toward the viewer
   as if to flip, once, over the existing hint ("Tap card to flip", then "Swipe or tap for the next
   card"). It stops on first input and is the caption alone under reduced motion. Tap flips and
   advances; a sideways swipe advances after the flip. Nothing else is taught.
4. **Reveal.** One new-card cue: the lower row (rarity, points, New). The on-art New sticker on the
   active card goes; the announcement stays. In landscape under 500 px tall the card gets at least
   70% of the height (about 250 px at 640x360, not 110), with the rarity row, hint and Skip in a
   column beside it; the X, Skip and advance stay reachable. On the last card the hint
   says it opens the pack summary ("Click or press Space to see the pack summary", "Swipe or tap to
   see the pack summary"), since the same press does.
5. **Result.** One composition, a graded slab: the five cards in reveal order (best last) under one
   label, **[score] Brainrot Score** then **[combo] x[multiplier]**, plus a Rankings line: Submit
   when the pull qualifies and would make the list, or the one-sentence reason there is none when it doesn't
   qualify (#1004) or qualifies but is below the lowest listed score (#1072). The first is worded as the
   rule to aim for, not a verdict on the pull, and the second says plainly where the score stands: "Rankings take a Full House or better, or a Brainrot
   Score of N+. See How Rankings work." and "Qualifies, but is below the lowest
   listed score. See How Rankings work." If the list is
   unavailable, neutral wording ('Qualifies for Rankings') offers Submit without claiming a rank. Score
   and combo are one line each; the reason sentence is the only text that can wrap, to three lines at
   360 and 390. No 1-in-X, XP or fingerprint (that is on the share). Open {set name} again is the one primary action,
   Share secondary. Tiles keep their own New stickers: they name different cards.
6. **Open again and share.** Open {set name} again returns to a sealed pack under the same cue rules (no replayed
   demonstration once a pack is saved). Share makes the best card's image and link, as today.
7. **Desktop (900 px up).** The same flow in a centred column; the pack opens by click, Space, Enter
   or drag. A pack carousel is **not** added now: a new player has one pack and the picker already
   serves returning players. Revisit with two or more started eras. Phones keep the picker.
8. **Discovering other packs (2026-10-28 direction).** Players kept opening the same pack without
   knowing others exist. Two entry points, built one slice at a time, both opening the **existing
   Packs sheet** (the one the era picker opens; no second picker, no automatic set switching, the
   selected set stays until the player picks another):
   - *Now, the summary.* A quiet **Try another pack** control sits between the cards and
     the stuck actions (so the stuck area stays the size it was), with up to two small wrapper
     thumbnails of other sets at a fixed size. It shows
     only when another set is available (the same list the picker uses, so draft or hidden sets count
     only when the picker would show them). The primary becomes **Open {set name} again**, for players
     chasing that set. It is never shown mid-reveal.
   - *The landing.* A quiet ghost **Change pack · N available** control (44px target, named "Change pack,
     N available") leads the row under the sealed pack, so it comes right after the pack in the keyboard
     order, outside the pack's stage (a press on it never starts a tear). N is the same list the picker
     uses, less the selected set; with no other set there is no control. It shows only to a returning
     player (one who has saved a pack or owns a card; `showAllPages` alone shows the tabs, not this) who has never opened the Packs sheet on this device: opening the sheet from
     anywhere (the era picker, the summary's control or this one) hides it for good, kept in a device
     flag outside the save (`PACKS_SHEET_SEEN`, game/packsSheet.ts; storage that refuses it still hides it
     for the visit). It is hidden from the tear until the pack is put away, so never mid-reveal or on the
     summary. A pick lands focus on the pack, and so does a close with no pick, since the control has gone.
     Where the row has room (a wide phone on its side, a desktop) it takes the row's empty left column,
     beside the centred guide, so the row and the pack keep their size; on an upright phone (a row up to
     36rem) it takes a line of its own above the guide and the goal, and the pack fits the 44px less. A phone
     on its side never gives the pack that line: where its row is too narrow to share (a 568x320 phone) the
     control is not shown, as the goal is not there. Nor is it in a row of 20rem or less (a 320px phone),
     where that line would shrink the pack until a swipe across it fell short of the tear. The limit is in
     rem, so it follows the text size: on a phone, text enlarged past these points hides the control (a 360px
     phone above about 103%, 390px above about 111%, 430px above about 122%). That is an accepted trade: the era
     picker opens the same sheet.
     The label wraps inside the button rather than run past it. It has no animation; under reduced motion
     its state changes are instant (`tests/browser/change-pack.spec.ts`).

### Guardrails

Every cue describes an interaction that works when it ships (the opening cue lands with the
tap, Space and Enter path in #628, never before it), stops once understood, never blocks the action
and has a static form under reduced motion. Scoring, proofs, saved ownership and released sets and
versions are untouched; wrapper art changes wait for the owner's art review. Check each slice at 360,
390 and 1280 px, enlarged text, reduced motion, keyboard only and landscape 640x360. A reviewer
walkthrough is not a physical-device test.

**Superseded:** the Open pack button and its prominence styling, the landing Card guide link, the
wrapper's era label and logo/set clusters, the on-art New sticker on the active card, and the 1-in-X
line, "no multiplier shows", "combo with its odds" and "a swipe or Open pack away" in the
results rules below (#339).

**Slices** (each issue's acceptance is updated to match):
- #628: pack surface as the single Open pack control (swipe, tap, Space/Enter, busy state), button
  removed, landing de-cluttered, honest cue.
- #627: stationary-click loop from pack to summary; ignore clicks for about 400 ms after a stage
  change and during Opening so no viewer opens. The loop deliberately ends at the summary, where
  the player reads the score, views cards and shares, so a stray click must not skip it; Open again
  stays the one deliberate move. This replaces #627's pack-after-pack criterion. The keyboard
  follows the same window: on the summary Space and Enter are ignored until it ends
  (`useKeyboardControls`), so a stuck or repeated press that opened the summary can't close it.
- #778: results show the score only; direction and card-sum x combo explained once in the Card
  guide, with no chance line.
- #639: shared pull shows attribution, then score once with combo and multiplier once, the five-card
  fan, and the fingerprint once on the certificate. Built: the sheet title names the combo ("Pair"),
  the score panel is the one score line (9,850, then "Brainrot Score · 4,925 pts × 2"), and the
  fingerprint is only on the "Cert" strip (the sheet has no subtitle). A pull with no combo keeps its "No
  Matches ×1" headline under the title "A pull". Other pack viewers are untitled and unchanged.
- #802: the shared-pull sheet has no subtitle; "X pulled this pack in Set." is the one attribution
  and an unnamed or blocked player reads "Someone" (one name and one helper for every shared page,
  see #1003). The check reads "This pull checks out — re-verified in your browser just now" for
  every viewer (the page can't tell owner from guest without creating an identity); the "Cert"
  strip sits beside it and "How do we know?" is one tap down.
- #1003: pages a cold visitor lands on speak to someone who didn't make the pack. An unnamed
  (blank or blocked) player is "Someone" on the shared-pull sheet, the shared profile and every
  Hall of Fame row (`visitorName()` in `nameFilter.ts`). The ranked list gets no "#2"-style suffix:
  each row already carries the key fingerprint ("Someone #abcd"), which tells two unnamed players
  apart and is what a named row shows too. The profile's check line reads "This profile checks out:
  every pack re-opened in your browser", and its in-progress and interrupted lines say "in your
  browser" too: it says what was checked and where, never whose device made the packs, so one
  line is true for the owner and a guest alike without a branch on who is looking. A shared link
  re-opens only the best packs by default and then pauses: that state shows no progress bar or
  spinner, its footnote reads "* the pack count is the link's own; cards, holo pulls and best score are from the N
  best packs only, and the rest of the packs are not checked", "How do we know?" says the best packs
  were re-opened in your browser and the rest are not checked until you ask (the level and pack
  count are only what the link claims), and the level stays "claimed". "Verify all N packs" (short label, the hint is
  secondary text) re-opens the rest, moves focus to the status line, and keeps the best packs'
  own "Verified" badges.
- #803: drag failures are never dead ends (tap opens, seam progress shows); small controls get
  44 px hit areas (pack-targets.spec measures the gear, set steps, Card guide, sheet and page
  closes, Skip, the logo link and the profile's "What do these numbers mean?" summary at 390 px,
  at 195 px and with doubled text). #943 keeps the achievement toast off the pack's X and holds it
  while the pointer or focus is on it; #803 also keeps it from covering a control on the home
  screen (it takes no room and covers no control there: on a phone it lies over the header, on a wide screen at
  the top right, see Toasts).

## Looks like a card game, not like an AI demo

The look comes from collecting real cards: binder pages, sleeves, set checklists, collector numbers
("SOS 007/012"), set codes printed in the set's colour, rarity marks, and graded-card labels for
anything verified. Generic app chrome gives a page away as generated. Don't use:

- new gradients on app chrome (buttons, text, borders or backgrounds); cards and their finishes,
  rarity colours (the Brainrot pill), holo foil and the pack foil use them. A few older chrome
  gradients remain (the current set's colour stripe, the special-reveal rays and banner); don't
  copy them;
- glows, glassy blur, or tinted "neon" shadows on app chrome (rare card reveals and finish tells use targeted edge glows);
- emoji as bullets or markers (🧠 before every score, ✨ for holo); emoji stay where they're content,
  like an achievement's icon or a share post;
- small letter-spaced uppercase headings over every section; headings are plain sentence case;
- coloured rails down the side of rounded cards, and pills for everything;
- a row of boxed "big number" tiles; four numbers on one line read faster;
- generic system fonts or Inter, and centring everything.

## Tokens

| Group | Tokens | Notes |
| --- | --- | --- |
| Surfaces | `--bg`, `--bg-elevated`, `--surface`, `--surface-2`, `--surface-3` | lighter = closer |
| Text | `--text`, `--text-muted`, `--text-subtle` | all AA on `--bg-elevated` |
| Accent | `--brand` (sticker yellow, `#ffd23f`), `--brand-strong`, `--brand-ink` (text on yellow), `--foil`, `--foil-angle` (115deg) | one yellow: `--brand` is the price sticker, the Brainrot rarity colour and the foil's second stop, so a Brainrot pull and the app's accent read as the same thing. `--foil` marks holo only (the pack's reward foil is `--pack-foil`); `--brand-gradient` is kept as an alias of the flat accent |
| Rarity | `--rarity-common` … `--rarity-brainrot`, `--rarity-brainrot-solid`, `--rarity-brainrot-glow` | never redefine locally; `-solid` is Brainrot's one colour where a gradient can't go (borders, glows, canvas) |
| Finish | `--finish-silver` … `--finish-diamond`, `--finish-*-glow`, `--misprint*` | the finish sticker and edge-glow colours |
| Type | `--font-body`, `--font-display`, `--font-logo`, `--font-mono`, `--text-xs` … `--text-3xl` | `--font-mono` for IDs and fingerprints |
| Space | `--space-1` (4 px) … `--space-7` (48 px), `--gutter` | 4 px grid |
| Shape | `--radius-sm` (4 px), `--radius-md` (6), `--radius-lg` (10), `--radius-xl` (14), `--radius-pill` | the only radii, besides `0`, `50%` and `inherit` |
| Card | `--card-aspect` (687 / 1024, the art's own shape), `--card-tall` (its inverse) | every card face and slot uses these |
| Depth | `--shadow-1` … `--shadow-3` | `--glow-brand` is `none` |
| Motion | `--dur-fast`, `--dur`, `--dur-slow`, `--dur-reveal` (450 ms), `--dur-celebrate` (1200), `--dur-loop` (3000), `--dur-spin` (900), `--ease-out`, `--ease-spring` | zero under reduced motion, except loops and spinners, which reduced motion stops outright; new CSS uses these, not raw durations |
| Breakpoints | 380 px (small phone), 720 px (dialogs), 900 px (nav in the header), 1024 px (desktop) | variables can't go in a media query, so use these widths as `min-width` (or one pixel under as `max-width`) |
| Layout | `--touch-target`, `--nav-height`, `--safe-top`, `--safe-bottom`, `--safe-left`, `--safe-right` | the page runs under the notch (`viewport-fit=cover`), so anything fixed to a screen edge pads by these; `theme-color` matches `--bg` |
| States | `--focus-ring`, `--focus-outline`, `--focus-outline-quiet`, `--opacity-disabled` | see the rules below |
| Layers | `--z-stage-fx` (5), `--z-header` (40), `--z-nav` (50), `--z-hud` (60), `--z-sheet` (100), `--z-toast` (200) | the only z-index values above 3 |

- **Motion setting.** Settings > Motion is Auto (follows the device, live) or Reduced (calm whatever the device
  says), saved with the other settings; Auto is the default and an older or unreadable value reads as Auto. Reduced
  sets `data-motion="reduced"` on `<html>` (main.tsx before the first render, App on every change) and
  `prefersReducedMotion()` in `utils/motion.ts` reads it, so scripts and framer-motion (`MotionProvider`) follow the
  same signal. Write `@media (prefers-reduced-motion: reduce)` blocks as always: the build (`scripts/reduced-motion-css.ts`)
  repeats each under `:root[data-motion="reduced"]` (through `:where()`, so a copy has the specificity of its original)
  and keeps `no-preference` blocks off while Reduced is on, so there is no second set of rules to keep in step. It stops
  the build on a query or selector it cannot mirror: a combined or nested query, or a selector led by `html` (lead it with `:root`).
  The two choices are a radio group (one Tab stop, arrow keys move the choice), like the reward pickers.
  Reduced changes presentation only: scoring, saving and proofs are untouched, and the Particles and big-pull pause settings keep their own meaning.
- **Layers.** Inside a component, stack with 1-3 under `isolation: isolate` (DOM order breaks ties).
  Anything that must clear its siblings takes a `--z-*` token. `tests/style-scan.test.ts` fails on a
  raw z-index above 3.
- **Focus.** One ring for every control: `:focus-visible` draws `--focus-ring` as a box-shadow over
  the transparent `--focus-outline`, which forced colours paint instead. No control sets its own ring
  or `outline: none`; one with its own box-shadow appends `var(--focus-shadow)`, empty until focused.
  Focus the app moves by script (next card, result, dialog) shows no ring once a mouse, pen or touch
  press, or Space or Enter, was the last input (`data-input="pointer"` or `"press"`,
  `components/ui/inputModality.ts`); Tab, arrows, Home/End, Page keys or Escape bring it back. After
  Space or Enter there is still no yellow ring (the owner doesn't want one, #529), but a control's
  focus is never invisible (WCAG 2.4.7): a `.quiet-focus` control wears a thin neutral outline,
  `--focus-outline-quiet`, set off 3 px. After a mouse, pen or touch press, and on headings and notes
  that only script focuses, nothing shows. A
  control Tab reached keeps its ring through Space or Enter (`data-ring-kept`). Covers `[tabindex=-1]` and `.quiet-focus` targets; mark such a control
  `.quiet-focus` and draw its ring with `var(--focus-shadow)`.
- **Disabled.** `--opacity-disabled` with `cursor: not-allowed` and a dashed edge (the border, or an
  inset dashed outline on a borderless button), so colour is never the only cue.
- **Size.** `.btn--sm` keeps the 44 px `--touch-target`. Text never goes under 12 px (`--text-xs`);
  a size in `vw` or `cqw` takes a `max(0.75rem, …)` floor. New CSS has no raw colour, z-index or
  duration literals.
- **Colour.** Colour literals (hex, `rgb()`/`hsl()` and the other colour functions, named colours)
  live only in `tokens.css`. Beyond the groups above it holds small families for art and effects:
  `--tint-*` (paper and ink washes for hovers and tracks), `--shade-*` and `--scrim-strong`,
  `--chip-bg` and `--chip-bg-ink` (labels over card art), `--medal-*`, `--celebrate-*`, `--foil-*`
  stops, `--seam-*` and `--pack-gold-*` (pack art), and single effects such as `--shine`, `--sheen`,
  `--glint` and `--holo-aura`. A sheet that needs a new colour adds a token first.
  `tests/style-scan.test.ts` fails on a literal anywhere else; its allowlist names each exception and
  why (today it is empty).
- **Canvas.** The share images draw on a canvas, which can't read CSS variables, so
  `src/styles/palette.ts` mirrors the colours code paints with (ink, paper, brand, chip, rarity,
  finish and foil). The same test fails if it drifts from `tokens.css`; change `tokens.css` first.
- **Radius.** 4 px for stickers, badges and chips, 6 px for buttons and inputs, 10 px for card faces,
  panels and toasts, 14 px for sheets, pill for toggles and tags. `style-scan` fails
  on any other radius; its allowlist is empty (the set ribbon's `1.6cqw` went with the ribbon, #1138).

### Contrast

WCAG ratios for text tokens on the surfaces they sit on (AA needs 4.5:1 for body text, 3:1 for
large text and UI parts).

| Text | `--bg` | `--bg-elevated` | `--surface` | `--surface-2` | `--surface-3` |
| --- | --- | --- | --- | --- | --- |
| `--text` | 16.4 | 15.5 | 14.4 | 13.1 | 11.3 |
| `--text-muted` | 8.9 | 8.4 | 7.8 | 7.1 | 6.1 |
| `--text-subtle` | 5.3 | 5.0 | 4.7 | 4.2 | 3.7 |
| `--brand` | 13.0 | 12.4 | 11.5 | 10.4 | 9.0 |
| `--danger` | 6.8 | 6.4 | 6.0 | 5.4 | 4.7 |
| `--rarity-epic` (lowest rarity) | 7.5 | 7.1 | 6.6 | 6.0 | 5.2 |

`--brand-ink` on `--brand` is 12.8 (11.0 on `--brand-strong`). Keep `--text-subtle` for large
text or hints on `--surface` and darker; on `--surface-2` and `--surface-3` it falls under 4.5:1.

## Components

- **Buttons** (`.btn`): `.btn--primary` (flat yellow background, one per screen), `.btn--secondary`
  (surface + border), `.btn--ghost` (text only), `.btn--danger` (outlined, for an irreversible answer that sits
  beside a safe primary one); `.btn--lg`, `.btn--sm`, `.btn--block`; `.icon-btn`
  for icon-only buttons, always with an `aria-label`.
- **Page** (`ui/Page.tsx`): Cards, Rankings, Profile and Settings. An `h1` with a "Close <title>"
  button (back to Open), then the screen, loaded on demand: a skeleton holds its place meanwhile
  (rows for Rankings, blocks otherwise), never a sheet, and a failed load offers Reload and Retry.
  Opened from inside the app, focus moves to the `h1`; the document title becomes "Cards - Brainrot
  TCG" and so on. Escape doesn't close a page; Back and Close do. Each view has one `h1`: the page's
  title on a page, the logo on Open (on a page the logo is a named image, not a heading). Either way its
  name is "Brainrot TCG" and the mark is hidden from assistive tech.
- **Sheet** (`ui/Sheet.tsx`): a panel over the current place. A bottom sheet on phones, a centred
  dialog from 720px. Title, optional subtitle and sticky footer, close button, Escape, focus trap,
  scroll lock, focus returns to the opener. Sheets stack (a card opened from the collection sits on
  top of it). Sizes: `sm` (the scoring guide, short notices such as an invalid link, Report a
  problem), `md` (one pull, share previews, the pack behind an achievement), `lg` (shared profiles,
  pack shelf), `full` (full-viewport variant, unused for now). The `bare` prop drops the panel for a
  single big card (the card viewer), which also closes on a tap on its empty space or the backdrop,
  never on the card or its text (a press must start and end there, so selecting the text never
  closes it).
- **Tabs** (`ui/Tabs.tsx`): text with a yellow underline, like binder dividers, when one page holds
  several lists, so only one shows at a time. Arrow keys move between tabs.
- **Set code** (`.set-code`, `setCode()`): a set's initials in its colour, next to its name in rows.
- **Verified label** (`.pull-viewer-badge`): a bordered, condensed caps strip with a cert number
  (player ID and ticket), like the label on a graded card.
- **Rows**: lists are rows (thumbnail, two lines of text, a value on the right, a chevron when it
  opens something), not cards in a grid. Sound & display uses grouped rows with `.switch` toggles.
- **App nav** (`ui/AppNav.tsx`): Open, Cards, Rankings and Profile, each an icon plus a label, the
  current one marked `aria-current="page"`. A fixed bottom bar on phones (under 900px, with
  safe-area padding) and part of the header from 900px, where the logo scales from 36px to 52px
  (by about 1060px, all in rem so a larger root font only moves the ramp) so it never runs into the tabs; 44px targets. It stays hidden for a new
  player until their first pack is saved (#222) and while a pack is open. Someone who already knows the
  game can skip that: Settings → Sound & display → "Show every page" (off by default, kept in the
  settings and the save file) shows the tabs and the pack picker at once, so no page or feature is
  gated behind a first pack. Once a pack or a card is saved the pages show on their own and Settings
  leaves the switch out (the stored choice is kept). The header's gear
  ("Settings") opens the Settings page: Sound & display, Save & backup, Help (Card guide, What's new,
  Report a problem). On a phone (899 px or less) the wordmark sits flush at the left gutter and the gear at the
  right edge, with the space between them (#803). On a phone the achievement toast lies over the header's left, so the
  gear must stay at the right edge, wherever the text size wraps it; before, the gear sat just after a
  wordmark set in from the left. A wide screen's header is unchanged. `visual-baselines` first-pack-narrow.png shows it.
- **Profile** (`profile/ProfilePage.tsx`), top to bottom: the name and Player ID once, with "Edit
  name" opening the field in place (Enter saves, Escape cancels and returns focus to the button);
  Best pack and Best card (`profile/BestHighlights.tsx`, #680), each verified on its own by opening
  its one pack again from its ticket: "Checking…", then the engine's cards with a green "Verified"
  mark, or a short reason it can't be checked, or "Couldn't check" with "Try again" (a ticket that
  opens to other cards says so and offers no retry). Stored cards and scores are never shown as
  verified, and Verified covers that pack only: the level and totals stay this device's progress, as
  the footnote under them says. Best pack shares through its pull proof, Best card opens the card
  viewer; level and stats (your own profile drops the best-score stat and Best pulls, which would
  repeat them; a shared profile keeps both); the collection score and sets; Personal records
  (`profile/RecordBook.tsx`, #1287: Most holos in a pack, Most packs in a day, Longest Brainrot drought
  broken, then Best pack by set under an `h3`; each shows its value with "previous [n] · [date]", or "Not
  set yet" with the value to beat while only a first value stands, from `recordBook` in
  `src/game/personalRecords.ts`: own key, one record per ticket, a strict beat sets a record and a tie keeps
  the earlier one, days are the device's calendar days; the card-read records say "Counting…" while saved
  packs load); Achievements (`#achievements`, the
  three newest with "Show all achievements" folded below; achievement toasts link here and open it);
  "Card back and foil" (`#rewards`, a closed `<details>` whose summary counts what is unlocked;
  level-up toasts open it); All packs (a pack that set an all-time best when it opened keeps a solid
  medal on its row, a best in its set an outlined one, `packMedals`); then a one-line "Saved in this browser · Back up" footnote.
  The name and Player ID stay visible. Best pack and card; level, stats and collection; Personal
  records; Achievements; Card back and foil; All packs; Best cards; and any legacy best pack each
  sit behind an independent, initially closed section header. Headers use full-width native
  disclosures with chevrons, like the collection's set toggles. Closing a section preserves its
  contents and ongoing reads. Achievement and reward navigation requests open their target again,
  including the full achievements list. Reward availability and the pack count stay in their headers
  (Achievements' count leaves its header while open, since the body states it). A save, trust or
  privacy notice is never left in a closed section: when one applies (the saved packs couldn't be
  read; the profile link couldn't be made; partial totals; re-opening stopped; Best cards that couldn't
  be loaded; a Best pack or Best card check that failed) its section opens, and the notice is announced
  once. A failed read of the saved packs opens Level alone, with the one alert and its retry; Card back
  and foil stays closed and says so in its header. While a section is open its body states the notice, so
  its header shows no note (not even the usual one); once the player closes it, the header says what, in
  the warning colour. On a narrow screen the header's note wraps under the title and the chevron stays at
  the right edge beside it. A new player's "Open your first pack"
  sits on the page outside any section, and Best pack and card has no header until there is something to show.
  Sections share one left edge with a quiet separator. Its shareable image is the "Profile
  card"; "Player ID" stays the name of the key's fingerprint, as on proofs. Leaving Profile saves a
  changed name, unless saving that same name just failed.
- **Rankings** (`pages/HallOfFamePage.tsx`): tabs Today (the default) and All-time, 20 rows at a
  time. Today ranks the best 50 pulls filed on the current UTC day, the same day for everyone, plus
  just-submitted ones not filed yet. It resets at 00:00 UTC (the note gives that time in the
  player's own clock) and rolls over while the page is open. On an empty day it says "No pulls filed
  today yet", shows up to 3 of yesterday's best and how to submit. All-time is the published top 100
  by Brainrot Score. Rows aren't re-checked on the page: each links to its pull, which re-derives it.
  Each row's muted set line ends with where it was submitted from, "via relay" or "via GitHub"
  (nothing when unknown; never a login, so it is text, not a link inside the row's link).
  A quiet "Where it started" button below the lists opens the hackathon legends (screenshots from
  before pulls were verifiable, so unranked) in a sheet. World firsts are no longer published.
  Above it, a muted "Lists last updated" line gives the published rankings' own build time in UTC
  (hidden when `rankings.json` can't be read). A "Past days" button beside "Where it started" opens a
  sheet with Month and Day pickers over each closed UTC day's top 10; it opens on the newest day of
  the newest month that has one, each row links to its GitHub issue, and a missing archive is a quiet
  note.
  A closed "How Rankings work" disclosure sits above the lists in every state (loading, failed,
  feed unavailable, empty, populated, both tabs): who qualifies, that nothing is filed
  automatically, where Submit appears and why it can be missing, and that submitting is not a rank.
  Where Submit is missing because a pull doesn't qualify or qualifies but is below the lowest
  listed score (#1072), the results screen and the share sheet say so in one sentence made from the same
  rule text (`ui/rankingsRule.ts`) and name "How Rankings work", which is a button (`link-btn
  link-btn--inline`: the sentence's own size, with a 44 px hit area around the words that never overlaps
  the control beside or below it) that opens Rankings with that section open and in view (the app's
  section request, id `how-rankings-work`; focus lands on its summary). When the list is unavailable,
  neutral wording ("Qualifies for Rankings") offers Submit without claiming a rank. The share sheet
  closes first; the results screen stays mounted under the page, as for any page, and Close returns to
  it. Both surfaces say "Rankings", and "Hall of Fame" appears only in the disclosure's "other screens call
  this the Hall of Fame".
- **Collection eras** (`collection/CollectionBrowser.tsx`): each started era's header is a button
  inside its heading (name, era, owned count, chevron) that shows or hides its grid. The page always
  opens the era you open packs from (else the newest started one), then the other started eras newest
  first while they fit 24 pockets, and collapses the rest. A collapsed grid is unmounted, not hidden,
  so a big collection stays cheap to open (#344).
  **Search and filters** (#756): above the eras, a search box by card name, a Sort select (Set order,
  Rarity, Count, Points; labeled visibly so "Rarity" does not read as a second filter, sorting pockets
  within each era), a Show select (All, Owned, Not found yet), rarity and finish selects, and a Holo only
  toggle button (`aria-pressed`), all 44px high and wrapping, so they fit 320px and 200% text. The rules
  are pure, in `game/collectionFilter.ts`; ownership comes from the same map the tiles use. Filters only
  narrow which pockets show: collector numbers, era counts and the score line stay the unfiltered ones,
  and an archived or draft era still shows only owned cards, so Not found yet never reveals its cards.
  While filtering, the opening budget above applies to the matching pockets (the recent era, then
  newest first while 24 fit; a header you toggle keeps its choice until Clear filters), eras with no
  match hide, and one polite status line says "Showing N cards" (accurately counting matching pockets
  inside open eras) or, when nothing matches, "No cards match the active filters." plus a hint to try
  fewer filters. One Clear filters button sits in the control row while anything is filtered and returns
  focus to the search box. When the filters alone decide the result, that status line carries the reason
  instead, so the live region announces it once: "You haven't found any cards yet." (Show Owned with
  nothing owned), "You've found every card." (Show Not found yet with every card found), or "No cards
  match the active filters." followed by why (e.g. Not found yet with Holo only: "Cards not found yet
  cannot be holo."). Not-started eras stay one-line rows, listed when they match.
- **Toasts** (`achievements/AchievementToasts.tsx`): auto-dismiss after 5 s (6 s for a grouped toast); hovering
  a toast, or focusing it from the keyboard (`:focus-visible`; a tap leaves focus on it, which must not hold it
  for good), holds it, and it gets its full time again when the pointer or focus leaves. A swipe up or
  sideways follows the finger and sends it away (a press that travels 16 px or less is still a tap, a
  swipe that stops short springs back); Escape on the focused toast does the same without opening it. With
  reduced motion it only fades, wherever it is sent. A visible X at its right edge (a 44 px square, named
  "Dismiss") only sends it away, so a player who does not want to open what it names has a plain way to be
  rid of it; the rest of the toast, the body, opens what it is about (achievements, Profile rewards, Cards or
  What's new) and dismisses it. The toast's code and styles are fetched when the first
  toast is due (a new player sees none before a first pack is saved), so the first screen carries neither; its
  live region is on the page from the start. A toast never takes room: the page is laid out the same
  with a toast up, after one and with none, so the pack's size and place never depend on one (#803). On a
  phone (899 px wide or less) it lies over the header, bottom-aligned, from the left gutter to the Settings
  button (the header puts Settings at the right edge), so it covers no set step, pack, guide link or tab; the
  kicker is one line, a level-up's line is clamped to one line, and the full text is still the button's name.
  On a wide screen (900 px and up) it is anchored at the top right on every screen, so it never jumps between
  corners, and it is fitted so that it covers no control (the owner's call, 2026-10-29). On the pack's summary it
  hangs under the header at the right (nothing the player can press is in that strip). The home screen has no
  free strip: the header row holds the wordmark, the tabs and Settings, the set picker sits right under it and
  the pack fills the middle. So there the toast takes the free column at the right of the pack, below the
  set picker's row (5.25rem under the header, which clears the picker at normal and doubled text), and is
  narrowed to that column: its left edge stays clear of the pack, whose width is the smaller of 80vw and what
  the stage's height gives it, estimated from the window a little on the large side (`Toasts.css`). It is
  held between `--toast-floor` (7.5rem, in tokens.css) and 24rem; narrower than 15rem it stacks, the icon and X on one row
  and the text under them, with the title clamped to two lines (the full text is still the button's name). The
  same rule holds for every toast in the queue, the What's new one included.
  A square or portrait window has no such column, since the pack takes 80% of the width. The toast could go nowhere
  else on the home screen (the strip beside the picker row is under 60 px wide at 900 px, and the header row is full),
  so the pack gives way instead: from 900 px up its width is also capped at the window less two toast floors, gutters
  and gaps (`--pack-cap`, PackOpener.css), which leaves the toast its floor at the right at every size. The cap
  changes nothing where a column already exists (windows about 1.2 times wider than tall, at normal text, and every
  size checked at 1366x768 and up); it trims the pack in 1024x900 (730 to 655 px wide), 900x1200 (720 to 572),
  1280x1200 and 1080x1920, and at doubled text on a 900 px wide window (323 to 300 at 900x700).
  A short window has the least room: at doubled text the header alone is 168 px, and the set picker, the pack,
  the Change pack row and the Card guide row (with the next-goal chip) fill the rest, so the whole toast (173 to
  212 px tall) would reach the Change pack row, the chip and the guide link in windows under about 660 px
  tall (900x500, 1280x550, 1280x570, 900x600). So in a window under 21rem tall (the app's height in rem, from
  900 px wide up: 672 px at doubled text, 336 px at normal text, where it never applies) the toast is compact: one
  44 px line of its kicker ("8 unlocked", "Level up") and the X, with no icon, and it starts 4.5rem
  under the header, just under the set picker. The word "achievements", the title and a level-up's line are
  clipped, not removed, so the button's name still has all of it. It is a rule on the window's height in rem (a
  size container, the toast's frame, as wide as the toast and as tall as the window, fixed to the window's top right on every
  wide `.app` outside pack focus mode, `Toasts.css`, not the home screen alone) and not a px media query, so it follows the text size
  wherever the page sets it, and does not clamp where there is room (normal text keeps the whole toast in
  900x500, and doubled text in 900x680 and up). With it, the toast covers no control at all from 900x480 up at
  doubled text (the least clearance is 10 px, to the set picker and the Change pack row), at 100%, 150% and
  175%, and it still covers none of the pack, the set picker, the tabs, Settings and the wordmark. One bound
  remains, and it is not the same at every width: below about 470 px tall at doubled text from 900 to 1100 px
  wide (the pack is then under 20 px wide), and below about 475 px tall at 1200 px wide, the Change pack row is
  under the toast's left end (900x460: 123x10 px; 1200x440: 134x38 px); from 1280 px wide it holds to about
  430 px tall, below which the Card guide link and the chip are. There is no room left there for any 44 px toast
  above those rows (the stage is the window less 168 px of header, 109 px of set picker and 120 px of rows).
  The window can be resized with a toast up, and the toast is then the one a fresh load at that size
  gives, however the window got there: that frame is the only container the toast's width and height rules
  read, because a rule under two nested containers that reads the outer one is not re-evaluated by
  Chromium when only the outer one's size changes (`toast-resize.spec.ts`).
  A banner above the header takes room from that stage (the toast is placed from the header, but the rows
  keep their place at the foot of the window). The staging note, a line or three of fixed text (up to 3.5rem), is
  allowed for: with it the toast is compact under 25rem (800 px at doubled text), and clear down to about 590 px
  tall at 900 px wide (560 at 1280). The save warning (the kept-aside recovery note, "couldn't be saved", a
  stale tab) is up to 18rem tall and its height is not known, so on a wide screen every toast waits behind it,
  as the news toast always did, instead of covering its buttons or the rows beneath: they stay queued, none is
  lost, and they come in one after another once the warning is gone (Hide note, or the problem fixed); until
  then the Profile page still lists any achievement. A phone's toast lies over the header and shows as before.
  Otherwise nothing is hidden to make room: the toast has an X and goes in 5 to 6 s. It is at least 44 px tall at every size, so a thumb can hit it. A card close-up, any other sheet or page, and a pack being torn and revealed
  hold the toasts until they clear, and a toast the player had 1.5 s to see is let go then, not shown again in
  full. In pack focus mode (a phone, 899 px wide or less, or a screen 520 px tall or less) it overlays beside the pack's X, at the
  right, in the top bar's row (#1384). Under the X it covered the summary's score, combo or Rankings line, because the
  headline is centred in the screen and rises when a big pull's score wraps. It is held by `toast-summary.spec.ts`, which
  measures that no toast overlaps the score heading, the combo line, the Rankings line or the X at 393x727, 405x720 and
  320x568 with a wrapped score, and at 568x320 (and that the kicker and title keep a readable width), and `toast-clearance.spec.ts`, which keeps it off the X. A short screen's tight padding stays.
  `tests/browser/toast-home.spec.ts` checks every home control (the pack, the set picker, the tabs, Settings, the
  wordmark, the guide link and the next-goal chip) at 360, 390, 640x360, 844x390, 900x700, 1024x768,
  1280x800, 1440x900 and 1920x1080, the square and portrait windows 1024x1000, 900x1200, 1280x1200 and 1080x1920,
  and the short windows 900x480, 900x500, 1280x550, 1280x570, 900x590, 900x600, 900x650 and 900x680, at 200% text at
  360 and on every wide size (every control on the screen, whatever it is, must be clear of the toast, and the
  window under 672 px tall must get the compact toast, and the kicker is whole), that the toast takes no room from the
  pack or any control, with a banner above the header at 900x700, 900x800, 1024x768 and 1280x700 at 200%, 900x600
  at 175% and 900x500 at 150% (the save warning: no toast until Hide note, then each one clear and inside the
  window; the staging note, put in as the app renders it, as there is no staging here: clear and inside),
  the pack's summary on every
  wide screen at normal and doubled text, that nothing moves as the toast goes, the turn to landscape, and the sheet hold.
  `tests/browser/toast-touch.spec.ts` checks the tap, the X, the swipe, the seen toast, the pack hold, the reduced
  motion fade, and the 44 px target, a tap and what the toast covers on the home screen and the summary at
  five phone sizes, in touch emulation.
- **What's new** (`pages/NewsPage.tsx`, `#/news`, `src/content/news.json`): a public, deferred page that
  lists every entry newest first, each with its date, a tag, its title, the whole summary and an optional
  link (opened in a new tab and named as such). It works for a first-time visitor with no save and is
  reached from the news toast, from Settings, Help ("What's new") or by its address. The page says what a
  player sees, never an API path (those live in `docs/API.md`). It fits 320px and 200% text, its close and
  link are 44 px targets, and nothing in it moves. The latest unread entry also arrives once as a toast in
  the same queue as achievements and level-ups (kicker "What's new", the Newspaper icon). Only a pack being
  put away in this visit asks for it: not on a page load, not on a route change, never before a first pack
  is saved, never while a pack is torn, revealed or on its summary. It is queued behind the pack's own
  toasts so only one is up at a time, and a toast that has not been shown when the next pack starts leaves
  the queue and comes back after that pack is put away. It also waits while a save warning or recovery
  note is showing (it would sit over the banner and its buttons) and comes in once that is gone. Tapping it
  opens the page; its X, a timeout and opening the page all read the entry. Read state is the one
  `DISMISSED_NEWS` key, as the old chip kept it (opening `#/news` writes it too, even for a first-time
  visitor with no save); when storage refuses the write, the entry stays read for the rest of the visit. On a
  wide screen it is placed like every toast (top right, covering no control, see Toasts).
  `tests/browser/news-toast.spec.ts`
  checks the toast over phone sizes and 200% text, the wide screen, the page, the quota failure and the
  ordering.
- **Chips and badges**: era chips in the picker; rarity badges show name, colour and points.
- **Empty states**: one icon, one sentence that says what to do next.
- **Crash screen** (`ui/AppErrorBoundary.tsx`): if a render throws, a plain page with a Reload
  button (never an automatic reload) and a collapsed, copyable bug report built from the same
  allowlist as the Report a problem sheet. It shows no error text and touches no save data.
- **Selection and drag**: controls (`button`, `[role="button"]`), the pack stage, the card reveal and
  cards take no text selection, so rapid taps never highlight labels; game images set
  `draggable="false"`. Inputs, textareas, links, the pack summary, error hints, report text and
  player IDs stay selectable. Deliberate exceptions: the share preview image and the Hall of Fame
  legend image stay draggable (they are content a player may save), and only cards suppress the
  context menu. Never disable selection or context menus globally. `tests/browser/selection-drag.spec.ts`
  guards this.

## Checking a change

Run the app, then capture every screen at 360×740, 375×667, 390×844, 1280×800 and 1440×900 (a
Playwright script that opens a pack, every page and every sheet is the quickest way). Look for
overlap, cut-off text and anything that needs a mouse. Keyboard through it: Tab reaches everything,
Escape closes the top sheet, and Back walks the pages and packs in the order they were opened
(`tests/browser/pages.spec.ts`). Tab through once more with forced colours emulated (DevTools >
Rendering): every stop still shows an outline (`tests/browser/forced-colors-focus.spec.ts`).

## Local Best cards contract (#337)

Slice 1 (the selector, storage and save coverage, in `src/game/bestCards.ts`) and the Profile list
(slice 2) have shipped. A short list of individual card instances, headed **Best cards** and capped at 10
(`BEST_CARDS_CAP`), sits on the Profile page under the **All packs** list (its Newest /
Best / Hall of Fame tabs), with no extra primary destination or global board. Ranking uses each
card's own `cardPoints` in its original set version, before the pack combo multiplier, with
finish/holo/misprint kept together. Distinct slots may both qualify; offering a pack again never
duplicates an instance.

The instance key is `(full public key, set id, set version, nonce, zero-based slot)`: the full
64-hex `publicKeyHex` and the slot in engine pack order, not reveal order. Pack history
(`brainrot-history-v1`) and the pack cache store only the first 16 hex characters of the key
(`KEY_PREFIX` in `src/game/history.ts`, `keyOf` in `src/game/packStore.ts`), so the full key comes
from the player or the opened pack, never from history. Equal points go to the lower nonce (as
profile highlights do, `src/engine/profile.ts`), then the higher slot (as shipped best-card picks
do; see the pull headline rule below), never `openedAt`, which the local Best tab uses for pack
ties. A nonce recorded under two set assignments is awarded once, to the first-opened assignment
(`firstOpened` in `src/game/history.ts`, the rule profiles use), across history, the stored list
and new packs. Lists are namespaced by full key; switching or importing an identity never merges
its winners with another key's. Local timestamps and short fingerprints are not tie or identity data.

Storage (`brainrot-best-cards-v1`): `{ [full key]: { w, b } }`. Each winner in `b` is a reference
`{ s, v, n, i, t }` (set, version, nonce, slot, opened time) plus an optional cached card code `c`;
the reference alone rebuilds the card with the engine (`derivePack`), so it doesn't depend on
history trimming (which drops cached cards, then the oldest packs) or the pack cache. `w` is the
weighed mark: `b` is the exact top 10 of a set of packs that holds every ticket below `w`. Opening
the next ticket in order moves `w` past it; a sync from history (`syncMyBestCards`) moves it past
every recoverable ticket; a lost assignment, a cached card that disagrees with its ticket, or more
than 10 winners awaiting a rebuild resets it to 0. The list is **complete** only when `w` reaches the
tickets used and every winner is scored; otherwise it is the best among recoverable pulls, not a
certified best-ever. Cached codes, points and images are discardable: `rebuildBestCards` re-derives
winners without one (or all, with `all`), offers each pack whole, and keeps winners whose pack
fails to rebuild, counting them for a retry. An unreadable or invalid store is never overwritten;
a refused write (quota) keeps the stored winners, holds the new list in memory as **unsaved**, and
is retried by the next merge. The list is the save field `bestCards`: exported, validated on import,
and cleared by a different player's import, so a fresh browser rebuilds it from references alone.
The separate profile ledger and achievement evidence (#241/#323) are untouched.

| Case | Required result | Covered by (`src/game/bestCards.test.ts`) |
| --- | --- | --- |
| A 40M-point card's parent pack is trimmed from history | Card remains reconstructible from its reference | keeps a winner rebuildable after the history drops its pack and the cached card |
| Reimported pack; equal cards in two slots | No duplicate instance; both slots eligible, higher slot first | never lists an instance twice when a pack is offered again |
| Later version changes rarity/modifiers | Original version determines points and exact appearance | scores each winner by its own set version |
| Missing cache / failed save | Rebuild with retry; preserve prior winners and report unsaved state | keeps a winner rebuildable…; keeps the stored winners when a save fails |
| Legacy history already missing | Best among recoverable pulls, not certified best-ever | lists the best among recoverable packs until every used ticket is weighed |

The same file covers quota errors, never overwriting broken storage, identity isolation (keys
sharing the history prefix included), double-spent tickets, and an export/import round trip into a
fresh browser; `src/game/pulls.test.ts` covers recording on open. An external different-key proof
is a viewed shared pull, not an owned opening. Public proof/generator formats are unchanged.

**The Profile list** (`BestCardsSection`) shows only your own device's list, for the current full key. Each
row is a button: card name, set code, version words ("Plain" when none), ticket and points. It opens the
card viewer with the shipped Share card action for that exact version, and focus returns to the row when
the viewer closes. Rows are `quiet-focus` like the summary cards: no ring after a click, Space or Enter,
the ring back after Tab, an arrow or Escape. With no packs there is no section; with packs but no winners,
one line says none are here yet. When the list isn't **complete** a note says it is the best among the
packs saved on this device. Winners without a cached card are rebuilt once per key as the page loads. Old
saves with no list render the empty line. The Best pulls rows and the All packs rows are one component
(`PullRow`), so both show the Hall of Fame trophy, and your own profile shows the Submitted badge on both.

**Not shipped:** View original pack on a row, Share pack on pack detail (#185), and a visible state for an
**unsaved** list. Listed proofs establish those instances, not complete lifetime totals or the absence of a
stronger undeclared pull. The rest of the acceptance matrix (interruption and UI states) remains in #337.

## Pull headline rule (#339)

**Shipped** on the results screen, owned and public pack detail (`PackCardViewer`, so profile packs
and shared pulls) and card detail. A consistent pack headline, not a dominance threshold:
**Pack total: [score]**, then **[true combo] ×[multiplier]**. No surface shows a standout line: the
engine's standout only picks previews; the summary and a reopened profile pack show cards in reveal
order (best last), shared pulls in engine order. Card surfaces lead with
identity/modifiers and Card points, which exclude the pack multiplier. The standout is the maximum
original-version `cardPoints`; on ties take the **higher** slot (the last of the tied cards in engine
pack order). That is the shipped best-card rule: `revealOrder`
(`src/game/reveal.ts`) sorts by `cardPoints` ascending and keeps pack order on ties, and `previewOf`
(`src/game/previewLinks.ts`, called from `previewFor` in `src/game/pulls.ts`) takes its last card
when nothing matches. Reuse scoring, not cached collection counters. No Matches stays visible because
it explains the formula, not pull excitement. The one exception is a shared pull (#639): its title already
names a real combo, so `PackCardViewer` drops the headline there (`titled`), and only when the multiplier is
above 1; a No Matches pull keeps its line.

(Superseded by #898: "combo with its odds" and "a swipe or Open pack away" in the next section go when their slices land. The 1-in-N line is gone, #778: no surface shows the chance.) On the results screen the heading is only **[score] Brainrot Score**, then one line **[combo] ×[multiplier]**. A pack that strictly beats the player's best before it (all sets, their own key, one record per ticket; a first pack or a tie is no record, #1287) leads the heading with a small **NEW BEST** line (a solid medal: all-time) and adds **previous best [score] · +[n]%** under the combo (the **· +[n]%** only when it rounds to 1% or more), both static and known at the first paint (`src/game/personalRecords.ts`). A pack that doesn't beat that but strictly beats the player's earlier packs in its own set leads instead with **Best in [set]** (an outlined medal, one line: a long set name is cut short on screen) and **previous set best [score] · +[n]%**; a pack that is the player's #2 or #3 so far (an earlier equal score ranks above; it needs at least 2 earlier packs and must beat one of them) gets one quiet line, **your #2 pack ever**, under the combo and nothing in the heading. A pack whose ticket the profile admits another set's record of is no record. Then the Rankings line: Submit when the pull qualifies and would make the list, or the one-sentence reason there is none when it doesn't qualify (#1004) or qualifies but is below the lowest listed score (#1072). If the list is unavailable, neutral wording ('Qualifies for Rankings') offers Submit without claiming a rank. The line keeps its reserved height so cards below never move. The Card guide (one tap, no fold) has
points per rarity, the holo, finish and misprint bonuses, the combo multipliers (with a note that a combo counts copies of the same card, and worked
examples), and Score = card points added up × combo multiplier. There is no per-pack breakdown.

### One-screen summary rule (#339)

After the last card everything that matters fits one phone screen (checked at 390x844 and 360x740,
no horizontal scroll): the headline (score and combo with its odds on one line each; for a new
personal best, the **NEW BEST** line above the score and the previous-best line under the combo, or the same
two lines for a set best, or one rank line for a #2 or #3 pack; then the
Rankings line: a Submit when it would make the list, neutral 'Qualifies for Rankings' when the list is unavailable, or one muted sentence saying why there is none ("Rankings take a Full House or better, or a Brainrot Score of N+", or "Qualifies, but is below the lowest listed score", #1072), which can wrap to three
lines at 360 and 390; the line keeps its reserved height so cards below never move), the card hint (**Select a card to view**, worded for any input) and the **Card guide** link, the five cards in one
compact row (each a button that opens the card up close, with a ⤢ corner, in reveal order, best last; a card is
shared from its up-close view, never from a Share under each tile; new and special cards carry the tile's own New sticker and modifier label, never a line of text), then the
actions: **Open {set name} again** primary (it returns to the packs screen, where the next sealed pack waits; opening it is a swipe or Open pack away), **Share** secondary, stuck to the bottom of the summary's
scroller above the safe area. When another pack exists, a quiet **Try another pack** line (a 44px
target with up to two wrapper thumbnails; the Packs sheet opens from it) sits between the cards and the
stuck actions, so the primary stays last and lowest. When the two actions wrap on a phone, each fills its
own row (Share above the primary), never a small Share orphaned above a wide primary. On a short phone (up to 480px wide and 700px tall) a summary that shows **Try another pack** adds 3rem above the
headline (room left from when the toast hung under the X; it now sits beside it, #1384); with one set the summary is unchanged. The cards are the last content: only the actions sit below them,
nothing sits below the actions, and at default text a 5-card pack needs no scroll at 390x844. No XP
or level here: level-ups toast and progress lives on Profile. Keyboard focus is scrolled clear of
the stuck actions, whose faded strip passes taps through. Focus starts on the heading.

Arithmetic presentation fixtures below are not claimed mined proofs. Different letters are
separate card ids; names and modifiers must come from actual reconstruction in implementation.

| Fixture | Pack total / combo | Standout |
| --- | --- | --- |
| Common Diamond Holo Misprint A40M; B20 C35 D70 E200 | 40,000,325 / No Matches ×1 | A · 40,000,000 |
| A40M A10 B20 B20 C35 | 400,000,850 / Two Pair ×10 | Slot 0 A · 40,000,000, not 400M |
| Five common A10 | 500,000 / 5 of a Kind ×10,000 | Slot 4 A · 10 |
| A35 B35 C10 D20 E10 | 110 / No Matches ×1 | Slot 1 B wins the tie |
| A10 B20 C35 D70 E200 | 335 / No Matches ×1 | E · 200 |
| Historical version | Its reconstructed total/combo | No later rarity/modifier assumptions |

`packHeadline` (`src/engine/headline.ts`) returns structured total/combo/standout fields from
`scorePack`, without a second scorer; `PackHeadline` (`src/components/pack/PackHeadline.tsx`) renders
them. Results and owned/public pack detail show the total and combo above cards, and on results the total
is the focused heading; card detail shows Card points. **Not shipped yet:** personal/global pack rows
show total and combo, opening that detail. Card rows/detail show card identity/points
and labeled original-pack context. Exact-pull captions/posters use the same fields and proof link.
Static previews cannot read proof fragments: keep generic hand/card descriptions, stable paths and
old images; do not imply they depict exact modifiers or regenerate history solely for new titles.

At narrow/short widths, wrap long lines and keep actions reachable. Compact 40M formatting needs
exact accessible points and full details; rankings use exact values (shipped surfaces show exact
values). Scoring, generators, selectors, public proof URLs and animations do not change. Pack rows,
card-row original-pack context and exact-pull captions and posters remain in #339. Figma authoring (#312) remains deferred.
