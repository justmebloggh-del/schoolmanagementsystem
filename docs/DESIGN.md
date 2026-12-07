# Gaffer design system

## Palette (Kente green and gold)
Source of truth: `src/app/globals.css` (CSS variables) mirrored in `src/lib/design-tokens.ts`. A Vitest
test fails the build if they drift or if any documented text/background pair drops below WCAG AA
(4.5:1 text, 3:1 large text and UI). Components use Tailwind classes (`bg-green-700`, `text-gold-700`,
`bg-accent`, ...) or the shadcn semantic tokens, never hex values.

Roughly 60% neutral, 30% green, 10% gold. Gold marks what matters most on a screen. Red is only for
errors and overdue.

Forbidden: gold-500 text on white (2.25:1). White on green-600 only for large text and icons.

## Typography
Headings: Fraunces. Body and UI: Plus Jakarta Sans. Both through `next/font` (Latin, `display: swap`).
Mobile/desktop scale: H1 32/48, H2 26/36, H3 20/24, body 16, small 14 (never below 14).
Tabular numerals for money, scores and attendance (`tabular-nums`, `data-tabular`).
Money format: `GH₵ 1,250.00` via `formatGHS` in `src/lib/money.ts`.

## Shape and focus
Radius 12px cards (`--radius: 0.75rem`), 10px inputs and buttons, full for badges and avatars. Focus ring
2px green-700 on light surfaces, gold-500 on dark. Touch targets at least 44px.

## Kente motif
`<KenteStrip />` (sizes 4, 8, 24px) is an original, abstract strip inspired by the rhythm of woven strips.
It is an abstract tribute, not a reproduction of any named or sacred cloth, and is not presented as
hand-woven kente. A Ghanaian cultural adviser (name to be added) has been asked to review it.
Allowed: under the marketing header, section dividers, empty states, report-card and receipt top edges,
sign-in side panel at low opacity, footer. Never behind body text, tables, forms or charts, and never
above 12% opacity as a background. The only animation is a slow shimmer on the marketing hero,
disabled by `prefers-reduced-motion`.

## Components (src/components/brand)
KenteStrip, AppImage (designed placeholder when `src` is missing), StatusBadge (icon plus word),
StatTile (gold marker), EmptyState.

## Status
Built: tokens, light and dark themes, fonts, the five components above, contrast tests, kente strip on the
marketing layout. Not built yet: RegisterRow, ScoreRow, ReportCard, Receipt restyle, PhoneFrame,
/design-system route, restyled shadcn components for every state, dark-mode visual pass, page-by-page
redesign (section 7), Lighthouse and axe runs, real photography.

## Navigation
Defined once in `src/components/layout/nav-config.ts`: seven groups, parents with collapsible children, and
`findActiveHref` highlights only the most specific link. A page that is only a filter of another is a
query-string child, not a route (Teachers is `/staff?group=teaching`; `/teachers` redirects there).
Removed: the "coming soon" Parents stub. Renamed: platform "Billing" is now "Subscription" so it is not
confused with school Fees.
