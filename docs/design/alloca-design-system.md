# Alloca design system — Tactile allocation ledger

Direction: Neutral editorial layout, with the material detail of an industrial allocation record.  
Motion personality: **Swiss precise** for controls and diagrams; a slower, deliberate arrival for the hero.  
Signature moment: A permission inlay seats into a numbered reservation pass, and a single inventory slot is held.  
Supporting layer: Lines indicate actual connections; inventory, form and evidence states turn on clear labels rather than decoration.  
Stack: SVG and CSS first; choose an animation library only for interactions that cannot be expressed cleanly with those tools.

This is the direction implemented in the local web application. The [Alloca blueprint](../product/Alloca-project-blueprint.md) governs behaviour and the [reference audit](agentmail-reference-audit.md) governs the comparison. The AgentMail reference is specific to **layout rhythm, type, material detail, and craft**. It supplies no Alloca copy, logos, fonts, or artwork.

## Brand and compositions

- The wordmark is `Alloca`, sentence case with no slash. Design the mark as an open registration bracket surrounding one allocated cell. The opening implies a bounded grant, not an inbox, lock, wallet or network logo. It must work at 16 px as a single-colour shape. Pair it with the wordmark before using it alone.
- The physical idiom is a **machined pass and an inventory register**: fitted plates, embossed edges, serial text, material swatches, and one permission inlay. Avoid postal graphics, chains of locks, token coins, gradients for atmosphere, and generic 3D shapes.
- Borrow the reference's editorial split: text and controls sit on a consistent rail, the art spans underneath, and its most detailed area sits in deliberate negative space. On the landing page, alternate between open compositions, one framed diagram, and one dense but legible code/workflow area. Do not convert the page into a grid of identical cards.
- The four app surfaces use the same type, borders, icon weight, and language; flows lead with the screen's primary task. For example, the Studio leads with real inventory and the next merchant action, not a duplicated marketing hero.

## Colour and semantic states

| Token | Value | Role |
|---|---:|---|
| `canvas` | `#111010` | Default page background, grid recesses |
| `inset` | `#151515` | Nested panels, code background |
| `surface` | `#1F1E1E` | Toolbars, elevated panels, panels with data |
| `raised` | `#2A2928` | Material on the pass, selected neutral row and deep panel layering |
| `line` | `#373636` | Decorative rules and frame lines only; not the only edge of a usable control |
| `control-line` | `#6D6A65` | Control boundary on `surface` and darker; at least 3.09:1 on `surface` |
| `text` | `#F4F3EF` | Headings, body and essential values |
| `text-secondary` | `#CFCFCB` | Default prose and explanations |
| `text-muted` | `#A9A9A9` | Annotations, secondary labels; 7.08:1 on `surface` |
| `accent` | `#298DFF` | Primary CTA, active hold, focus on dark, verified connection line |
| `accent-ink` | `#06101A` | Text on blue; 5.79:1. Do not use a white small label on this fill (2.98:1). |
| `accent-text` | `#9AC9FF` | Links and coloured status text on dark; use a dark ring or double outline on pale surfaces |
| `attention` | `#EFBE7D` | Expired, awaiting cleanup; review required |
| `error` | `#FF9A8E` | Rejected attempt, signing or chain error. No decorative use. |
| `paper` | `#E9E8E1` | Limited to the end panel and select instructional material; use dark ink (15.46:1 against `canvas`) |

Use accessible names and icons/shapes as well as colour. Available = outline; held = square with blue bracket; sold = filled neutral square with a tick; expired pending cleanup = broken outline with clock; rejected = slash and the stated reason. A rejected attempt is **not** an inventory cell or a release. A released row records evidence; the returned physical slot goes back to available only after the release is verified. A permission can be revoked or exhausted without automatically cancelling an existing hold.

## Typography

