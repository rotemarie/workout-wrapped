# Workout Stats — Setup Guide

## Local development

```bash
cd workout-stats-app
npm run dev
# → http://localhost:3000
```

## 1. Create a Strava API app

1. Go to https://www.strava.com/settings/api
2. Create an application:
   - **App Name**: Workout Stats (or anything)
   - **Category**: Data Importer
   - **Website**: http://localhost:3000
   - **Authorization Callback Domain**: localhost
3. Copy your **Client ID** and **Client Secret**

## 2. Configure environment variables

Edit `.env.local`:
```
STRAVA_CLIENT_ID=12345
STRAVA_CLIENT_SECRET=abc123...
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

## 3. Deploy to Vercel

```bash
npm i -g vercel
vercel
```

After deploying, go to the Vercel dashboard → your project → Settings → Environment Variables and add:
```
STRAVA_CLIENT_ID      = your_client_id
STRAVA_CLIENT_SECRET  = your_client_secret
NEXT_PUBLIC_BASE_URL  = https://your-app.vercel.app
```

Then update your Strava app settings:
- **Authorization Callback Domain**: your-app.vercel.app

Re-deploy once (or it picks up on next push).

## 4. Garmin FIT files

1. Open Garmin Connect (web or app)
2. Find an activity → ⚙️ gear icon → **Export to FIT**
3. Upload the `.fit` file on the Garmin page in the app

## App flow

```
/ (home)
├── → /api/strava/auth → Strava OAuth → /activities
│       → click activity → /editor?source=strava&id=123
└── → /garmin (upload .fit)
        → parsed → /editor?source=garmin&id=garmin-...
```
