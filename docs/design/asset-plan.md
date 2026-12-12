# Alloca asset plan — allocation records, not postage

Status: original direction implemented in `src/components/art.tsx` and the landing page. The pass grain is an original pre-baked 17 KB grayscale texture, avoiding a live SVG noise filter. No AgentMail assets, paid models, or proprietary reference fonts are part of the project. Consult the [design system](alloca-design-system.md) and [motion system](motion-system.md) for the rest of the system.

## Signature piece: The allocation pass

Make a deliberate **industrial register, not a wallet card and not a postal envelope**. The main object is a broad, rigid carbon-coloured pass viewed in shallow three-quarter perspective, with two offset back plates, an engraved reference number, a slim recessed window for expiry, and a single rectangular blue permission inlay. The inlay carries the cell-bracket mark and a clear `Reserve only` legend. A small two-line rule close to the serial says `Customer signs payment`. Leave space for the notched edge and an off-centre capture ring; do not place a UI dashboard on the object.

At the top of the stage, text occupies the left editorial rail; short supporting copy and CTAs align to the right rail. Below both, set the pass across the centre of a sparse technical field. The inventory register runs on shallow perspective lines, receding under the object. Twelve clearly separated cells identify the fictional Yeti demo allotment. One connection from the inlay selects a cell; remaining cells retain a neutral outline. A small `Illustrative record` label sits outside the art. Treat this as a depiction of authority, **never a live inventory feed**.

```text
                   OUTLINE CELLS   [ · ][ · ][ · ][ · ]
                            [01]───────┐
            ╭─────────────────────────┴──────╮          HOLD
            │ ALLOCA / RECORD 001    [  ┌·┐  ]│────────── SLOT 04
            │ RESERVE ONLY                    │   clock / expiry
            │ Customer signs payment          │
            ╰──────── stepped metal edge ─────╯
                           [ · ][ · ][ · ][ · ]    sample ledger
```

- Build layers as original SVG paths (base plates, inlay, register, track, cell states), with a small original neutral grain confined to faces. No logo tracing, recognisable postmarks, postal shapes, dithered fills, stock illustration, or generic particle effects. Use flat fills, hairline seams, a couple of clipped highlights, and contact shading for depth. Start with SVG/CSS; evaluate Canvas only if profiling shows the mesh is costly. Do not use WebGL or a large background video for a fixed object.
- Desktop target stage: approximately 1140×510 logical px, with the pass reading at around 600×300 px. On 390 px, recompose the scene as a shallower diagonal: one 280–320 px pass, inventory cells on a low-noise 4×3 layer or folded rail, and just the two legible labels. Do not crop away the permission boundary or shrink the desktop illustration wholesale. Narrow artwork should visually retain depth and a distinct blue focal point.
- Compose the **static** still first; it is the reduced-motion and no-JS artwork. In motion, only the inlay travel, active connection path and final slot indicator need to change. Artwork text outside SVG supplies the product explanation. If the same text is adjacent, decorative layers are hidden from assistive tech; diagrams with unique information get a text equivalent and explicit legend.

## Supporting visual family

| Asset / intended area | Direction | Truth rule |
|---|---|---|
| Permission comparison | Two rectilinear rails: unrestricted authority contrasted with separate blue reserve rail and neutral wallet-sign boundary. Avoid a central padlock illustration. | Clearly mark context; contrast the specific permission path without claiming all other systems are unsafe. |
| Four-step lifecycle | A single stage swaps a numbered ledger, an inset permit, a selected cell, then a purchase slip on the customer's side of the boundary. Numbered buttons light the corresponding piece. | Payment appears only after the customer signature; diagram is illustrative, not a confirmation UI. |
| Capability explorer | On the left, inset material swatches with meaningful labels; on the right, one blueprint stage with six visual states sharing the same dimensions. | Every detail switches with the selected control. Contrast real write permissions with reads. |
| Inventory protocol | Cells carry distinct shapes and visible text legend for available / held / sold. Expired pending cleanup retains its place as an outlined hold. Rejected duplicates appear in a separate attempt rail. | A failed request cannot move a cell. A clock passing the deadline cannot itself release a hold. |
| Yeti Flurry Collection | Original simplified product silhouette or serial tile paired with Studio, Storefront, Gateway and Explorer crops from Alloca. Alternate wide and inset views along an evidence rail. | No merchandise licence, partnership or sales claims. Until on-chain IDs exist, use labelled instructional panels, not simulated success screenshots. |
| Transaction evidence | A small serial slip with matched Drop ID, reservation number, receipt, and digest rails. Use shortened strings and a separately labelled copy action when interactive. | Show only actual links and digests returned by the backend; blank means unavailable, not an invented ID. |
| MCP/API | An angular connection map `Discovery → Permit → Signer → Proof`, with the signer on the agent's side. A layered code stage next to it shows the **real** integration examples. | An unsigned proposal is never styled as completed; MCP tools cannot sign. |
| Security | Three matching sections of the same ledger, `Merchant rules`, `Scoped grant`, `Customer payment`. A two-line authority legend takes precedence over illustration. | No fake badge, audit, partner endorsement or claim of human identity. |
| Closing visual | Macro crop of the registration mark and rails, embossed on the neutral light panel. Keep the closing art quieter than the signature pass. | One action; no external placeholder. |

## Production gates

1. Produce the asset silhouette, orthographic and tabletop angle explorations, and the 390 px crop on a single asset board. Reject anything that reads as banking-card chrome or resembles the reference envelope composition in silhouette.
2. Author consistent registration marks, gap sizes, strokes and cap style once. Use SVG/ViewBox sizing and fixed intrinsic aspect ratios; do not make a separate slow loader part of the design. Keep generated grain and font outlines out of critical text.
3. Asset budgets to test: hero SVG/compact poster roughly ≤100 KB compressed total for the first viewport; supporting SVGs typically ≤30 KB each. Deduplicate strokes and clip surfaces. Lazy-load detailed evidence media below the fold and cap texture resolution; use a no-grain still if there is no legible difference.
4. Preview in at least 390, 768, 1440 and 1920 px, and at 200% text zoom. Check that grain never competes with copy, fine grid lines do not moiré, and active and expired marks are distinct without colour. Test keyboard/focus and static states before adding motion.

Reference checks use the [live AgentMail site](https://www.agentmail.to/), [HEX case study](https://hex.inc/work/agentmail), and [Arche record](https://arche.directory/sites/agentmail); these are citations only, not asset sources.
