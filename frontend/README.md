# FrostGuard frontend

Choose **Try demo farm** on the homepage to open a sample farmer dashboard. Use **Create free account** to try the location, planting and account flow. See the [farmer journeys](docs/README.md) for the broader plan.

## Preview limits

- The default demo farm illustrates frost conditions. Saving a location enables Open-Meteo area weather. FrostGuard shows seven previous nights and three upcoming nights, using the coldest hour between 6 pm and 7 am IST. The forecast is cached by area for four hours. Example weather and offline saved forecasts carry separate warnings.
- Use fictional details. Practice accounts are local to this browser. Anyone using this browser can reopen a practice farm with its email. Passwords are discarded and there is no server authentication.
- Confirmed location, name, email, crops and checklist progress persist in local storage. Log out ends the session. Clear site data to remove saved farms.
- GPS is optional. Kheri, Karnal and a few nearby places can be selected locally. Other search terms go to Open-Meteo for place lookup. Location is sent for weather lookup after confirmation.
- Profile provides a frost simulation for the demo farm. With permission, the app can show a test notification on the same device. Automatic server delivery requires a backend.
- Speech playback and autoplay depend on browser permissions and installed voices. The homepage FAQ and Alerts provide text versions.
- The illustrated winter crop catalog includes wheat, barley, oats, pulses, oilseeds and winter vegetables. Farmers can add crops by name. Crop age uses the saved sowing date. The original four crops have reference growth windows. Other crops use the area forecast until a crop-specific window is available.

## Local development

Use Node.js 22.12 or later in the 22 series. From the repository root in the VS Code terminal, run

```sh
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite. Stop the server with Ctrl+C.

Visit `/design` in development to compare themes, sample risk levels and type in English, Hindi, Marathi and Punjabi.

## Production check

```sh
npm test
npm run build
npm run preview
```

Vite writes the static build to `dist/`. Configure the hosting service to serve `index.html` for application routes so a direct visit to `/alerts/sample` works after deployment.

For the browser smoke suite, run `npx playwright install chromium` and then `npm run test:smoke`. The suite starts an isolated production preview on port 4189 and uses controlled weather responses. To run against an existing Chrome installation, set `FROSTGUARD_BROWSER=chrome`.

The production build includes the manifest and service worker. Use the preview URL to test installation or offline access. Open it once while online to cache the app. Use HTTPS on a deployed host.

## Project layout

- `src/main.jsx` mounts React and the browser router.
- `src/App.jsx` connects public routes, signed-in navigation and the missing-page fallback.
- `src/pages/` contains the homepage, access forms, dashboard and component preview.
- `src/context.jsx` manages device preferences, local practice sessions and toasts.
- `src/farm.js` contains crop windows, place lookup and forecast samples.
- `src/locales/` contains the interface translations.
- `src/styles.css` loads Tailwind CSS, local fonts and the layouts in `src/app.css`.
