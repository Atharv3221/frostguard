# FrostGuard farmer experience

FrostGuard helps a farmer answer three questions before dark. How cold will my field get tonight? Which crops are vulnerable? What can I do now?

This is the Step 1 plan for a mobile-first web app. The HTML mockup guides the journeys, the Figma file guides the visual style, and the API reference defines the data contract. The district officer portal is outside this release.

## Entry and registration

| Screen | Farmer's next action |
| --- | --- |
| Homepage | Read a short promise beside the field photo and an example frost warning. Choose **Create free account**, **Try demo farm**, or **Log in** in the header. |
| Explore | See how forecasts work, listen to a sample warning, read FAQs and reach the sign-up button again. |
| Location | Request GPS or search for a village. Confirm the place and district before saving. If GPS is denied, keep search available. |
| Crops | Browse or search the illustrated winter crop catalog, enter a missing crop by name, and add its sowing date. Multiple plantings are supported. Farmers can edit dates and filter plantings by known frost sensitivity. |
| Account | Enter a username, email and password. Preserve location and crops when moving back. Label practice registration clearly and discard passwords. |
| Login | Offer the demo farm without credentials. Only present real account authentication as available when the API is connected. |

## Signed-in navigation

Use five labelled tabs on mobile. On desktop, use a top navigation bar with avatar shortcuts and a two-column Home view. The following paths are proposed for React Router.

| Destination | Path | Main tasks |
| --- | --- | --- |
| Home | `/home` | Check tonight's risk, listen to the warning, complete actions and compare the next three nights. |
| Forecast | `/forecast` | Explore temperature, wind and cloud cover across seven past and three forecast nights, including tonight. Wind and cloud measurements correspond to the coldest hour. |
| My crops | `/crops` | Review farm location, add plantings, compare ages and sensitive weeks, and confirm removal of a specific planting. |
| Alerts | `/alerts` | Browse newest first, see unread status and open a warning at `/alerts/:id`. |
| Profile | `/profile` | Change location, language, theme, notification permissions and voice autoplay. Reset the demo farm or log out. |

### A night with frost risk

1. Lead with the risk level, forecast low, affected crop and **Listen**. Show the expected coldest hour when available.
2. Show up to two suggested actions. Checking an action on Home updates the same alert in Alerts, and vice versa.
3. Show the three-night outlook and crop status, with vulnerable plantings first. Link to Forecast and My crops.
4. Opening the warning marks it read. Explain the temperature, wind, cloud cover and crop stage. Keep the text available during and after playback.

On a low-risk night, show a compact status followed by the crops. Keep the forecast accessible. Never present missing weather as low risk.

## Data and permissions

| Situation | Expected behaviour |
| --- | --- |
| Demo | Start with sample crops and history stored on this device. Label simulated warnings, add them to history and allow a reset. |
| Location confirmed | Fetch Open-Meteo weather for the confirmed coordinates. Label any sample fallback. Never reuse another location's forecast. |
| Offline | Show cached screens and the last matching forecast with its timestamp and a stale-data warning. If unavailable, show a retry action. |
| Alerts enabled | Ask for permission after a user action. Offer same-device notifications for simulations. Keep in-app alerts usable if permission is denied. |
| Voice | Use browser speech in the selected language. If unavailable, offer Hindi or English when installed. Keep a readable transcript even without speech support. |
| Connected service | Switch to the documented API for accounts, saved crops, forecast, alert history, push delivery and voice clips. The scheduled check runs at 4:30 pm IST on the server. |

### Integration decision before live sign-up

The farmer chooses a village before creating an account. The current API protects `GET /places/search` with a token. Use public place search or sample villages for the preview. Confirm the live lookup approach before connecting registration. Keep the choices in the form until sign-up succeeds, then save the location and plantings through the authenticated endpoints.

## Shared interface

- Follow the device language on first use, defaulting to English. Keep English, हिंदी, मराठी and ਪੰਜਾਬੀ selectable on every screen. Display one language at a time.
- Follow the device theme until the farmer chooses one. Remember overrides. Use sage `#E5EEDA` and forest `#101C13` backgrounds with readable text and labelled risk indicators.
- Use DM Sans, Noto Sans for Indic scripts, and Phosphor icons with filled active states. Keep touch targets at least 44 pixels, visible keyboard focus and room for translated labels.
- Use brief success toasts, inline errors and persistent frost warnings. Confirm before removing a planting or resetting the demo.

## Review path

Test the installable web app on phone, tablet and desktop in both themes and all four languages. Repeat the core journeys with keyboard navigation.

- Homepage → demo farm → simulate frost → open alert → listen → complete an action → verify Home → reset.
- Registration → deny GPS → search and confirm a village → add two plantings → finish practice registration → remove one planting.
- Change location → check the forecast source → go offline → verify the timestamp and warning → reconnect.
- Switch language and theme → reopen the app → check saved preferences → log out.
