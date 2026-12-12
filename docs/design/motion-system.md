# Alloca motion system

Status: implemented locally with CSS/SVG. Live reference observations are in the [reference audit](agentmail-reference-audit.md); timings here are Alloca targets, not copies of AgentMail's animation code.

## Character and ownership

**Precise, tactile, still by default.** Move the element that explains a permission or changes in response to a visitor. Keep native scrolling and visible content from first render. The seating of the pass is the only signature entrance, not an intro visitors must wait through.

- CSS owns press, hover, focus, disclosures and simple reveals. SVG owns pass/register paths; the static form works without JavaScript.
- The shipped choreography uses native scrolling and CSS; GSAP, ScrollTrigger, Lenis and WebGL were not needed for the current page. The pass reuses the installed skill's finite layered entrance and SVG stroke-draw recipes, with the tracing animation scoped to the register path.
- Panel swaps use short CSS transitions and native tabs/dialog semantics. Don't animate the same property on one element from two engines. Sources: installed Frontend Atlas, its SVG path-length and motion-personality recipes, and the browser's reduced-motion setting.

| Token | Timing | Travel and ease |
|---|---:|---|
| Response | 110–150 ms | Out quart `0.25, 1, 0.5, 1`; focus immediate, press ≤1 px |
| Detail | 170–220 ms | Out quart; colour/opacity |
| Swap | 220–300 ms | `0.22, 1, 0.36, 1`; ≤8 px; shorter exit |
| Build | 320–460 ms | `0.2, 0.65, 0.3, 1`; one short path or ≤12 px |
| Hero | 580–760 ms | `0.22, 1, 0.36, 1`; 10–18 px inlay travel, no bounce |
| Stagger | 40–65 ms | At most four details that convey information |
| Reduced | 0–120 ms | Static or opacity only; no travel, scale or stagger |

## Section cues

- **Hero:** copy and buttons start usable. On desktop the headline lines rise through a clipped mask, the copy fades in on a short stagger, and the layered pass seats with one rail drawn to slot 04. Section headings rise once on entry through a view timeline, and the permission-boundary line draws as it enters. No replay on scroll-back or loop. Narrow viewports use a still pre-render of Alloca's original SVG and a small status cue, so the full vector scene isn't repainted while scrolling. Reduced motion or script failure shows the complete static pass and all copy immediately.
- **Navigation, tabs and drawers:** a fine underline or colour change and a short, contained fade after user selection. Initial panels render still, including those below the fold. Selection updates semantically immediately, then swaps the content in a dimensionally stable stage. No autocycle, focus theft or hover-only path.
- **Inventory:** only the changed cell and one line move; an attempted rejection lights its own row, not an inventory total. Clock time passing does not animate inventory release. Wait for the cleanup state in the sample or a confirmed transaction in the app.
- **Workflow and proof:** use mostly still panels; reveal just a register line or clip that directs attention. Never count up from guessed data. A receipt appears only after proof. In reduced motion, all content remains in order with instant state changes.
- **Code and FAQ:** a short copy check, tab underline and optional disclosure-mark rotation. Keep code selectable and inner scrolling labelled. Open disclosures without hiding the text behind animation. The closing art can remain still.
- **Wallet status:** keep last confirmed values during pending and failure. A stable text status works without a spinner; announce meaningful changes, not countdown ticks. Only a matched confirmation refreshes receipts or counts.

## QA gates before shipping

Use a real browser at 390/768/1440/1920 px, normal and reduced motion, keyboard, touch, and slow CPU. Check typography layout shift, root overflow, focus, scroll trapping and the complete static fallback. Use the installed Frontend Atlas motion audit to test the actual build. Keep optional motion offscreen paused and no full-viewport expensive effects. Browser and device QA of Alloca is not yet done.