**Self-hosted:** **Funnel Sans** (400–700) for display, prose and interface text and **JetBrains Mono** (400–600) for technical labels, IDs and code. Funnel Sans is the actual live reference's first fallback for Aeonik Soft Pro; it is not the proprietary face or a metrically identical substitute. The official Latin WOFF2 subsets and SIL OFL notices are in `src/app/fonts/`. No font file was sourced from AgentMail. See the [font evidence](agentmail-reference-audit.md#typography-and-licensing).

| Role | 1440 px target | 390 px target | Notes |
|---|---|---|---|
| Hero | 56–60 / 0.99, 400 | 38–41 / 1.02, 400 | Roughly `-0.02em` starting track; use the sentence's natural pauses, not coloured words |
| Section title | 40–44 / 1.08, 400 | 30–34 / 1.10, 400 | Aim for 2–3 composed lines. A trust section can be quieter than the hero. |
| Panel title | 24–30 / 1.15, 400–500 | 22–26 / 1.15, 400–500 | Feature stage and draw attention to state, not volume. |
| App heading / row title | 27–32 / 1.15; 16 / 1.40 | 25–29 / 1.15; 16 / 1.40 | Use 500 for a small headline or control, not for every label. |
| Paragraph | 16–18 / 1.45, 400 | 16 / 1.45, 400 | Aim for 46–66 characters in explanatory blocks. Status help must be concise. |
| Controls and navigation | 14–15 / 1.30, 500 | 15–16 / 1.30, 500 | Use compact visible labels and a comfortable target area. |
| Technical label / code | 12–13 / 1.45; code 13 / 1.60 | 12–13 / 1.45; code 13 / 1.60 | Keep IDs tabular and copyable; visible shortened ID with complete name for assistive tech and copy. |

Use small caps sparingly (registry/chain IDs and diagram labels). Use numbers as the structural language of a real sequence, never as repeated decoration. Begin with two local font families, Latin or project-required subsets, no font-preload of unrelated families. Check fallback metrics and text zoom before finalising files or loading rules.

## Layout, surfaces and controls

- **Rails:** cap the marketing content at 1280 px. At 1440, start with about 104–120 px outer gutters; on wide screens centre the rails while allowing only the scene or contrast band to run full width. At 1024 start with 40–56 px gutters; at 768 use 28–32 px; at 390 use 20 px. Use 12 columns wide, six mid-width and four narrow, switching on actual content width.
- **Rhythm:** space steps `4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 120, 144`. Major narrative breaks start at 96–120 px wide, 52–72 px mobile, with deliberate smaller joins between paired sections like use cases and proof. App gutters 20–32 px and section padding 20–24 px. Prefer one continuous surface to nested cards for tab content.
- **Frames:** 4–6 px for inputs and buttons, 6–10 px for UI panels, 10–14 px for the hero pass itself. Artwork grid uses square cells and precise straight lines. Hairlines may be faint in decoration; form borders, selected states, link text and focus must be unmistakable.
- **Actions:** blue fill + dark text for one primary choice; neutral outlined secondary; quiet tertiary text with a visible underline or ordered link group. Minimum 44×44 CSS px touch target for interactive controls. Buttons repeat the verb in feedback. A focus ring is visible at rest and on all surfaces; none depend solely on hover. Provide labelled keyboard-accessible tabs, disclosures, mobile navigation and copy buttons.
- **Data density:** numeric columns right aligned, amount labels show SUI, full digest/address via copy, and explorer links are separate from copy. On mobile, a dense list turns into labelled stacked rows; a code panel can scroll inside its labelled viewport but the page does not. Use UTC for transaction evidence when appropriate, with local time available; disclose whether a timestamp is from chain Clock or the index.
- **Material:** printed or powder-coated texture only within indelible object faces, very low contrast. A neutral recess and stepped edges provide dimension. Keep text and controls off busy surfaces. Reference contrast and token choices are hand-picked; the local UI/UX skill's generic slate/green template was rejected in favour of the brief.

See [asset plan](asset-plan.md), [page structure and data mapping](page-structure.md) and [motion](motion-system.md).
