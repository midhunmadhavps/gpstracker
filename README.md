# Project Structure

GpsTracker/
│
├── apps/
│   └── clientside/
│       ├── mobile/
│       │   ├── public/
│       │   └── src/
│       │       ├── api/
│       │       ├── components/
│       │       ├── context/
│       │       ├── hooks/
│       │       ├── modules/
│       │       ├── navigation/
│       │       └── utils/
│       │
│       ├── shared/
│       │   ├── public/
│       │   │   └── assets/
│       │   │       └── images/
│       │   └── src/
│       │       ├── api/
│       │       ├── components/
│       │       ├── context/
│       │       ├── hooks/
│       │       ├── modules/
│       │       ├── navigation/
│       │       └── utils/
│       │
│       ├── web/
│       │   ├── public/
│       │   │   └── assets/
│       │   │       └── images/
│       │   └── src/
│       │       ├── api/
│       │       ├── components/
│       │       ├── context/
│       │       ├── hooks/
│       │       ├── modules/
│       │       ├── navigation/
│       │       └── utils/
│       │
│       └── app.js
│
├── server/
│   ├── seeds/
│   ├── src/
│   │   └── modules/
│   │       ├── authentication/
│   │       ├── gpsTracking/
│   │       └── payment/
│   ├── app.js
│   └── server.js
│
└── README.md
└── .env


server setup

react native 
    in GpsTracker\apps\clientside\mobile>npx create-expo-app@latest . --template blank
    Run - npx expo start


Run these commands from the repository root, each in a separate terminal:

```bash
npm run mobile
npm run server
npm run web
```

`npm run web` starts the dedicated web app. Use `npm run mobile` to start the Expo app.

## URLs

These values come from the repo root `.env` file:

| App | URL |
| --- | --- |
| Server | `http://localhost:5000` (`SERVER_URL`) |
| Web | `http://localhost:5173` (`FRONTEND_URL`) |
| Mobile API | `http://localhost:5000` on iOS and web, `http://10.0.2.2:5000` on the Android emulator |

The mobile app itself is opened through Expo. When you run it in the browser, it is usually at `http://localhost:8081`.

If `SERVER_URL` or `FRONTEND_URL` is missing, the apps fall back to `http://localhost:5000` and `http://localhost:5173`.

The same commands can be run from their package folders:

- `apps/clientside/mobile`: `npm run mobile`
- `apps/server`: `npm run server`
- `apps/clientside/web`: `npm run web`

run seed :- npm run seed


database_schema.js creates the tables. seed.js fills those tables with starter data.

database_schema.js

Defines table structure: columns, keys, indexes
Runs automatically when the server starts, through database.js
Uses CREATE TABLE IF NOT EXISTS
Does not insert employees, groups, or clients
seed.js

Inserts sample rows after the tables exist
Runs only when you execute npm run seed
Currently adds:
admin employee from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD
Admin, Manager, and Employee groups
3 sample clients
Calls initializeDatabase() first, so missing tables are created before insert
If you add a new table, put the CREATE TABLE in database_schema.js. If that table also needs default rows, add the INSERT statements in seed.js.