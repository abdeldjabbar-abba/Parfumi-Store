# Redesign notes

Mobile app redesigned with the Tp 4 UI/UX; backend extended so the admin section is fully backed by the API.

## Mobile (`mobile/`)
- Tp 4 look: ink/blue palette, header (logo + search + bag), icon-pill tabs, product rows, filter chips, product page with purchase bar, Account layout.
- Customer tabs: Home · Cart · Orders (Placed / On the way / History) · Profile.
- Admin tabs: Home (edit, add, hide) · Orders (To review / To ship / History) · Customers · Profile.
- Role comes from `GET /users/me`; the backend enforces it (`authorize("admin")`).
- Login: Welcome → Log in / Sign up (email → details) using your photo (`assets/images/login-bg.jpg`).
- Header search is live on Home (fragrances), Customers and admin Orders.
- Orders refresh every 15 s, so status changes made on one side appear on the other.

## Backend (`backend/`)
- Partial-word product search, `family` filter, `/products/filters`.
- Admin: product list incl. hidden, customer list + detail with order stats, multi-status order filter, richer dashboard.

## Not done / limits
- Google/Apple buttons and the 6-digit code are visual only (no OAuth or email service in the backend).
- Backend changes were syntax/load-checked, not run against a live MongoDB.
- App could not be built or run here (no network); type-checked with third-party packages stubbed out.

## Update: guest-first home, background, speed, admin fix
- App opens directly on Home (fragrances). Cart / Orders / Profile tabs, the bag button and "+" add-to-cart send guests to the login screen.
- Blue background (`assets/images/app-bg.jpg`) behind every screen; cards/headers/tab bar are translucent white instead of flat white.
- Home redesigned like the Oakory mockup: perfume banner (`hero-perfume.jpg`) with "Shop now", filter chips, two-column product grid.
- Speed: `expo-image` disk+memory cache, background prefetch of each page's photos, 20 products per page, memoized grid cards, tuned FlatList, 5-minute API cache.
- Login restyled like the dark "Travel" mockup.
- Fix: `product-form.tsx` crashed with "cannot read property `_id`" when a product's `brand_id` was null/undefined (brand missing). Now handled safely, plus an error screen with Retry if loading the product fails.

## Update 2: exact Oakory look
- Palette switched to Oakory dark teal (buttons, selected chips, titles, active tab, badges).
- Header: logo + wordmark, bag with badge, search box with filter button (opens the filter sheet). Tab bar: rounded, teal active icon + label.
- Home: banner with "Shop Now", Popular Picks strip, feature strip, then fragrances one per row (original rows).
- Original login screen restored.

## Update 3: white app, glass login
- Blue background removed: pages, header, nav bar and cards are plain white.
- Login / signup: the photo fills the whole screen and the sheet is translucent glass; text, inputs and buttons are light-on-glass (via `OnDarkContext` in `AuthShell`).

## Update 4: dark glass look
- Dark gradient background (`assets/images/app-bg.jpg`, not flat) behind every screen; header, pages, cards and nav bar are translucent glass on top of it (`Backdrop` component, new colour tokens in `theme/colors.ts`).
- Header: logo is just the text "Parfumi". Admin gets the order icon (receipt) instead of the cart icon, with the pending badge. Search + filter exist only on Home (removed from Customers and admin Orders).
- Page sub-titles removed (small caps line / subtitle): Cart, Orders, Customers, Account and the guest prompts keep only the title.
- Order cards (customer + admin) rebuilt as `OrderCard`: product picture, order number + status, product name, items/date, total, action buttons. Backend now populates `image_url` on order items (`orderService.js`, `adminService.js`) so the picture shows. Restart the backend; without it the card shows a placeholder icon.
- Login / signup: smaller glass sheet, smaller texts, inputs and buttons (`CompactContext`), photo has no dark filter (welcome screen too).
- `app.json`: `userInterfaceStyle` is now `dark`.
- Not run on a device (no network here): checked for syntax errors and unknown colour tokens only.
