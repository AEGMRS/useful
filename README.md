# USEFUL.

A sharp cut of the web: curated sites, a split-view fiche, saved stars, and local proposals.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:5173/

## Build

```bash
npm run build
npm run preview
```

The `dist/` folder is a static site. Drop it on [Cloudflare Pages](https://pages.cloudflare.com/), [Netlify](https://www.netlify.com/), or GitHub Pages.

Saved favorites and the proposal inbox use `localStorage` in each visitor’s browser. They persist on that device until the site data is cleared. They do not sync across phones.
