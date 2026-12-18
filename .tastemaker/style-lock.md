# Style lock: Seven Coffee & Tea ordering app

Established: 2026-12-18. Source: reference images supplied by the user: the shop logo (teal cup + 7) and the
"Brand & UI Color Palette" board (12 colours anchored on Deep Café Teal). Pixel values from
`scripts/extract_palette.py`; every pairing from `scripts/check_contrast.py --matrix`.
Tokens live in `app/globals.css` (primitives → semantic Tailwind colours → component utilities). Components use the
semantic names only.

## Palette
- Background: #faf8f5 (Oat Milk White, `mist`: page background and light text on dark fills; board measured #faf8f4)
- Surface: #f2ede4 (Steamed Cream, `card`: cards, chips, panels; #e9e2d6 `surface` for raised controls)
- Field: #ffffff (`field`: everything you type into, with a charcoal hairline; user rejected cream fields as dull)
- Primary: #034c53 (Deep Café Teal, `brand` + `pine`: main buttons, selection, basket, order splash, profile art; sampled from the logo, the board printed #034C4D)
- Primary pressed: #023e44 (`pine-deep`: active state of the primary button)
- Jade: #0e6d6d (Brewed Jade, `leaf`: progress, success, active toggles; Mist Teal #d5ebe9 is `tint`/`sky`)
- Accent: #d97d48 (Burnt Caramel, `lime`: fills only, badges, live dot, required chip, confetti)
- Accent text: #aa5423 (`gold`: caramel as text or icon, and fills under light text; nudged from #b8612f)
- Alert: #cb2d2d (`alert`: errors; nudged from #d64545, which was 4.13 on oat)
- Border: #ddd4c5 (hairlines and map casings, decorative only)
- Text primary: #111616 (Espresso Charcoal, `ink`: text, bottom nav, cart sheet), 17.22 vs background, AA pass
- Text muted: #5a6464 (Slate Roast, `muted`), 5.76 on oat, 5.23 on cream, 4.73 on peach
- Button label color: #faf8f5 (oat on teal 9.16, pressed 11.16). On caramel the label is charcoal (6.07), never oat (2.84)
- Pastel tiles (charcoal text on all, 14+): peach #f5dfc8, rose #f2d8dd (`blush`), sage #dce8ce (`mint`), taro #e2ddf0 (`lavender`), mist teal (`sky`), butter #f3e6c4 (`olive`)
- Dark mode: not needed for this project, single light mode, forced with `color-scheme: light only` so phone night modes do not recolour it (user request)

## Color contract
Required floors: text and labels 4.5:1; fills, icons and state borders 3:1; hairlines decorative.
Legal pairings, pasted from `check_contrast.py --matrix` (13 roles, 2026-12-18). `on-primary` is the button label colour:

- Text-safe   (body text, links, button labels on a fill; >=4.5): text/field, text/bg, text/on-primary, text/surface, text/border, field/primary-pressed, bg/primary-pressed, primary-pressed/on-primary, surface/primary-pressed, field/primary, bg/primary, primary/on-primary, surface/primary, primary-pressed/border, primary/border, field/jade, field/muted, text/accent, bg/jade, jade/on-primary, bg/muted, muted/on-primary, field/alert, surface/jade, field/accent-text, surface/muted, bg/alert, alert/on-primary, bg/accent-text, accent-text/on-primary, surface/alert, surface/accent-text
- UI-safe     (large text, icons, and borders that convey state; >=3.0 and <4.5): jade/border, muted/border, primary-pressed/accent, alert/border, accent-text/border, text/accent-text, text/alert, primary/accent, field/accent
- Decorative  (below 3.0; fine as a subtle hairline, must NOT be the only thing conveying state): text/muted, text/jade, bg/accent, accent/on-primary, surface/accent, primary-pressed/accent-text, primary-pressed/alert, accent/border, accent/jade, accent/muted, primary-pressed/muted, primary-pressed/jade, text/primary, primary/accent-text, primary/alert, accent/alert, accent/accent-text, primary/muted, primary/jade, text/primary-pressed, field/border, bg/border, border/on-primary, surface/border, primary/primary-pressed, surface/field, accent-text/jade, accent-text/muted, jade/alert, muted/alert, bg/surface, surface/on-primary, bg/field, field/on-primary, accent-text/alert, bg/on-primary, jade/muted

Adjustments made to clear the contract: gold #b8612f to #aa5423; alert #d64545 to #cb2d2d; caramel badges relabelled
from oat to charcoal text; the order splash moved from caramel (2.84 with oat text) to teal. Primary #034c4d to #034c53
follows the logo's pixels and is not a contrast fix.

## Typography
- Display/heading and body: Plus Jakarta Sans (700 headings, tight tracking). Kept from the existing app; out of scope for this pass.

## Shape language
- Corner radius: pills `rounded-full`; cards 28px; sheets 32px; fields 16px.
- Shadow depth: soft, tinted with espresso charcoal (rgb 17 22 22), never pure black: `--shadow-hairline`, `--shadow-float` (nav), `--shadow-pin` (map pins).
- Border usage: 1px hairline shadows instead of borders for separation.

## Density & spacing
- Base unit: 4px. Tap targets min 48px (`min-h-12`); app-shell phone density. Unchanged in this pass.

## Structure
App shell only (customer phone app + staff app). No marketing macrostructure, so no rotation log.

## Reference intelligence
- Reference board: `.tastemaker/reference-board.md` (viewed sources: the user's own images).
- Design read: phone ordering app shell for café customers and staff, mode Operate, lane "warm café teal".
- Dials: variance 4, motion 5, density 5, art direction 6.
- Foundation: existing repo stack (Next.js 16, Tailwind 4 tokens). No new dependencies.
- Direction contract: Thesis: the logo's teal leads, caramel warms, cream and oat carry the page. First viewport: Home greeting on oat with white search field and the teal basket. System: three-layer tokens in globals.css. Risk: caramel is tempting as a label colour and fails; it stays a fill.
- Anti-references: generic black-and-white coffee-app mockups; purple gradients; orange-on-white labels.

## Taste memory
- Profile priors used: none (no `~/.tastemaker/profile.md`).
- Decision log: `.tastemaker/decisions.log`.
- Last resolved decisions: basket in logo teal (kept); brand palette board as reference (kept); cream fields (rejected) → white fields (kept); light-only in night mode (kept).
- Pending review: logo-pixel teal over the board hex; teal order splash with caramel confetti; charcoal labels on caramel badges.
- Profile promotion: none.

## Mood descriptors
warm, local, calm, teal-led

## Assets
- Anchor asset: the shop logo (cup lid, straw, 7), redrawn as SVG paths in `components/ProfileArt.tsx`. Preserved, never recoloured beyond teal/oat.
