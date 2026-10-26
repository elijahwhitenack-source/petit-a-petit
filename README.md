# Petit à Petit

*Petit à petit, l'oiseau fait son nid* ("little by little, the bird builds its nest").

Petit à Petit is a private French-learning app for one beginner, built as a gift. It runs entirely on the device, with no accounts, no server and no analytics. The full build spec is `PETIT_A_PETIT_SPEC.md`, in the project folder next to this repo. Judgment calls are recorded in [DECISIONS.md](DECISIONS.md).

## Run it

```bash
npm ci
npm run dev        # local dev server
npm test           # unit tests (Vitest)
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build
```

## Deploy

Every push to `main` builds and deploys to GitHub Pages through `.github/workflows/deploy.yml`:
<https://elijahwhitenack-source.github.io/petit-a-petit/>

## Install on iPhone

1. Open the link above in **Safari**. Other iOS browsers can't install web apps.
2. Tap **Share**, then **Add to Home Screen**, then **Add**.
3. Open it from the home screen. It works offline from then on.

## Personal details

Fill in `src/config/personal.json` before handing it over: name, dream destination, gift note, signature and "about me". Values that still look like `[THIS]` are hidden in the app.
