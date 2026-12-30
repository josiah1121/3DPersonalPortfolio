# Josiah Clark

Personal site for [josiahclark.com](https://josiahclark.com).

This is a static, mobile-first portfolio. It introduces Josiah as a builder and developer, features StrikeZone as the flagship project, and lists other software work plus contact links. Light and dark modes follow the system setting, with a toggle in the header.

## Local development

```bash
npm install
npm run dev
```

```bash
npm test
npm run build
npm run preview
```

## Deploy

GitHub Pages is published by `.github/workflows/ci.yaml` when `main` is updated. The custom domain stays `josiahclark.com` through `public/CNAME`. The workflow builds the Vite site into `dist/` and deploys that artifact.

## Placeholders to fill in

- Short bio on the first screen
- Headshot
- Email
- LinkedIn URL
- Optional StrikeZone App Store screenshots
- Current role, if you want it public
