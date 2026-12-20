# FrostGuard Frontend

**[← Back to README](../README.md)** · **[Live App](https://frostguard-web-8i5idd.amplify.app/)** · **[API Reference](../docs/API.md)** · **[Farmer Experience Plan](./docs/README.md)**

React 19 + Vite 8 + Tailwind CSS v4 Progressive Web App for farmers. Choose **Try demo farm** on the homepage to explore a sample dashboard immediately, or **Create free account** to walk through location setup, planting, and authentication.

---

## Backend Integration

All API calls go through `src/api.js` against the Spring Boot backend in `backend/` (documented in [`docs/API.md`](../docs/API.md)):

| Area | Behaviour |
| --- | --- |
| **Accounts & auth** | Sign up, log in, and demo login use `/api/auth`. The JWT is stored in `localStorage` and sent as `Authorization: Bearer <token>`. Expired tokens sign the user out automatically. |
| **Farm & preferences** | Name, email, location (`/api/preferences`), language, and saved crops (`/api/crops`) persist to the user account. Changing language while logged in syncs to the backend. |
| **Crops** | Each crop stores the farm's coordinates. Because the API has no edit endpoint, changing a sowing date or location re-adds the crop and deletes the previous record (along with its server alerts). |
| **Forecast** | `/api/forecast` returns 7 past nights, tonight, and 2 forecast nights. Wind and cloud cover are nightly averages (6 pm to 8 am IST). Cached locally for 4 hours for offline fallback; unreachable backends fall back to the cached copy or labeled sample weather. |
| **Alerts** | Server alerts from `/api/notifications` merge with forecast-derived alerts. Opening an alert marks it read and updates the unread badge. Server alert text is currently in English. |
| **Demo farm** | Authenticates as the shared read-only demo account (`demo@frostguard.app`). Locations and crops live exclusively in browser `localStorage` (starting with two sample crops near Kheri, Karnal) and evaluate live risk via `POST /api/crops/evaluate`. Resetting on Profile clears only this device. |
| **Device-only state** | Theme preference, checklist ticks, read-aloud toggle, notification permission, test alerts, read marks for forecast alerts, and last loaded farm snapshot (for offline startup). |

### Additional Notes

- **Location & GPS:** GPS is optional. Kheri, Karnal and nearby presets are available locally; other queries use Open-Meteo's place search directly.
- **Voice & notifications:** Profile includes a frost simulation for the demo farm with optional browser notifications. Speech synthesis uses installed browser voices with persistent text transcripts.
- **Crop catalog:** 18 illustrated winter crops (grains, pulses, oilseeds, and vegetables) plus custom crop entry by name. Crop age is computed from the saved sowing date; reference growth windows apply to core rabi crops while others use the area forecast.

---

## Local Development

Requires **Node.js 22.12+** (or `^20.19.0`) and `npm`.

```sh
cd frontend
npm ci
npm run dev
```

Start the backend first (default port `8080`). Vite proxies all `/api/*` requests in both `dev` and `preview` modes so no CORS setup is needed locally. Override the target backend with:

```sh
FROSTGUARD_API=http://localhost:9090 npm run dev
```

> Visit `/design` in development to compare themes, sample risk states, and typography across English, Hindi, Marathi, and Punjabi.

---

## Verification & Production Build

```sh
npm test       # Node built-in unit tests (catalog & forecast)
npm run build  # Production bundle + versioned service worker in dist/
npm run preview
```

### Browser Smoke & Accessibility Suite

Runs an isolated production preview on port `4189` with an in-memory `/api` mock (no backend or database required):

```sh
npx playwright install chromium
npm run test:smoke
```

To reuse an existing Chrome binary, run `FROSTGUARD_BROWSER=chrome npm run test:smoke`.

### Deployment Notes

- Vite outputs static assets plus a content-hashed `sw.js` and `manifest.webmanifest` to `dist/`.
- Configure SPA fallback routing so direct visits (e.g., `/alerts/sample`) serve `index.html`.
- When hosted on a separate origin (such as [AWS Amplify](https://frostguard-web-8i5idd.amplify.app/)), build with `VITE_API_URL=https://api.example.com npm run build` and add the frontend origin to the backend's `CORS_ALLOWED_ORIGINS`.
- Serve over HTTPS so service worker caching, offline access, and PWA installation work.

---

## Project Layout

| Path | Responsibility |
| --- | --- |
| `src/main.jsx` | Mounts React and BrowserRouter |
| `src/App.jsx` | Public routes, signed-in navigation, and 404 fallback |
| `src/pages/` | Landing, Access (login/signup), Dashboard, Forecast, MyCrops, Alerts, Profile, DesignSystem |
| `src/components/` | CropPicker, CropArt, Voice, Install, Appearance, Controls, FieldPhoto |
| `src/api.js` | Backend REST client and JWT token persistence |
| `src/context.jsx` | Session, farm state, demo mode, device settings, and toast provider |
| `src/farm.js` | Growth windows, local village lookup, and sample forecasts |
| `src/cropCatalog.js` | 18-crop winter catalog and localized fuzzy matching |
| `src/alerts.js` | Client-side frost alert synthesis and read-state tracking |
| `src/weather.js` | Forecast fetching and 4-hour local cache |
| `src/locales/` | UI translations (`en.json`, `hi.json`, `mr.json`, `pa.json`) |
| `src/styles.css` | Tailwind CSS v4 entry, variable fonts, and layout stylesheets |
| `sw.js` | Service worker template (versioned and precached on build) |
| `tests/` | Unit tests for catalog and forecast logic |
| `smoke/` | Playwright + Axe end-to-end smoke suite |
