# Birmingham Smiles: homepage redesign concept

Single-page homepage built with **Tailwind CSS v4 utility classes only** (no custom CSS).
Content, logo and images are taken from https://bhmsmiles.com/ (hotlinked).

## Files
- `index.html`: the page (semantic markup, Tailwind classes, Dentist JSON-LD)
- `assets/js/main.js`: behaviour only (sliders, reveal, gradients, form preview)
- `dist/tailwind.css`: prebuilt Tailwind output (rebuild with `npm run build`)
- `src/input.css`, `package.json`: Tailwind build setup

## Run
`dist/tailwind.css` is already built, so just open `index.html` in a browser.

## Rebuild the CSS after changing classes
```
npm install
npm run build      # or: npm run watch
```
Tailwind scans `index.html` and `assets/js/main.js` (see `src/input.css`).

## Performance notes
- Precompiled Tailwind CSS (no in-browser compiler), non-blocking fonts, preconnect + preload for the hero image.
- No blur filters; glows are radial gradients. Only transform/opacity are animated, and looping
  animations pause when off screen. Below-the-fold sections use `content-visibility:auto`.

## Before going live
- **Form is preview only.** It sends nothing. Connect it to a backend (the live site's
  form is at /contact/#appointmentRequestForm) and add a privacy / SMS consent notice.
- **Host images yourself.** Logo and photos are hotlinked from the clinic's CDN.
- **Address:** footer of the live site says 5520 Grove Blvd, Hoover, AL 35226, but its
  meta description says Birmingham, AL 35216. Confirm with the client.
- **Hours:** only Mon-Fri were published. "Open now" assumes Central time and closed weekends.
- Doctor links all go to /about/#meet-doctor (no individual doctor pages were found).
- Reviews are verbatim from the live site (original typos kept). Only two were published.
- Doctor credentials (DMD) come from the live site's headings.
