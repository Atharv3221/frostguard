# FrostGuard Backend API

**[← Back to README](../README.md)** · **[Live App](https://frostguard-web-8i5idd.amplify.app/)** · **[Frontend Guide](../frontend/README.md)** · **[Farmer Experience Plan](../frontend/docs/README.md)**

The backend is a Spring Boot 4.2 (Java 21) REST API in `backend/`. All endpoints are under `/api` and exchange JSON.

- **Base URL (local):** `http://localhost:8080` (configurable via `PORT`)
- **CORS:** only origins listed in `CORS_ALLOWED_ORIGINS` are allowed (default `http://localhost:5173`)
- **Contents:** [Endpoints](#endpoints-at-a-glance) · [Authentication](#authentication) · [Forecast](#forecast) · [Crops](#crops) · [Preferences](#preferences) · [Notifications](#notifications) · [Errors](#errors) · [Frost Alert Job](#frost-alert-job) · [Not Built Yet](#not-built-yet) · [Configuration](#configuration)

## Endpoints at a glance

| Method | Path | Auth | What it does |
|---|---|---|---|
| POST | `/api/auth/signup` | none | Create an account and get a token |
| POST | `/api/auth/login` | none | Log in with email and password |
| POST | `/api/auth/demo` | none | Get a token for the shared demo user |
| GET | `/api/auth/me` | token | The logged-in user |
| GET | `/api/forecast?lat=&lon=` | token | Night-by-night frost forecast for a location |
| GET | `/api/crops` | token | The user's crops |
| POST | `/api/crops` | token | Add a crop (not for the demo user) |
| POST | `/api/crops/evaluate` | token | Tonight's frost risk for a crop that is not saved |
| GET | `/api/crops/{id}/evaluation` | token | Tonight's frost risk for a saved crop |
| DELETE | `/api/crops/{id}` | token | Delete a crop and its alerts |
| GET | `/api/preferences` | token | The user's language and location |
| PUT | `/api/preferences` | token | Set or update the user's language and location (not for the demo user) |
| GET | `/api/notifications` | token | The user's frost alerts, newest first |
| GET | `/api/notifications/unread-count` | token | Number of unread alerts |
| GET | `/api/notifications/{id}/audio` | token | Short-lived link to an alert's voice clip |
| PATCH | `/api/notifications/{id}/read` | token | Mark one alert as read |
| POST | `/api/voice` | token | Short-lived link to any short text spoken aloud |
| PATCH | `/api/notifications/read-all` | token | Mark all alerts as read |

## Authentication

Signup, login and demo return a JWT. Send it on every other request:

```
Authorization: Bearer <token>
```

- Tokens are signed with HS256 and last 168 hours (7 days) by default (`frostguard.jwt.expiry-hours`).
- The token's `sub` claim is the user id.
- The backend is stateless: there are no sessions or cookies, and no logout endpoint. To log out, the client throws the token away.
- A missing, expired or invalid token gets `401`.

### POST `/api/auth/signup`

Request:

```json
{
  "name": "Ramesh Kumar",
  "email": "ramesh@example.com",
  "password": "at-least-8-chars"
}
```

| Field | Rules |
|---|---|
| `name` | required, 1–100 characters, trimmed |
| `email` | required, valid email, max 150 characters, trimmed and lowercased |
| `password` | required, 8–72 characters |

Response `201 Created`:

```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "userId": 42,
  "name": "Ramesh Kumar"
}
```

Errors: `400` invalid fields, `409` email already registered.

### POST `/api/auth/login`

Request:

```json
{
  "email": "ramesh@example.com",
  "password": "at-least-8-chars"
}
```

Response `200 OK`: same shape as signup.

Errors: `400` blank fields, `401` wrong email or password (the message does not say which).

### POST `/api/auth/demo`

No request body. Returns a token for the built-in demo user (`demo@frostguard.app`, named **Demo User**). `backend/src/main/resources/data.sql` creates it on every startup if it is missing, so it exists in any database the backend points at. Its password is the hash of a secret that was thrown away, so no one can log in to it with `/api/auth/login`.

The demo account is shared and read-only: it can't add crops (`POST /api/crops`) or save preferences (`PUT /api/preferences`); both return `403`. The app keeps the demo farm on the device and uses `POST /api/crops/evaluate` to get live frost risk for its crops. On every startup, `backend/src/main/resources/data.sql` ensures the demo user and its default `EN` preferences exist idempotently.

Response `200 OK`: same shape as signup.

### GET `/api/auth/me`

Response `200 OK`:

```json
{
  "userId": 42,
  "name": "Ramesh Kumar",
  "email": "ramesh@example.com"
}
```

Errors: `401` if the token is invalid or the user no longer exists.

## Forecast

### GET `/api/forecast?lat={lat}&lon={lon}`

Returns the last 7 nights, tonight, and the next 2 nights for a location, based on Open-Meteo data.

| Query param | Rules |
|---|---|
| `lat` | required, -90 to 90 |
| `lon` | required, -180 to 180 |

How it works:

- The location is snapped to a grid of 0.05° (about 5.5 km). Everyone in the same cell shares one forecast.
- Forecasts are cached in memory per cell for 4 hours (`frostguard.forecast.cache-hours`) and rebuilt at the start of each new day.
- A "night" runs from 18:00 to 08:00 the next morning, in local time (`frostguard.timezone`, default `Asia/Kolkata`). A night with fewer than 10 hours of temperature data is left out.

Response `200 OK`:

```json
{
  "cellId": "28.60_77.20",
  "fetchedAt": "2026-12-19T06:51:12.345Z",
  "fromCache": false,
  "stale": false,
  "nights": [
    {
      "date": "2026-12-19",
      "kind": "TONIGHT",
      "minTempC": 3.4,
      "coldestAt": "2026-12-20T06:00:00",
      "avgWindMs": 1.2,
      "avgCloudPct": 8.0,
      "avgHumidityPct": 86.0,
      "avgSoilMoisture": 0.213
    }
  ]
}
```

| Field | Meaning |
|---|---|
| `cellId` | The grid cell, as `lat_lon` |
| `fetchedAt` | When the data was fetched from Open-Meteo (UTC) |
| `fromCache` | `true` if served from the cache without calling Open-Meteo |
| `stale` | `true` if Open-Meteo failed and an older copy from today was served instead |
| `nights[].date` | The evening the night starts on |
| `nights[].kind` | `PAST`, `TONIGHT` or `FORECAST` |
| `nights[].minTempC` | Lowest temperature of the night, °C |
| `nights[].coldestAt` | Local time of the lowest temperature |
| `nights[].avgWindMs` | Average wind speed at 10 m, m/s (may be `null`) |
| `nights[].avgCloudPct` | Average cloud cover, % (may be `null`) |
| `nights[].avgHumidityPct` | Average relative humidity, % (may be `null`) |
| `nights[].avgSoilMoisture` | Average soil moisture in the top 1 cm, m³/m³ (may be `null`) |

Nights are in date order, oldest first.

Errors: `400` missing or out-of-range `lat`/`lon`, `503` Open-Meteo is unavailable and there is no cached copy from today.

## Crops

Each user has their own crops. The frost alert job checks every crop once a day.

A user only ever sees their own crops. Asking for someone else's crop gets `404`, the same as one that doesn't exist.

### GET `/api/crops`

Response `200 OK`, oldest first:

```json
[
  {
    "id": 1,
    "name": "Mustard",
    "latitude": 29.69,
    "longitude": 76.99,
    "locationName": "Karnal, Haryana",
    "sowedDate": "2026-10-20",
    "weeksSinceSowing": 8,
    "stage": "FLOWERING",
    "status": null
  }
]
```

| Field | Meaning |
|---|---|
| `name` | The crop name. The backend knows the growth stages of `potato`, `mustard`, `chickpea`, `tomato` and `wheat` (case doesn't matter). Any other name is treated as always at risk from frost. |
| `latitude`, `longitude` | Where the field is; used for the forecast |
| `locationName` | Optional place name, for display (may be `null`) |
| `sowedDate` | Date of sowing or transplanting |
| `weeksSinceSowing` | Whole weeks since `sowedDate`, as of today |
| `stage` | `SEEDLING`, `VEGETATIVE`, `FLOWERING` or `NOT_SENSITIVE`, worked out from the crop and the weeks since sowing |
| `status` | `SAFE`, `WATCH` or `FROST_RISK`. Reserved: always `null` for now, because the alert job doesn't set it yet |

### POST `/api/crops`

Request:

```json
{
  "name": "Mustard",
  "latitude": 29.69,
  "longitude": 76.99,
  "locationName": "Karnal, Haryana",
  "sowedDate": "2026-10-20"
}
```

| Field | Rules |
|---|---|
| `name` | required, max 50 characters, trimmed |
| `latitude` | required, -90 to 90 |
| `longitude` | required, -180 to 180 |
| `locationName` | optional, max 150 characters; blank is stored as `null` |
| `sowedDate` | required, `YYYY-MM-DD`, today or earlier |

Response `201 Created`: the new crop, in the same shape as one item from the list.

Errors: `400` invalid fields.

### POST `/api/crops/evaluate`

Works out tonight's frost risk for a crop described in the body, from the live forecast. Nothing is saved. This is how the demo farm, whose crops live on the device, gets live alerts.

Request: the same body as `POST /api/crops`.

Response `200 OK`:

```json
{
  "cropId": null,
  "name": "potato",
  "latitude": 29.7,
  "longitude": 77.0,
  "sowedDate": "2026-11-14",
  "weeksSinceSowing": 5,
  "stage": "VEGETATIVE",
  "level": "ALERT",
  "situation": "CLEAR_NIGHT_FROST",
  "modifiers": ["COLD_SPELL"],
  "alert": true,
  "message": "Frost likely tonight for your potato. Lowest 1.0°C around 5 AM.",
  "suggestions": [
    "More cold nights are coming. Give a light irrigation every evening while the cold lasts."
  ],
  "tonight": {
    "date": "2026-12-19",
    "kind": "TONIGHT",
    "minTempC": 1.0,
    "coldestAt": "2026-12-20T05:00:00",
    "avgWindMs": 1.0,
    "avgCloudPct": 5.0,
    "avgHumidityPct": 80.0,
    "avgSoilMoisture": 0.25
  }
}
```

| Field | Meaning |
|---|---|
| `cropId` | The saved crop's id, or `null` for `POST /api/crops/evaluate` |
| `level` | `NONE`, `INFO`, `WATCH` or `ALERT` |
| `situation` | `CLEAR_NIGHT_FROST`, `WINDY_COLD_WAVE`, `FROST_WATCH`, `FOGGY_COLD` or `NONE` |
| `modifiers` | Any of `COLD_SPELL` (2 or more risky nights ahead) and `DRY_SOIL` |
| `alert` | `true` when the daily job would create a notification (`WATCH` or `ALERT`) |
| `message`, `suggestions` | The same English text the daily job puts in a notification |
| `tonight` | Tonight's forecast, in the same shape as a night from `/api/forecast` (may be `null`) |

Errors: `400` invalid fields, `503` forecast unavailable.

### GET `/api/crops/{id}/evaluation`

The same evaluation for one of the user's saved crops. Response `200 OK`, in the shape above with `cropId` set.

Errors: `404` if the crop doesn't exist or belongs to another user, `503` forecast unavailable.

### DELETE `/api/crops/{id}`

No request body. Deletes the crop and all of its notifications. Response `204 No Content`.

Errors: `404` if the crop doesn't exist or belongs to another user.

## Preferences

Each user has one set of preferences. Signup creates them with the defaults (language `EN`, no location). If they are ever missing, `GET` creates the defaults.

### GET `/api/preferences`

Response `200 OK`:

```json
{
  "language": "EN",
  "latitude": 29.69,
  "longitude": 76.99,
  "locationName": "Karnal, Haryana"
}
```

`latitude`, `longitude` and `locationName` are `null` until set.

### PUT `/api/preferences`

Creates the preferences if they are missing, otherwise replaces them. Send every field each time: a field that is left out is cleared (except `language`, which is required).

Request:

```json
{
  "language": "HI",
  "latitude": 29.69,
  "longitude": 76.99,
  "locationName": "Karnal, Haryana"
}
```

| Field | Rules |
|---|---|
| `language` | required, one of `EN` (English), `HI` (Hindi), in upper case |
| `latitude` | optional, -90 to 90 |
| `longitude` | optional, -180 to 180 |
| `locationName` | optional, max 150 characters; blank is stored as `null` |

`latitude` and `longitude` must be given together or both left out.

Response `200 OK`: the saved preferences, in the same shape as `GET`.

Errors: `400` invalid fields, or an unknown `language`.

## Notifications

Notifications are frost alerts for the user's crops. A scheduled job creates them (see "Frost alert job" below). The client can only read them and mark them as read.

A user only ever sees notifications for their own crops. Asking for someone else's notification gets `404`, the same as one that doesn't exist.

### GET `/api/notifications`

Response `200 OK`, newest first:

```json
[
  {
    "id": 7,
    "cropId": 3,
    "cropName": "Mustard",
    "message": "Frost likely tonight for your Mustard. Lowest 1.8°C around 6 AM.",
    "suggestion": "Give the field a light irrigation this evening. Wet soil keeps the field warmer at night.\nYour crop is flowering. Ask your local KVK about a frost-protection spray before the next cold night.",
    "audioKey": null,
    "read": false,
    "createdAt": "2026-12-19T09:00:01.120Z"
  }
]
```

- `suggestion` holds one or more pieces of advice, separated by `\n`.
- `message` and `suggestion` are in the language the user had saved when the alert was created (English if translation failed).
- `audioKey` is set when the alert has a voice clip. It is `null` when the clip could not be made.

### GET `/api/notifications/{id}/audio`

Response `200 OK`: a presigned link to the MP3 clip, valid for 10 minutes.

```json
{ "url": "https://frostguard-audio.s3.ap-south-1.amazonaws.com/notifications/7.mp3?X-Amz-..." }
```

Errors: `404` if the notification doesn't exist, belongs to another user, or has no audio.

### GET `/api/notifications/unread-count`

Response `200 OK`:

```json
{ "count": 2 }
```

### PATCH `/api/notifications/{id}/read`

No request body. Response `200 OK`: the updated notification, in the same shape as one item from the list.

Errors: `404` if the notification doesn't exist or belongs to another user.

### PATCH `/api/notifications/read-all`

No request body. Response `204 No Content`.

## Voice

### POST `/api/voice`

Speaks a short text with Amazon Polly. Any logged-in user can call it, including the demo account.

```json
{ "text": "Frost likely tonight. Irrigate the field in the evening.", "language": "HI" }
```

- `text`: required, not blank, at most 600 characters.
- `language`: one of `EN`, `HI`.

Response `200 OK`: a presigned link to the MP3, valid for 10 minutes. Clips are cached by language and text, so repeating a text does not call Polly again.

```json
{ "url": "https://frostguard-audio.s3.ap-south-1.amazonaws.com/voice/hi/3f2a...mp3?X-Amz-..." }
```

Errors: `400` invalid fields or an unknown `language`; `404` when audio is not configured on the server.

## Errors

Errors use the Problem Details format (`application/problem+json`):

```json
{
  "title": "Conflict",
  "status": 409,
  "detail": "An account with this email already exists."
}
```

Validation errors (`400`) add an `errors` object with one message per field:

```json
{
  "title": "Bad Request",
  "status": 400,
  "detail": "Some fields are invalid.",
  "errors": {
    "email": "must be a well-formed email address",
    "password": "size must be between 8 and 72"
  }
}
```

| Status | When |
|---|---|
| `400` | Invalid fields, a body that isn't valid JSON, an unknown enum value, or bad query parameters |
| `401` | Missing, expired or invalid token; wrong login details |
| `403` | The demo user tried to save crops or preferences |
| `404` | Crop or notification not found |
| `409` | Email already registered |
| `503` | Weather forecast unavailable |

## Frost alert job

This is not an endpoint, but it is where notifications come from. `@EnableScheduling` is enabled on `FrostguardApplication`.

- Runs every day at **14:30 IST** (`frostguard.alert.cron=0 30 14 * * *`, `frostguard.timezone=Asia/Kolkata`).
- For each saved crop, fetches tonight's forecast (sharing the 4-hour 5.5 km grid cache), works out the crop's growth stage from its sowing date, and evaluates risk.
- Creates a notification when the risk is `WATCH` (frost possible, minimum `≤ 4.0°C`) or `ALERT` (clear calm night `≤ 4.0°C`, any night `≤ 2.0°C`, or windy cold wave `≤ 4.0°C` with wind `≥ 3.0 m/s`).
- Crops at a `NOT_SENSITIVE` stage (for example wheat before heading) get no alert.
- Creates at most one notification per crop per day, even if the job runs twice.

## Not built yet

- **Editing a crop:** crops can be added and deleted, but not updated in place. To fix a crop, delete it and add it again.
- **Crop status:** the alert job doesn't write `status` (`SAFE` / `WATCH` / `FROST_RISK`) yet, so it is always `null`.

## Configuration

Configured via environment variables and defaults in `backend/src/main/resources/application.properties`:

| Env var / property | Default | Purpose |
| --- | --- | --- |
| `DB_URL` | `jdbc:postgresql://localhost:5432/frostguard` | PostgreSQL JDBC URL |
| `DB_USERNAME` | — (required) | PostgreSQL user |
| `DB_PASSWORD` | — (required) | PostgreSQL password |
| `JWT_TOKEN` | — (required, min 32 bytes) | HS256 secret used to sign JWTs |
| `PORT` | `8080` | HTTP server port |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Comma-separated allowed frontend origins |
| `AWS_REGION` | `ap-south-1` | AWS region for Translate, Polly & S3 |
| `AUDIO_BUCKET` | *(empty)* | Amazon S3 bucket for generated voice clips |
| `openmeteo.base-url` | `https://api.open-meteo.com/v1/forecast` | Upstream Open-Meteo forecast endpoint |
| `frostguard.alert.cron` | `0 30 14 * * *` | Daily frost check schedule (14:30) |
| `frostguard.timezone` | `Asia/Kolkata` | Time zone for night windows and scheduling |
| `frostguard.forecast.cache-hours` | `4` | In-memory forecast cache TTL per 0.05° grid cell |
| `frostguard.jwt.expiry-hours` | `168` | JWT lifetime (7 days) |
