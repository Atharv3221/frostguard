<div align="center">

# ❄️ FrostGuard

**Crop-aware frost warnings for farmers — delivered the evening before, in your own language.**

[![Live App](https://img.shields.io/badge/Live%20App-AWS%20Amplify-31652E?style=for-the-badge&logo=awsamplify&logoColor=white)](https://frostguard-web-8i5idd.amplify.app/)
[![AWS](https://img.shields.io/badge/AWS-ap--south--1-FF9900?style=for-the-badge&logo=amazonwebservices&logoColor=white)](#aws-services-used)
[![Demo Video](https://img.shields.io/badge/Demo%20Video-YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/W8K3HHxxVog)
[![DEV.to Post](https://img.shields.io/badge/Blog%20Post-DEV.to-0A0A0A?style=for-the-badge&logo=devdotto&logoColor=white)](https://dev.to/lidiya_26_01/how-we-built-frostguard-crop-aware-frost-alerts-for-farmers-using-react-spring-boot-aws-4elg)
[![Frontend](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=101C13)](./frontend)
[![Backend](https://img.shields.io/badge/Spring%20Boot-4.2-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)](./backend)
[![Java](https://img.shields.io/badge/Java-21-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)](./backend/pom.xml)
[![License: MIT](https://img.shields.io/badge/License-MIT-E5EEDA?style=for-the-badge&labelColor=101C13)](./LICENSE)

**[🌐 Open Live App](https://frostguard-web-8i5idd.amplify.app/)** · **[▶️ Demo Video](https://youtu.be/W8K3HHxxVog)** · **[📝 Blog Post](https://dev.to/lidiya_26_01/how-we-built-frostguard-crop-aware-frost-alerts-for-farmers-using-react-spring-boot-aws-4elg)** · **[Audio & Voice](#audio--voice-alerts)** · **[API Reference](./docs/API.md)** · **[Frontend Guide](./frontend/README.md)** · **[UX Plan](./frontend/docs/README.md)** · **[Report Bug](https://github.com/Atharv3221/frostguard/issues)**

</div>

---

## Live Application

👉 **Try FrostGuard live:** **[https://frostguard-web-8i5idd.amplify.app/](https://frostguard-web-8i5idd.amplify.app/)**

📝 **Read the build story:** **[How we built FrostGuard: crop-aware frost alerts for farmers using React, Spring Boot & AWS](https://dev.to/lidiya_26_01/how-we-built-frostguard-crop-aware-frost-alerts-for-farmers-using-react-spring-boot-aws-4elg)** *(DEV.to)*

<div align="center">

[![Watch the FrostGuard Live Demo Video on YouTube](https://img.youtube.com/vi/W8K3HHxxVog/hqdefault.jpg)](https://youtu.be/W8K3HHxxVog)

**[▶️ Watch the live demo on YouTube](https://youtu.be/W8K3HHxxVog)**

</div>

No account is required to explore — select **Try demo farm** on the homepage to open a sample farm with live night-by-night frost evaluations, multilingual warnings, voice playback, and an evening action checklist.

> **Demo account note:** The demo flow authenticates against the shared read-only demo account (`demo@frostguard.app`). Demo farm locations and plantings stay strictly in your browser's `localStorage` and are evaluated on the fly via `POST /api/crops/evaluate` without modifying the database.

---

## Screenshots

Captured directly from the live deployment at **[frostguard-web-8i5idd.amplify.app](https://frostguard-web-8i5idd.amplify.app/)**:

### Landing Page (Light & Dark Themes)

| Light Theme | Dark Theme |
| :---: | :---: |
| ![FrostGuard Landing Page - Light Mode](./docs/screenshots/landing-desktop.png) | ![FrostGuard Landing Page - Dark Mode](./docs/screenshots/landing-dark.png) |

### Farmer Dashboard & Multilingual Support

| Demo Dashboard (English) | Demo Dashboard (हिंदी) |
| :---: | :---: |
| ![FrostGuard Dashboard - English](./docs/screenshots/dashboard.png) | ![FrostGuard Dashboard - Hindi](./docs/screenshots/dashboard-hi.png) |

### 10-Night Forecast & Crop Tracking

| Forecast Chart (7 Past + 3 Upcoming Nights) | My Crops & Sensitive Growth Windows |
| :---: | :---: |
| ![FrostGuard Forecast](./docs/screenshots/forecast.png) | ![FrostGuard My Crops](./docs/screenshots/crops.png) |

### Alerts & Mobile Experience

| Alerts Inbox | Mobile View (390×844 PWA) |
| :---: | :---: |
| ![FrostGuard Alerts](./docs/screenshots/alerts.png) | <img src="./docs/screenshots/mobile-home.png" alt="FrostGuard Mobile Home" width="260" /> |

---

## Why FrostGuard?

FrostGuard helps farmers answer three questions before dark:

1. **How cold will my field get tonight?** — Tracks overnight lows, wind speed, cloud cover, humidity, and top-layer soil moisture from 18:00 to 08:00 local time.
2. **Which crops are actually vulnerable?** — Evaluates each planting against its real growth stage calculated from its sowing date, avoiding false alarms for frost-hardy stages (e.g., wheat prior to heading).
3. **What can I do right now?** — Surfaces up to two actionable, condition-specific steps (light irrigation, covering young plants, securing covers in wind, or checking potato leaves for blight) with readable text and spoken voice alerts.

---

## Key Features

- **Stage-Aware Frost Risk Engine** — Combines overnight temperature, wind speed, cloud cover, humidity, soil moisture, and a multi-night cold-spell check with crop-specific vulnerability calendars.
- **10-Night Forecast Window** — Displays 7 past nights, tonight, and the next 2 forecast nights using [Open-Meteo](https://open-meteo.com/) hourly data snapped to a `0.05°` (~5.5 km) grid cell and cached in memory for 4 hours.
- **Automated Daily Checks** — Runs a scheduled Spring Boot job daily at `14:30 IST` (`frostguard.alert.cron`, `Asia/Kolkata`), creating at most one alert per crop per day when risk reaches `WATCH` or `ALERT`.
- **Multilingual Farmer Experience** — Full UI in **English (`en`)** and **हिंदी (`hi`)**.
- **Localized Alerts & Neural Voice Clips** — Translates alerts from English to **Hindi** with **Amazon Translate** and synthesizes spoken MP3 clips using **Amazon Polly** (voice: **Kajal**), stored in **Amazon S3** and served via 10-minute presigned URLs (with automatic fallback to browser speech synthesis and persistent text transcripts).
- **Installable PWA with Cached Forecasts** — Includes a web app manifest, install prompt, service worker for caching the app shell, and a 4-hour local forecast cache with stale-data warnings when the network drops.
- **18-Crop Illustrated Winter Catalog** — Covers grains (`wheat`, `barley`, `oats`), pulses (`chickpea`, `pea`, `lentil`), oilseeds (`mustard`, `linseed`, `safflower`), and winter vegetables (`potato`, `tomato`, `cabbage`, `cauliflower`, `carrot`, `radish`, `onion`, `garlic`, `spinach`), plus custom crop entry by name.
- **Accessible & Theme-Aware** — Responsive mobile-first layout with 5-tab mobile navigation, desktop top bar, `system` / `light` / `dark` themes (`#E5EEDA` sage / `#101C13` forest palette), variable fonts (`DM Sans`, `Bricolage Grotesque`, `Noto Sans Devanagari`), 44px touch targets, and automated Axe accessibility checks.
- **Stateless JWT Security** — HS256 JWT authentication (7-day expiry by default), BCrypt password hashing, strict per-user data isolation, and RFC 9457 Problem Details error responses.

---

## Architecture

FrostGuard separates its installable farmer PWA from a stateless Spring Boot REST API hosted in **`ap-south-1` (Mumbai)** on AWS.

### Application Architecture

![FrostGuard Application Architecture](./docs/images/app-architecture.png)

- **Frontend (`React 19 + Vite 8`)** — Manages English/Hindi language context, renders the farmer views (`Landing`, `Login`, `Home`, `Forecast`, `My Crops`, `Alerts`, `Profile`), handles the `Voice` component's **Listen** control, and sends authenticated `fetch` requests with JWTs through `api.js` over HTTPS.
- **Security & Controllers (`Spring Boot 4.2`)** — A stateless Spring Security JWT filter and CORS policy protect six REST controllers: **Auth**, **Crops**, **Forecast**, **Preferences**, **Notifications**, and **Voice**.
- **Services Layer** — Orchestrates authentication (`AuthService` + `JwtTokenService`), alerts (`NotificationService`), cached weather lookups (`ForecastService` on a `0.05°` / `~5.5 km` grid cell), scheduled daily checks (`FrostAlertService` at **14:30 IST**), English-to-Hindi translation (`TranslationService` via **Amazon Translate**), and voice synthesis/caching (`VoiceService` via **Amazon Polly** + **Amazon S3**).
- **Frost Risk Engine** — Combines `NightAggregator` (18:00–08:00 IST overnight window), `CropCalendar` (growth stages from sowing date), and `FrostRiskEngine` (situation, risk level, modifiers, and advice tips).
- **Persistence & External APIs** — Spring Data JPA repositories read/write users, preferences, crops, and notifications in **PostgreSQL**; weather comes from **Open-Meteo**; translations and voice clips are powered by **Amazon Translate**, **Amazon Polly**, and **Amazon S3**.

### AWS Cloud Architecture (`ap-south-1`, Mumbai)

![FrostGuard AWS Architecture](./docs/images/aws-architecture.png)

1. **Open app (`AWS Amplify Hosting`)** — Serves the static React/Vite HTML, JS, CSS, PWA manifest, and service worker over HTTPS at [`frostguard-web-8i5idd.amplify.app`](https://frostguard-web-8i5idd.amplify.app/).
2. **API calls + JWT (`Amazon API Gateway · HTTP API`)** — Terminates HTTPS requests from the farmer's browser and proxies them securely to the backend.
3. **Backend compute & database (`Amazon VPC`)** — **AWS Elastic Beanstalk** runs the Spring Boot backend on EC2 inside the VPC, connecting to **Amazon RDS PostgreSQL** for persistent storage.
4. **Permissions (`AWS IAM Instance Role`)** — Grants the Elastic Beanstalk EC2 instance scoped permissions to call **Amazon Translate**, **Amazon Polly**, and **Amazon S3** with no hardcoded AWS credentials.
5. **Multilingual voice pipeline (`Amazon Translate` → `Amazon Polly` → `Amazon S3`)** — Translates English alerts to Hindi (`English → Hindi`), generates MP3 clips with Polly's **Kajal** voice, stores them in **Amazon S3**, and returns **10-minute presigned URLs** so the browser streams audio directly from S3 (cached by language + text to avoid duplicate Polly calls).
6. **Weather ingestion (`Open-Meteo`)** — Outbound requests fetch hourly weather metrics (`temperature_2m`, `wind_speed_10m`, `cloud_cover`, `relative_humidity_2m`, `soil_moisture_0_to_1cm`) snapped to a `0.05°` (`~5.5 km`) grid cell with a 4-hour in-memory cache.

| Architectural Choice | Why |
| --- | --- |
| **0.05° (~5.5 km) grid cell snapping** | Nearby farms share one cached Open-Meteo call, minimizing upstream API load and latency. |
| **4-hour cache + stale fallback** | If Open-Meteo is temporarily unreachable, today's cached forecast is served with `stale: true` instead of failing. |
| **Cached Polly clips + S3 presigned URLs** | Repeating phrases are served straight from S3 via 10-minute presigned links without regenerating audio in Polly. |
| **Client-side demo isolation** | Demo users authenticate via a read-only shared account (`demo@frostguard.app`); demo crops live in `localStorage` and use `POST /api/crops/evaluate`. |
| **Cached app shell service worker** | Vite emits a content-hashed `sw.js` caching the app shell so farmers can still view previously cached screens on weak rural networks. |
| **Stateless JWT + Problem Details** | No server sessions are required; every error returns consistent RFC 9457 `application/problem+json` payloads. |

---

## How Frost Risk Is Calculated

The risk engine (`backend/.../engine/FrostRiskEngine.java`) aggregates hourly Open-Meteo metrics (`temperature_2m`, `wind_speed_10m`, `cloud_cover`, `relative_humidity_2m`, `soil_moisture_0_to_1cm`) for each night (**18:00–08:00**, requiring ≥ 10 hours of temperature data).

### Risk Situations & Levels

| Situation | Condition | Risk Level | Alert Created? |
| --- | --- | --- | :---: |
| `WINDY_COLD_WAVE` | Min temp `≤ 4.0°C` and avg wind `≥ 3.0 m/s` | `ALERT` | Yes |
| `CLEAR_NIGHT_FROST` | Min temp `≤ 2.0°C`, **or** (`≤ 4.0°C` with cloud `< 20%` and wind `< 2.0 m/s`) | `ALERT` | Yes |
| `FROST_WATCH` | Min temp `≤ 4.0°C` (not matching alert conditions) | `WATCH` | Yes |
| `FOGGY_COLD` | Min temp `≤ 6.0°C` with cloud `≥ 70%` and humidity `≥ 90%` | `INFO` | No (potato blight advice only) |
| `NONE` | Above thresholds, or crop is in a `NOT_SENSITIVE` growth stage | `NONE` | No |

### Risk Modifiers (applied on `WATCH` / `ALERT`)

| Modifier | Condition | Effect |
| --- | --- | --- |
| `COLD_SPELL` | `≥ 2` upcoming nights (tonight + next 2) at `WATCH` or `ALERT` | Advises repeating light evening irrigation while cold lasts |
| `DRY_SOIL` | Top 1 cm soil moisture `< 0.15 m³/m³` | Prioritizes urgent evening irrigation warning before dark |

### Crop Sensitivity Calendar

Week ranges (`from` inclusive, `to` exclusive) defined in `CropCalendar.java` for north Indian rabi crops:

| Crop | `NOT_SENSITIVE` | `SEEDLING` | `VEGETATIVE` | `FLOWERING` | Past Last Week |
| --- | :---: | :---: | :---: | :---: | :---: |
| **Potato** | Weeks 0–2 | Weeks 2–5 | Weeks 5–14 | — | `NOT_SENSITIVE` |
| **Mustard** | — | Weeks 0–4 | Weeks 4–7 | Weeks 7–13 | `NOT_SENSITIVE` |
| **Chickpea** | — | Weeks 0–4 | Weeks 4–8 | Weeks 8–15 | `NOT_SENSITIVE` |
| **Tomato** | — | Weeks 0–4 | Weeks 4–8 | Weeks 8–17 | `NOT_SENSITIVE` |
| **Wheat** | Weeks 0–11 | — | — | Weeks 11–15 | `NOT_SENSITIVE` |
| **Other crops** | — | — | Always assumed vulnerable | — | `VEGETATIVE` |

### Actionable Advice Catalog

Based on IMD cold-wave / ground-frost guidelines and district agromet advisories (`Suggestion.java`):

- Light evening irrigation (standard, dry-soil priority, or multi-night cold-spell repeat)
- Cover young plants and nursery beds with straw, polythene, or gunny bags before dark
- Tie down covers during windy cold waves & avoid spraying in high wind
- Consult your local KVK about a frost-protection spray during flowering
- Check potato leaves for dark spots during foggy, cold, damp conditions

---

## Audio & Voice Alerts

FrostGuard turns written frost warnings and evening action tips into spoken audio so farmers can listen hands-free in the field — powered by **Amazon Translate**, **Amazon Polly**, and **Amazon S3** in `ap-south-1` (Mumbai).

### How It Works

1. **Translation (`Amazon Translate`)** — When the daily `14:30 IST` alert job creates a notification, it reads the farmer's saved language preference and translates English warnings and suggestions into **Hindi (`HI`)** when selected (falling back to English if translation fails).
2. **Neural Speech (`Amazon Polly`)** — Generates natural-sounding MP3 clips using the **Kajal** voice for both **English (`EN`)** and **Hindi (`HI`)**.
3. **Storage & Streaming (`Amazon S3`)** — Uploads MP3 files to the bucket configured by `AUDIO_BUCKET` and returns **10-minute presigned S3 URLs** so the browser streams audio straight from S3. Access is authorized through the Elastic Beanstalk EC2 **IAM instance role** with no hardcoded AWS credentials.
4. **Resilient Playback (`Voice` component)** — If server audio is unavailable (for example, offline or when `AUDIO_BUCKET` is unset locally), the **Listen** control falls back to browser speech synthesis while keeping the full readable transcript on screen.

### Two Voice Flows

| Flow | Endpoint | Who Can Use It | Notes |
| --- | --- | --- | --- |
| **Alert audio** | `GET /api/notifications/{id}/audio` | Account owner | Returns a 10-minute presigned MP3 URL for a notification's pre-generated clip (`audioKey` is set when ready, `null` if unavailable). |
| **On-demand speech** | `POST /api/voice` | Any logged-in user *(incl. demo)* | Accepts `{ "text": "...", "language": "EN" \| "HI" }` (max **600 characters**). Cached in S3 by language + text so repeat phrases do not call Polly again. |

> **Example:** Calling `POST /api/voice` with `{ "text": "Frost likely tonight. Irrigate the field in the evening.", "language": "HI" }` returns `{ "url": "https://<bucket>.s3.ap-south-1.amazonaws.com/voice/hi/...mp3?X-Amz-..." }`. See **[`docs/API.md`](./docs/API.md#voice)** for full request/response details and error codes.

---

## Tech Stack

| Layer | Technologies | Purpose |
| --- | --- | --- |
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, React Router 7 | Mobile-first farmer SPA with fast builds and route-based navigation |
| **UI & Motion** | Phosphor Icons, GSAP, Fontsource Variable (`DM Sans`, `Bricolage Grotesque`, `Noto Sans Devanagari`) | Crisp iconography, subtle transitions, and legible English/Hindi typography |
| **Offline & Speech Fallback** | Service Worker PWA (`sw.js`), Web App Manifest, Web Speech API | Installable offline shell, 4-hour local forecast cache, and fallback voice playback |
| **Backend** | Java 21, Spring Boot 4.2.1, Spring WebMVC, Spring Data JPA, Bean Validation | Stateless REST API, 14:30 IST scheduled frost checks, and validated request DTOs |
| **Security & Auth** | Spring Security, OAuth2 Resource Server (HS256 JWT), BCrypt | Stateless token auth (7-day expiry), per-user isolation, and RFC 9457 error responses |
| **Database** | PostgreSQL (production), H2 (in-memory tests) | Stores users, preferences, crop plantings, and frost alert notifications |
| **Weather & Geocoding** | Open-Meteo Forecast API & Place Search | Hourly weather ingestion snapped to `0.05°` (~5.5 km) grid cells and location lookup |
| **Testing & QA** | JUnit / Spring Boot Test, Node built-in test runner (`node --test`), Playwright + `@axe-core/playwright` | Risk engine & API tests, catalog/forecast unit tests, and automated browser accessibility checks |

## AWS Services Used

FrostGuard is deployed in **`ap-south-1` (Mumbai)** with zero hardcoded AWS credentials:

| AWS Service | Role in FrostGuard |
| --- | --- |
| **AWS Amplify Hosting** | Builds and serves the React/Vite PWA, manifest, and service worker over HTTPS at [`frostguard-web-8i5idd.amplify.app`](https://frostguard-web-8i5idd.amplify.app/). |
| **Amazon API Gateway (HTTP API)** | Terminates HTTPS API traffic from the browser and proxies requests (with JWT headers) to the backend. |
| **AWS Elastic Beanstalk (EC2)** | Hosts and manages the Spring Boot 4.2 (Java 21) REST API and daily `14:30 IST` alert scheduler. |
| **Amazon VPC** | Isolates backend compute (Elastic Beanstalk) and database (RDS PostgreSQL) networking. |
| **Amazon RDS for PostgreSQL** | Managed relational database storing accounts, language/location preferences, crops, and alerts. |
| **AWS IAM (Instance Role)** | Grants the Elastic Beanstalk EC2 instance scoped permissions for Translate, Polly, and S3 without static access keys. |
| **Amazon Translate** | Translates frost warnings and evening action suggestions from English to **Hindi** (`en → hi`) when alerts are created. |
| **Amazon Polly** | Synthesizes natural-sounding MP3 voice clips in **English (`EN`)** and **Hindi (`HI`)** using the **Kajal** voice. |
| **Amazon S3** | Stores pre-generated alert clips and cached on-demand voice clips (`voice/{lang}/...mp3`), served via **10-minute presigned URLs**. |

---

## API Overview

All endpoints are served under `/api` as JSON. Protected routes require `Authorization: Bearer <token>`. Errors follow RFC 9457 Problem Details (`application/problem+json`).

| Method | Endpoint | Auth | Description |
| --- | --- | :---: | --- |
| `POST` | `/api/auth/signup` | Public | Register a new farmer account and return a JWT |
| `POST` | `/api/auth/login` | Public | Authenticate with email and password |
| `POST` | `/api/auth/demo` | Public | Issue a token for the read-only shared demo user |
| `GET` | `/api/auth/me` | Bearer | Fetch the current authenticated user |
| `GET` | `/api/forecast?lat=&lon=` | Bearer | Return 7 past nights, tonight, and 2 forecast nights |
| `GET` | `/api/crops` | Bearer | List the user's saved crops (with computed stage) |
| `POST` | `/api/crops` | Bearer | Add a crop planting *(403 for demo user)* |
| `POST` | `/api/crops/evaluate` | Bearer | Evaluate tonight's frost risk without saving *(used by demo mode)* |
| `GET` | `/api/crops/{id}/evaluation` | Bearer | Evaluate tonight's frost risk for a saved crop |
| `DELETE` | `/api/crops/{id}` | Bearer | Delete a crop and its notifications |
| `GET` | `/api/preferences` | Bearer | Retrieve language and farm location preferences |
| `PUT` | `/api/preferences` | Bearer | Save language (`EN`, `HI`) and location *(403 for demo user)* |
| `GET` | `/api/notifications` | Bearer | List frost alerts, newest first |
| `GET` | `/api/notifications/unread-count` | Bearer | Return unread notification count |
| `GET` | `/api/notifications/{id}/audio` | Bearer | Return a 10-minute presigned S3 MP3 URL for an alert's voice clip |
| `PATCH` | `/api/notifications/{id}/read` | Bearer | Mark one notification as read |
| `PATCH` | `/api/notifications/read-all` | Bearer | Mark all notifications as read |
| `POST` | `/api/voice` | Bearer | Synthesize short text (`EN`/`HI`, ≤ 600 chars) via Amazon Polly & return a cached 10-min presigned S3 MP3 URL |

See **[`docs/API.md`](./docs/API.md)** for full request/response schemas, validation rules, and error codes.

---

## Project Structure

```text
frostguard/
├── backend/                     # Spring Boot 4.2 (Java 21) REST API & scheduler
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd
│   └── src/
│       ├── main/java/io/github/atharv3221/frostguard/
│       │   ├── client/          # Open-Meteo REST client & response DTOs
│       │   ├── config/          # AwsConfig, SecurityConfig, TimeConfig
│       │   ├── controller/      # Auth, Crop, Forecast, Notification, Preferences, Voice
│       │   ├── dto/             # API request & response records (incl. VoiceRequest)
│       │   ├── engine/          # CropCalendar, FrostRiskEngine, Suggestion
│       │   ├── entity/          # JPA entities (User, Crop, Preferences, Notification, Language)
│       │   ├── exception/       # Problem Details exception handler & domain errors
│       │   ├── repository/      # Spring Data JPA repositories
│       │   ├── service/         # Forecast cache, night aggregator, daily alert job, TranslationService, VoiceService
│       │   └── util/            # 0.05° GridCell snapping utility
│       ├── main/resources/      # application.properties & idempotent data.sql
│       └── test/                # Unit & API integration tests (H2, Voice & Audio API tests)
├── docs/
│   ├── API.md                   # Detailed REST API contract
│   ├── images/                  # app-architecture.png & aws-architecture.png
│   └── screenshots/             # Live app screenshots used in README.md
├── frontend/                    # React 19 + Vite 8 + Tailwind v4 PWA
│   ├── public/                  # manifest.webmanifest, PWA icons
│   ├── smoke/                   # Playwright + Axe smoke suite
│   ├── tests/                   # Node unit tests (catalog & forecast)
│   ├── sw.js                    # Service worker template (versioned on build)
│   └── src/
│       ├── components/          # CropPicker, Voice, Install, Appearance, FieldPhoto
│       ├── locales/             # en.json, hi.json
│       ├── pages/               # Landing, Access, Dashboard, Forecast, MyCrops, Alerts, Profile, DesignSystem
│       ├── alerts.js            # Client-side alert synthesis & read tracking
│       ├── api.js               # Typed fetch wrapper for /api/*
│       ├── context.jsx          # Session, farm state, demo mode & toast provider
│       ├── cropCatalog.js       # 18-crop winter catalog & fuzzy matching
│       └── weather.js           # Forecast fetching & 4-hour local cache
├── LICENSE                      # MIT License
└── README.md
```

---

## Local Development

### Prerequisites

- **Java 21** (Maven Wrapper `./mvnw` is bundled in `backend/`)
- **PostgreSQL** (running locally or hosted)
- **Node.js 22.12+** (or `^20.19.0`) and `npm`

### 1. Clone the Repository

```bash
git clone https://github.com/Atharv3221/frostguard.git
cd frostguard
```

### 2. Configure & Run the Backend

Set the required environment variables (defined in `backend/src/main/resources/application.properties`):

| Variable | Required | Default | Description |
| --- | :---: | --- | --- |
| `DB_URL` | No | `jdbc:postgresql://localhost:5432/frostguard` | PostgreSQL JDBC URL |
| `DB_USERNAME` | Yes | — | PostgreSQL username |
| `DB_PASSWORD` | Yes | — | PostgreSQL password |
| `JWT_TOKEN` | Yes | — | HS256 signing secret (**minimum 32 bytes**) |
| `PORT` | No | `8080` | HTTP server port |
| `CORS_ALLOWED_ORIGINS` | No | `http://localhost:5173` | Comma-separated allowed frontend origins |
| `AWS_REGION` | No | `ap-south-1` | AWS region for Translate, Polly & S3 |
| `AUDIO_BUCKET` | No | *(empty)* | Amazon S3 bucket storing generated voice clips (optional locally) |

```bash
cd backend
export DB_URL="jdbc:postgresql://localhost:5432/frostguard"
export DB_USERNAME="postgres"
export DB_PASSWORD="your-password"
export JWT_TOKEN="replace-with-a-random-secret-at-least-32-bytes-long"
./mvnw spring-boot:run
```

> On every startup, `data.sql` idempotently ensures the shared demo user (`demo@frostguard.app`) and its default preferences exist.

### 3. Run the Frontend

Open a second terminal from the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Vite automatically proxies all `/api/*` requests to `http://localhost:8080` in both `dev` and `preview` modes — no CORS setup is needed locally. To point to a different backend URL:

```bash
FROSTGUARD_API=http://localhost:9090 npm run dev
```

> Visit `/design` in development to inspect themes, sample risk states, and typography across English and Hindi.

### 4. Production Build & Separate-Origin Deployment

```bash
cd frontend
VITE_API_URL=https://api.example.com npm run build
npm run preview
```

When hosting the frontend separately (e.g., AWS Amplify):
- Set `VITE_API_URL` at build time to your backend origin.
- Add the deployed frontend origin (such as `https://frostguard-web-8i5idd.amplify.app`) to the backend's `CORS_ALLOWED_ORIGINS`.
- Configure a SPA rewrite rule so direct navigation to routes like `/alerts/sample` serves `index.html`.
- Serve over HTTPS so the service worker, PWA install prompt, and offline cache work properly.

---

## Testing

### Backend Tests (JUnit + H2)

```bash
cd backend
./mvnw test
```

Covers frost risk thresholds (`FrostRiskEngineTest`), night aggregation (`NightAggregatorTest`), daily alert generation (`FrostAlertServiceTest`), crop evaluation API (`CropEvaluationApiTest`), voice synthesis & audio delivery (`VoiceServiceTest`, `VoiceApiTest`, `NotificationAudioApiTest`), and Spring context startup.

### Frontend Unit Tests

```bash
cd frontend
npm test
```

### Browser Smoke & Accessibility Suite (Playwright + Axe)

Runs an isolated production preview on port `4189` with an in-memory API mock (no backend or database needed):

```bash
cd frontend
npx playwright install chromium
npm run test:smoke
```

To use an existing Chrome installation, run `FROSTGUARD_BROWSER=chrome npm run test:smoke`.

---

## Current Limitations & Roadmap

- **Editing a crop:** Crops can currently be added and deleted, not edited in place. Updating a planting's sowing date or location re-adds the crop and removes the previous entry (along with its past server alerts).
- **Persisted crop status:** `status` (`SAFE` / `WATCH` / `FROST_RISK`) on `/api/crops` is reserved and currently `null` until written by the daily alert job.
- **Additional regional languages:** Currently supports English (`en`/`EN`) and Hindi (`hi`/`HI`); additional Indian languages can be added once translated and paired with voice models.

---

## Contributing

Contributions, bug reports, and agromet calendar refinements (e.g., ICAR/KVK-verified crop stage windows for additional regions) are welcome.

1. Fork the repository and create a feature branch (`git checkout -b feat/my-change`).
2. Keep changes focused and ensure `./mvnw test` and `npm test` pass.
3. Open a pull request describing what changed and why.

---

## Acknowledgements & Data Credits

- **Weather & Geocoding Data by [Open-Meteo.com](https://open-meteo.com/)** — Hourly forecast metrics (`temperature_2m`, `wind_speed_10m`, `cloud_cover`, `relative_humidity_2m`, `soil_moisture_0_to_1cm`) and frontend place search are powered by Open-Meteo's open-source weather API, used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Frost Guidance** — Risk thresholds and farmer advice tips are informed by IMD cold-wave / ground-frost guidelines and district agromet advisories.

---

## License

This project is licensed under the **[MIT License](./LICENSE)** — © 2026 [Atharv Chavan](https://github.com/Atharv3221).

---

## Team Members & Contributions

| Member | Handle | Role | Contributions |
| --- | --- | --- | --- |
| **Lidiya Duddekunta** | `@lidiya0700` | **Team Leader · Submission** | Led the team, coordinated project delivery, and handled final submission & documentation. |
| **Atharv Chavan** | [`@atharv3221`](https://github.com/Atharv3221) | **Backend, API Integration & AWS Architecture** | Built the Spring Boot backend (`backend/`), Open-Meteo weather client, 0.05° (`~5.5 km`) grid forecast cache, `FrostRiskEngine` & `CropCalendar`, JWT authentication, notifications & daily scheduler, crop/preferences modules, **Amazon Translate**, **Amazon Polly (Kajal)** & **Amazon S3** voice pipeline, connected frontend to live APIs, fixed read-only demo user handling, and deployed the full stack on AWS (`ap-south-1`: Amplify Hosting, API Gateway, Elastic Beanstalk, RDS PostgreSQL, IAM, VPC). |
| **Aditya Kumar** | [`@aditya_kumar_2358`](https://github.com/ADITYA-KUMAR-2358) | **Frontend & Farmer PWA** | Built the FrostGuard farmer Progressive Web App (`frontend/`) with frost forecasts, crop tracking, multilingual UI (`en`, `hi`), alerts, offline service worker, voice playback, and unit/smoke tests (PR #2). |
| **Sujal Khanolkar** | `@sujalkhanolkar` | **Video Maker** | Produced and edited the project demo video. |

---

<div align="center">

**[Live App](https://frostguard-web-8i5idd.amplify.app/)** · **[Demo Video](https://www.youtube.com/watch?v=W8K3HHxxVog)** · **[DEV.to Post](https://dev.to/lidiya_26_01/how-we-built-frostguard-crop-aware-frost-alerts-for-farmers-using-react-spring-boot-aws-4elg)** · **[GitHub Repository](https://github.com/Atharv3221/frostguard)** · **[API Docs](./docs/API.md)**

</div>
