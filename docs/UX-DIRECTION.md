# UX direction — discovery, map and library
Status: owner-informed proposal, not final styling or implemented features. 29 November 2026.

## Principles
Mobile-first, image-led food discovery, calm canvas, fast navigation, low cognitive load. Borrow the reference's photo-led two-column cards, quick category chips and thumb-friendly bottom navigation; avoid ecommerce/cart/promotional UI, artificial ratings, and excessive pill shapes. English explanations alongside Vietnamese names; VND prices where verified. No sign-in, analytics or backend.

## Information architecture
Three equal entry points plus a lightweight saved view:
- Discover (default): visual, curated dish browsing. Quick chips for local essentials, breakfast, small bites, sweets, coffee, Asian dining; contextual highlights and a compact grid/list toggle. Dishes are the primary cards; restaurants are reachable through the dish detail. Other Asian dining can feature cuisines or dishes; experiences appear as a secondary collection.
- Map: geography-first; verified food and experience pins plus a compact selected-place sheet, with category filters, area, search, and an accessible synchronized list. Map is not necessary to browse content; no fake coordinates. Reference area is the beach district, not a named guest hotel. Optional current location only on explicit action. If tiles fail, list and directions still work.
- Library: comprehensive search and filters; switches between dishes, food places and experiences. Dish type/region/meal, place cuisine/area and experience type use the canonical taxonomy. Price and delivery filters require verified data; no unknown values treated as false certainty. List default; grid optional for dishes. Search can match English/Vietnamese names and metadata.
- Saved: device-local favourites; optionally tried dishes later. No account or synchronization implied. Clear explanation of local persistence.

Use same underlying records and stable IDs, not duplicated directories. Shared selected dish/place routes across modes. Preserve search/filter state, scroll and grid/list choice when returning; sensible deep links e.g. #dish/bo-ne. On desktop adapt to centered content and map/list split, rather than stretch mobile cards indefinitely.

## Dish / place interaction
Grid card: real food photo, Vietnamese name, compact English descriptor, save action with accessible label; optional verified price range or meal cue. No fake photos or generic price presented as verified. Tap image/title to open dish detail; save separate action. List: thumbnail + title + description, optionally inline expansion using semantic details. Same canonical detail is reachable via shareable URL. Prefer mobile full-height sheet or detail view with predictable Back and focus; no stacked dialogs. Desktop can use a side panel.
Dish detail: hero photo, bilingual title, short description, typical serving/sharing note, dietary caveat if needed, linked verified places (not guessed), optional order wording. Place detail: name, area/address, recommended dishes, source/date, directions, verified delivery options and price note. Tap map marker selects venue and opens concise sheet; directions takes user to Google Maps. No route or opening status claims without evidence.

## Visual direction — explore two options before final polish
A. Warm market editorial (recommended first): warm ivory #FAF7EF, white #FFFFFF, ink #26332F, muted jade #356451, lacquer red #AE302A, turmeric #E8B63E. Red for primary action or selected nav; yellow for small highlights with dark text. Jade as a supporting neutral/accent. Photos supply most saturation.
B. Contemporary ivory + vermilion: cool off-white #F7F8F5, ink #222B27, muted grey-green #E4EAE4, red #B52B30, mustard #E7B94B. Cleaner white cards and more restrained editorial typography. Both are provisional; validate WCAG AA actual pairings, focus rings, disabled states, and non-color status cues.
Vietnamese identity should come through food imagery, language and small accents rather than a flag-themed red/yellow UI. Avoid white text on yellow. Use restrained borders, moderate corner radii, minimal shadow, consistent card aspect ratios, readable type (system sans first, optional self-hosted Vietnamese-capable font later). Grid 2 columns on typical phones, 1 if readability requires; desktop 3–4 with max width. Navigation labels always visible. Safe-area padding and minimum 44px touch targets. No animated effects required.

## Sequence
1. Foundation correction review remains pending; this doc does not change runtime.
2. Build a small discovery design pilot (8–12 draft dishes), grid/list and detail interaction; compare two palettes with identical content. Use only original/licensed images or clearly marked placeholders; record provenance.
3. Add 5 verified places, dish-place links and generated Maps directions; demonstrate library and saved behavior. Retain verified-only public view.
4. Add map once enough verified coordinates exist, with fallback list and attribution; decide tile provider based on policy and real use.
5. Independent visual/mobile QA (Antigravity) and targeted code review (Claude); publish only with owner approval. Do not block early UX tests on final content or optional offline export.

## Acceptance
320/390/430/768/desktop; no horizontal overflow; bottom nav doesn't obscure content; focus and Back behavior; reduced-motion support; accessible controls and map fallback; no draft listing presented as verified; no visitor identity/hotel in public data; filter and saved states consistent across views. Photo performance and licensing verified before launch.

## Owner-confirmed interaction refinements — 29 November
- Discovery combines the magazine's editorial photography with the explorer's quick category pills and two-column grid; contextual Local Companion information belongs in list view. One integrated pilot, not three independent apps.
- Dish imagery: consistent editorial photography. Generated dish illustrations acceptable when labelled illustrative and checked for culinary accuracy; real venue imagery only with permission or appropriate rights. No fake venue photos.
- Map uses one bottom-attached, expandable place sheet with three states: closed (map unobstructed), compact preview (same information hierarchy as Discovery list cards), expanded detail (internally scrollable, nearly full viewport height). Marker tap opens compact preview, highlights selected pin, and keeps map mounted. Tap preview or explicit Expand control to open expanded sheet; swipe up/down optional enhancement, never sole interaction. Persistent visible X closes directly to map from either state. Expanded sheet offers collapse as a secondary action, traps focus while modal, supports Escape/Back and restores focus to selected pin or map list item on close. Compact sheet is non-modal; map remains pannable, and tapping another pin replaces its contents. Preserve map zoom/center/filter state across expansion and dismissal; adjust map padding if needed to keep selection visible without unnecessary recentering. No navigation to separate place page for this flow. Directions, save, and optional delivery actions are separate from the expand trigger. Expanded content scrolls independently; no scroll-through to map; respect safe areas and reduced motion. Desktop may adapt this to a side panel while retaining same state model. Provide equivalent list selection and keyboard controls.
- Review with Claude after integrated pilot, then Antigravity visual/browser acceptance; no additional abstract design round needed.
