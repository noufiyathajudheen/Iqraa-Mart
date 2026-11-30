---
name: Marketplace
description: A curated marketplace storefront, with receipt-style vendor and admin dashboards on the same palette.
colors:
  ledger-green: "oklch(0.5128 0.11 163.5649)"
  ledger-green-foreground: "oklch(1 0 0)"
  pale-mint: "oklch(0.962 0.014 157)"
  pale-mint-foreground: "oklch(0.38 0.08 163)"
  offer-amber: "oklch(0.7686 0.1647 70.0804)"
  offer-amber-foreground: "oklch(0.15 0.012 160)"
  void-red: "oklch(0.55 0.21 27)"
  paper: "oklch(0.993 0.002 150)"
  sheet: "oklch(1 0 0)"
  ink: "oklch(0.15 0.012 160)"
  ink-muted: "oklch(0.47 0.016 158)"
  wash: "oklch(0.968 0.004 150)"
  hairline: "oklch(0.938 0.005 150)"
  field-line: "oklch(0.875 0.008 150)"
  sidebar-paper: "oklch(0.982 0.003 150)"
  sidebar-active: "oklch(0.945 0.014 157)"
typography:
  display:
    fontFamily: "Inter Variable, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.11
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Inter Variable, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Inter Variable, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: "-0.035em"
  body:
    fontFamily: "Inter Variable, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
    letterSpacing: "-0.01em"
  figure:
    fontFamily: "Inter Variable, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.43
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
  label:
    fontFamily: "Inter Variable, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: "0.015em"
rounded:
  xs: "2px"
  sm: "2px"
  md: "4px"
  lg: "6px"
  full: "9999px"
spacing:
  unit: "4px"
  gutter: "16px"
  sheet: "20px"
  section: "40px"
  container: "1280px"
components:
  button-primary:
    backgroundColor: "{colors.ledger-green}"
    textColor: "{colors.ledger-green-foreground}"
    typography: "{typography.figure}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-outline:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.pale-mint}"
    textColor: "{colors.pale-mint-foreground}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "4px 12px"
    height: "40px"
  badge-offer:
    backgroundColor: "{colors.offer-amber}"
    textColor: "{colors.offer-amber-foreground}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "2px 6px"
  card:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "20px"
  receipt:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    padding: "20px 20px 32px"
---

# Design System: Marketplace

## Overview

There are two surfaces on one palette.

**Storefront, "The Gallery" (current).** A curated shop in the register of Apple Store, COS and Aesop: large product photos, generous white space, few words and quiet controls. It follows the category convention on purpose and earns its place through finish. Inter, the green and amber palette and both modes are fixed.

**Vendor and admin, "The Itemised Receipt".** Dense, flat dashboards that keep the receipt grammar described from Colors onwards. Where the sections below speak of the store header, product cell, hero mosaic, storefront receipts, checkout steps or storefront corners, the Storefront section replaces them.

### Storefront

- **Scope:** `data-storefront` on the store layout sets `--radius` to 12px, `--control-radius` to a full pill and `--control-padding` to 20px. Dashboards keep 6px, 4px and 16px.
- **Type:** Inter only. Home headline 48 to 72px, page titles 36 to 48px, section titles 30 to 36px, all weight 600 with tight tracking. Body 16px, controls 14px. No uppercase labels.
- **Space:** 1280px container, 16px gutters (24px from md). Sections sit 80px apart on phones and 128px on desktop.
- **Photos:** rounded 16px tiles on the muted ground. Light mode multiplies the photo so white product backgrounds blend in.
- **Panels:** quiet areas are muted fills without borders; pale mint is kept for the sell panel, chosen options and applied coupons. Hairlines divide lists. Nothing in the page flow has a shadow.
- **Promo bar:** a slim ink band above the header, in both modes. One live coupon at a time with arrows, an amber code pill that copies, and a close button remembered for the visit. It scrolls away and stays off checkout, payment and confirmation pages.
- **Header:** one white 64 to 72px row: logo, nav, search pill, icon actions. Search opens a panel from the top (full screen below lg): a 64px pill field, product photos and shops that update while typing (newest products before that), and a quiet column of categories and recent searches. A category opens its page, or searches there when text is typed.
- **Home:** headline and actions, then a full-bleed product strip led by the biggest real saving, category tiles, product rows only when four unseen products exist, coupons as hairline rows, shops, sell panel.
- **Product cell:** square photo, amber saving pill, heart, then name, shop, price and rating. No button.
- **Product page:** large photo with thumbnails below; buying column with pill options and stacked 56px buttons.
- **Cart and checkout:** open hairline lists and numbered sections on the left, one muted summary panel on the right (`Summary`, `SummaryRow`, `SummaryTotal`).
- **Account:** pill tabs above the content; the current tab is ink.
- **Footer:** an ink band in both modes.
- **Empty and error states:** muted 16px panels, never dashed boxes.

