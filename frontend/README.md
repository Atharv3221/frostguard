# FrostGuard frontend

Choose **Try demo farm** on the homepage to open a sample farmer dashboard. Use **Create free account** to try the location, planting and account flow. See the [farmer journeys](docs/README.md) for the broader plan.

## How it uses the backend

The app talks to the FrostGuard backend in `backend/`. The endpoints are described in [docs/API.md](../docs/API.md) at the repository root, and all calls go through `src/api.js`.

- **Accounts:** sign up, log in and the demo farm use `/api/auth`. The token is kept in local storage and sent with every request. An expired token logs the farmer out.
- **Farm:** the name, email, location (`/api/preferences`), language and crops (`/api/crops`) are saved to the account. Changing the language while logged in saves it too.
- **Crops:** each crop is saved with the farm's location, because the backend's frost check uses it. The API cannot edit a crop, so changing a sowing date or the farm location adds the crop again and deletes the old one. That also deletes the old crop's server alerts.
- **Forecast:** `/api/forecast` gives seven past nights, tonight and two more. Wind and cloud cover are averages for each night (6 pm to 8 am IST). The app keeps a copy for four hours so it still works offline. If the backend is unreachable, it shows the saved copy or example weather, with a warning.
- **Alerts:** frost alerts from the backend's daily check (`/api/notifications`) are listed with the alerts the app works out from tonight's forecast. Opening one marks it read, and the Alerts tab shows the unread count. Server alert text is in English for now.
- **The demo farm** signs in as the shared, read-only demo account (**Demo User**), but its location and crops are kept only in this browser's local storage, never in the server database. On first use it gets two sample crops near Kheri, Karnal and no saved location. Its alerts come from `POST /api/crops/evaluate`, which works out each crop's frost risk tonight from the live forecast. Resetting it on Profile only resets this device.
- **This device only:** theme, checklist ticks, read-aloud, notification permission, test alerts and read marks on forecast alerts. The last loaded farm is also kept on the device, so the app opens offline.
- GPS is optional. Kheri, Karnal and a few nearby places can be selected locally. Other search terms go straight to Open-Meteo's place search.
- Profile provides a frost simulation for the demo farm. With permission, the app can show a test notification on the same device.
- Speech playback and autoplay depend on browser permissions and installed voices. The homepage FAQ and Alerts provide text versions.
- The illustrated winter crop catalog includes wheat, barley, oats, pulses, oilseeds and winter vegetables. Farmers can add crops by name. Crop age uses the saved sowing date. The original four crops have reference growth windows. Other crops use the area forecast until a crop-specific window is available.

## Local development

Use Node.js 22.12 or later in the 22 series. From the repository root in the VS Code terminal, run

```sh
cd frontend
npm ci
npm run dev
```

Start the backend first (it listens on port 8080 by default). Vite forwards every `/api` request to it, in both `npm run dev` and `npm run preview`, so there is no CORS setup in development. To use a backend at another address, set `FROSTGUARD_API`, for example `FROSTGUARD_API=http://localhost:9090 npm run dev`.

Open the local URL printed by Vite. Stop the server with Ctrl+C.

Visit `/design` in development to compare themes, sample risk levels and type in English and Hindi.

## Production check

```sh
npm test
npm run build
npm run preview
```

Vite writes the static build to `dist/`. The app uses hash routes such as `/#/alerts/sample`, so every page loads from `/` and refreshing works without a rewrite rule on the host. Old path links such as `/alerts/sample` redirect to their hash route when the host serves `index.html` for them.

When the frontend and backend are deployed on different addresses, build with `VITE_API_URL` set to the backend, for example `VITE_API_URL=https://api.example.com npm run build`, and add the frontend's address to the backend's `CORS_ALLOWED_ORIGINS`. Without `VITE_API_URL`, the app calls `/api` on its own address.

For the browser smoke suite, run `npx playwright install chromium` and then `npm run test:smoke`. The suite starts an isolated production preview on port 4189 and answers `/api` requests with an in-memory stand-in for the backend, so it needs neither the backend nor a database. To run against an existing Chrome installation, set `FROSTGUARD_BROWSER=chrome`.

The production build includes the manifest and service worker. Use the preview URL to test installation or offline access. Open it once while online to cache the app. Use HTTPS on a deployed host.

## Project layout

- `src/main.jsx` mounts React and the hash router, and redirects old path links like `/home` to `/#/home`.
- `src/App.jsx` connects public routes, signed-in navigation and the missing-page fallback.
- `src/pages/` contains the homepage, access forms, dashboard and component preview.
- `src/api.js` calls the backend and keeps the login token.
- `src/context.jsx` manages the session, the farm loaded from the backend, device-only settings and toasts.
- `src/farm.js` contains crop windows, place lookup and forecast samples.
- `src/weather.js` loads the forecast from the backend and caches it.
- `src/locales/` contains the interface translations.
- `src/styles.css` loads Tailwind CSS, local fonts and the layouts in `src/app.css`.
