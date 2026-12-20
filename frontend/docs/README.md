# FrostGuard Farmer Experience

**[← Back to README](../../README.md)** · **[Live App](https://frostguard-web-8i5idd.amplify.app/)** · **[Frontend Guide](../README.md)** · **[API Reference](../../docs/API.md)**

FrostGuard helps a farmer answer three questions before dark: **How cold will my field get tonight?** · **Which crops are vulnerable?** · **What can I do now?**

This document outlines the mobile-first farmer journeys, navigation, data rules, and review checklist. The district officer portal is outside this release.

---

## Entry & Registration

| Screen | Farmer's next action |
| --- | --- |
| **Homepage** | Read the core promise beside the field photo and sample frost warning. Choose **Create free account**, **Try demo farm**, or **Log in** in the header. |
| **Explore** | Preview how forecasts work, listen to a sample warning, read FAQs, and reach sign-up again. |
| **Location** | Request GPS or search for a village. Confirm place and district before saving. Keep search available if GPS is denied. |
| **Crops** | Browse or search the illustrated winter crop catalog, add missing crops by name, and set sowing dates. Multiple plantings and frost-sensitivity filtering are supported. |
| **Account** | Enter name, email, and password. Preserve location and crops when navigating back. |
| **Login** | Offer the demo farm with no credentials, alongside email/password login for registered accounts. |

---

## Signed-In Navigation

Uses five labelled tabs on mobile and a top navigation bar with avatar shortcuts and a two-column Home layout on desktop.

| Destination | Path | Main tasks |
| --- | --- | --- |
| **Home** | `/home` | Check tonight's risk, listen to the warning, complete evening actions, and compare the next 3 nights. |
| **Forecast** | `/forecast` | Explore temperature, wind, and cloud cover across 7 past nights, tonight, and 2 forecast nights. Wind and cloud cover are **nightly averages (6 pm to 8 am IST)**. |
| **My crops** | `/crops` | Review farm location, add plantings, compare ages and sensitive weeks, and confirm removal of a specific planting. |
| **Alerts** | `/alerts` | Browse newest first, check unread status, and open individual alerts at `/alerts/:id`. |
| **Profile** | `/profile` | Change location, language, theme, notification permissions, and voice autoplay. Reset the demo farm or log out. |

### On a Night With Frost Risk

1. Lead with risk level, forecast low, affected crop, and **Listen** (showing expected coldest hour when available).
2. Show up to two suggested actions. Checking an action on Home updates the same alert in Alerts, and vice versa.
3. Show the 3-night outlook and crop status with vulnerable plantings first, linking to Forecast and My crops.
4. Opening a warning marks it read and explains temperature, wind, cloud cover, and crop stage — keeping readable text visible during and after playback.

On a low-risk night, show a compact status followed by crops while keeping the forecast accessible. **Never present missing weather as low risk.**

---

## Data & Permissions

| Situation | Expected behaviour |
| --- | --- |
| **Demo mode** | Authenticates with the read-only shared demo account; keeps sample crops and history strictly on this device, labels simulated warnings, and supports one-click reset. |
| **Location confirmed** | Fetches Open-Meteo weather (via backend `/api/forecast`) for confirmed coordinates. Labels any sample fallback; never reuses another location's forecast. |
| **Offline** | Shows cached screens and the last matching forecast with timestamp and stale-data warning. Provides a retry action if unavailable. |
| **Alerts enabled** | Requests notification permission only after a user action. Supports same-device notifications for simulations; keeps in-app alerts usable if denied. |
| **Voice** | Uses browser speech synthesis in the selected language, with fallback languages when available and a persistent readable transcript. |
| **Scheduled backend check** | Runs daily at **14:30 IST** (`frostguard.alert.cron=0 30 14 * * *`, `Asia/Kolkata`) on the server to generate alerts for saved crops. |

### Location Lookup Note

During sign-up, farmers choose a village before an account token exists. Local village presets (`Kheri, Karnal` and nearby areas) work offline, and other queries use Open-Meteo's public place search directly on the client. Once sign-up succeeds, confirmed coordinates and plantings are saved through the authenticated backend endpoints.

---

## Shared Interface Standards

- **Languages:** Default to device language (falling back to English). Keep **English**, **हिंदी**, **मराठी**, and **ਪੰਜਾਬੀ** selectable on every screen, displaying one language at a time.
- **Themes:** Follow system preference until overridden, persisting choices across sessions (`#E5EEDA` sage / `#101C13` forest palette).
- **Typography & Icons:** `DM Sans`, `Bricolage Grotesque`, `Noto Sans Devanagari`, `Noto Sans Gurmukhi`, and Phosphor icons with filled active states.
- **Accessibility:** Minimum `44px` touch targets, visible keyboard focus, labelled risk indicators, and room for expanded translated labels.
- **Feedback:** Brief success toasts, inline validation errors, persistent frost warnings, and confirmation before deleting plantings or resetting demo data.

---

## QA Review Path

Test the installable PWA on phone, tablet, and desktop across light/dark themes, all four languages, and keyboard navigation:

- Homepage → demo farm → simulate frost → open alert → listen → complete an action → verify Home → reset.
- Registration → deny GPS → search and confirm a village → add two plantings → complete sign-up → remove one planting.
- Change location → check forecast source → go offline → verify timestamp and stale warning → reconnect.
- Switch language and theme → reopen the app → verify saved preferences → log out.