## Colors

A soft green-tinted neutral ground with one green voice for action, one amber voice for offers, and red held back for errors and voids. Every token has a light and a dark value; the dark set lives under `.dark` in `app/app.css` and is listed in the sidecar.

### Primary
- **Ledger Green** (`ledger-green`): primary buttons (Add to cart, Checkout, Place order), links, the active category rule and active text, completed checkout steps, the cart count dot, focus rings, text selection, and a saving line on a receipt. In dark mode it lifts to a brighter mint so it holds contrast on ink.
- **Pale Mint** (`pale-mint`): secondary buttons, quiet code-like chips, and the page chrome: the whole header (top bar and category nav) and the footer. Text on it uses ink or its own deeper green foreground, never grey. In dark mode it becomes a deep green band.

### Secondary
- **Offer Amber** (`offer-amber`): "% off" tags on product images, star ratings, the deal dot in the category nav. Always paired with dark ink text, never white. Amber holds the same value in both modes.

### Tertiary
- **Void Red** (`void-red`): destructive actions, field errors, failed states and the void stamp. Destructive buttons and badges use a 10 to 12 percent tint of it with red text rather than a solid fill.

### Neutral
- **Paper** (`paper`): page ground. Near white in light mode, near black in dark mode.
- **Sheet** (`sheet`): cards, receipts, product cells, inputs, popovers. Pure white in light mode, a step above the ground in dark mode.
- **Ink** (`ink`): body text and headings. Never used for structural rules.
- **Ink Muted** (`ink-muted`): supporting text, metadata, table headers, stat labels, struck lines.
- **Wash** (`wash`): image placeholders, hover fills on ghost controls and menu rows.
- **Hairline** (`hairline`): every divider and card edge: stat strip, table rows, header and footer edges.
- **Field Line** (`field-line`): input and outline-button borders, the dotted receipt leader, the perforated edge line, the scrollbar thumb.
- **Sidebar Paper / Sidebar Active** (`sidebar-paper`, `sidebar-active`): the flat dashboard sidebar and the fill behind its active item.
- **Charts** (`chart-1` to `chart-5`): green, amber, blue, violet, pink. Charts only.

### Named Rules
**The Rationed Green Rule.** Green marks what can be acted on or what has gone through: actions, links, active state, completed steps, money saved. It is never a decorative fill, section background or heading colour.

**The Amber Is For Offers Rule.** Amber marks offers and ratings. It is a small tag or icon fill, never a button and never a large area.

**The Paired Token Rule.** Every background is set with its matching foreground (`primary` with `primary-foreground`, `accent` with `accent-foreground`). No `dark:` colour overrides; the tokens already switch with the mode.

## Typography

**Display Font:** Inter Variable (with sans-serif)
**Body Font:** Inter Variable (with sans-serif)

**Character:** A single neutral grotesque, set slightly tight (-0.01em on body, -0.035em on headings), so the hierarchy is carried by size, weight and colour rather than by a second face. Figures are tabular wherever money, counts, dates or ratings appear, so columns of numbers align like a printed ledger.

### Hierarchy
- **Display** (600, 36px, 1.11): the storefront's opening headline and the large product price on the product page. 30px on phones.
- **Headline** (600, 30px, 1.2): page titles in the page header. 24px on phones.
- **Title** (600, 24px, 1.33): section headings on the home and product pages, stat values on dashboards and the stat strip (24 to 30px).
- **Body** (400, 14px, 1.43): the default for nearly all UI text, table cells and receipt rows. 16px for page descriptions and inputs on phones.
- **Figure** (500, 14px, tabular): money and quantities in receipt rows and tables. Receipt totals step up to 20px, weight 600.
- **Label** (600, 12px, +0.015em, uppercase): the one metadata size for structural labels: receipt titles, stat labels, filter legends, footer column headings, sidebar group labels. Product metadata (shop, rating, review count) uses the same 12px in sentence case, weight 400, muted.

