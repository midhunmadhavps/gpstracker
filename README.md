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
in GpsTracker\apps\clientside\mobile> run
npx create-expo-app@latest . --template blank