### Named Rules
**The One Face Rule.** Inter is the only typeface. No serif, mono or display face is introduced for emphasis.

**The Tabular Money Rule.** Every price, total, count and percentage is set with tabular figures. Deductions use the true minus sign (U+2212), never a hyphen: `−₹120`.

**The One Metadata Size Rule.** Supporting information uses 12px and is ranked by weight and colour, not by adding further small sizes.

## Layout

A centred container of 1280px with 16px side padding holds every page. Page bodies open 32px from the header (40px on desktop); dashboards open at 24px (32px on desktop). Spacing is on a 4px unit.

The storefront header is 64px on desktop (logo, search, account, theme, wishlist, cart) with a 44px category nav beneath it; on phones the search drops to a full-width second row and the nav scrolls horizontally. Product grids are two columns on phones and four on desktop (five for category and shop strips), laid out as an open grid with 16px column and 32px row gaps (24px and 40px from md). Cells have no border or fill. Shop, order and wishlist lists are gapped grids of 6px-cornered hairline cards.

Cart and checkout put content on the left and the receipt sheet on the right on desktop; on phones the receipt follows the content. Dashboards use a flat sidebar, a page header, a hairline stat strip and full-width tables.

All touch targets are at least 44px (actions, nav links, footer links on phones, step links).

### Named Rules
**The Quiet Lines Rule.** Only one structural line exists: the hairline (the `border` token, 1px), for card edges, stat strips, table rows and chrome. Page headers and section headings are separated by space, not rules. A receipt total sits under a 1px field-line rule. The category nav's active underline is the only 2px line, and it is green.

## Elevation & Depth

The system is flat. Sheets sit on the ground and are separated by hairlines and by the small step between paper and sheet values, not by shadows. Cards, receipts, product cells, stat strips and the dashboard sidebar carry no shadow at rest or on hover.

Shadows exist only on things that genuinely float above the page: dropdown menus, select lists, navigation popups, sheets and drawers, dialogs, toasts. These use the theme's green-tinted shadow scale; in dark mode the same steps use pure black at higher opacity.

The one structural exception is the receipt's perforated foot: a 1.5px downward line in the field-line colour traces the scalloped edge so the cut-out reads against the ground. It is an outline of the paper, not a lift.

### Named Rules
**The Flat Sheet Rule.** Nothing that sits in the page flow casts a shadow. If a surface needs separation, give it a hairline.

## Shapes

Corners are small and graded by role, all derived from a 6px base. Surfaces (cards, dialogs, popovers, menus, stat panels) use 6px. Controls (buttons, inputs, selects, segmented options, toggles) use 4px. Images, badges, offer tags and focusable text links use 2px. Full rounding is reserved for the cart count dot, avatars, small status circles and the checkout progress bars.

The receipt sheet is square-cornered: it is a printed slip. Product images use 4px corners. The receipt's bottom edge is perforated, a row of 5px half-circle cut-outs every 14px across a 7px band. The void stamp is a 2px-cornered red outline box, rotated 3 degrees.

## Components

### Buttons
Plain and firm: a solid green block for the main action, quiet outlines and fills for the rest.
- **Shape:** gently squared corners (4px).
- **Primary:** Ledger Green with white text, 14px weight 500, 44px tall with 16px side padding wherever it is a page action (40px is the component default). Hover drops to 88 percent opacity.
- **Hover / Focus:** 150ms colour transition; focus shows a ring-coloured border plus a 2px ring at 40 percent; pressing nudges the button down 1px. Disabled is 50 percent opacity.
- **Outline:** sheet background with a field-line border; hover fills with wash.
- **Secondary:** Pale Mint with deep green text.
- **Ghost:** no fill until hover (wash).
- **Destructive:** a red tint with red text, not a solid red block.
- **Link:** green text, underline on hover.

### Chips and Badges
- **Style:** 24px tall, 2px corners, 12px weight 500 tabular. Offer tags on product images are solid amber with ink text, 12px weight 600, pinned to the image's top-left corner.
- **State:** status badges use primary (live, paid), destructive tint (failed, cancelled) or outline (neutral).

### Cards / Containers
- **Corner Style:** 6px.
- **Background:** Sheet.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** one hairline.
- **Internal Padding:** 20px (16px for the small size).

### Inputs / Fields
- **Style:** 40px tall (44px for search), sheet background, field-line border, 4px corners, 16px text on phones and 14px on desktop, muted placeholder.
- **Focus:** border shifts to the ring green with a soft 2px ring at 25 percent.
- **Error / Disabled:** red border with a 2px red ring at 20 percent; disabled is 50 percent opacity with a not-allowed cursor.

### Navigation
- **Store header:** sticky, pale mint background with a faint deep-green foot line; the white search field sits on it as one piece: a faint deep-green edge, a borderless "All" scope menu behind a short hairline divider (desktop only), and a 36px green search button inset 4px from the right edge. Icon actions are 44px squares with 4px corners and a 10 percent deep-green fill on hover.
- **Category nav:** 44px pale mint row of 14px links, continuing the header band. Hover and current page draw a 2px green underline that grows from the left in 300ms; the current page also turns green and weight 500. Deals carries a small amber dot.
- **Mobile:** a full-width left sheet with 56px hairline-divided rows.
- **Dashboard sidebar:** flat sidebar paper, 12px uppercase group labels, active item filled with sidebar-active, weight 600, its icon in green.
- **Footer:** a pale mint band with no top rule. Column headings in the label style and supporting text use the deep green foreground; links are 80 percent ink and turn green on hover.

### Page Header
The page title (headline style) with an optional muted description on the left and actions on the right. No rule beneath; the content below is separated by space. On phones the actions stack under the title.

### Receipt (signature component)
The single place money is summed. A square-cornered sheet with a hairline border on three sides and a perforated foot, padded 20px with 32px at the bottom to clear the perforation, titled in the label style. Each line is a row of label, a dotted field-line leader that fills the gap, and a right-aligned weight 500 tabular figure. Savings lines set their figure in green with a U+2212 minus. The total sits under a 1px field-line rule: label at 16px weight 600, figure at 20px weight 600, tight tracking. The primary action (Checkout, Place order) sits directly under the receipt.

### Void Stamp
Struck lines (cancelled, refunded, failed) keep their place in a list or receipt, turn muted and get a line-through, followed by a small red outlined stamp: 12px uppercase weight 600, 2px corners, rotated 3 degrees.

### Product Cell
An open cell with no border, fill, padding or button. A square photo with 6px corners on a wash ground; in light mode the photo multiplies onto the wash so white product backgrounds blend in. The amber saving tag ("10% off") sits top-left and the wishlist button top-right. Below: the name (14 to 16px, weight 500, two lines max), the shop in muted 12px, the price (16 to 18px, weight 600, struck old price beside it in muted 14px) and the rating when reviews exist. The whole cell is the link; hover underlines the name, keyboard focus draws a 2px ring 4px outside the cell. The photo eases up to 104 percent on pointer hover over 700ms, and holds still under reduced motion.

### Stat Strip
Dashboard and summary figures sit in a row divided by hairlines, each with a hairline top: a label-style caption, a 24 to 30px weight 600 tabular value, and a muted 14px note.

### Checkout Steps
Five equal columns, each a 4px fully rounded bar over a 12 to 14px step name. Upcoming steps are hairline grey, the current step is ink with a weight 600 name, completed steps are green with a check. Visited steps are links back.

### Theme Toggle
A 44px icon button (moon in light, sun in dark). It toggles `.dark` on the root element and writes a `theme` cookie for a year; the root loader reads the cookie so the server renders the right mode with no flash.

## Do's and Don'ts

### Do:
- **Do** set every summed amount as label, dotted leader and right-aligned tabular figure, closed by a soft rule and a bold total.
- **Do** separate page headers and sections with space, and keep every structural line a faint hairline.
- **Do** build product and category grids as open gapped grids with no lines between cells.
- **Do** use 6px corners on surfaces, 4px on controls and 2px on images and badges.
- **Do** use tabular figures for all money and counts, and U+2212 for deductions.
- **Do** keep cancelled, refunded and failed lines visible, struck through and stamped void.
- **Do** pair every background token with its foreground token and let the tokens switch the mode.
- **Do** keep every touch target at least 44px.

### Don't:
- **Don't** float cards on a grey ground with soft shadows; shadows are for overlays only.
- **Don't** use green for decoration, headings or section backgrounds.
- **Don't** use amber for buttons, large fills or anything that is not an offer or a rating.
- **Don't** add a second typeface or a new small text size for metadata.
- **Don't** round surfaces beyond 6px or round the receipt at all.
- **Don't** use ink-coloured rules or boxed lattices to divide content.
- **Don't** hide removed or failed items; strike and stamp them.
- **Don't** write `dark:` colour overrides or hardcoded colours.
