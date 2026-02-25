# 🌍 Atmospheric Bloom

> A real-time generative art experience where **Space** and **Weather** data bloom into beauty.

Built for the GFG Hackathon around the three theme words: **Orbit**, **Bloom**, and **Cloud**.

---

## 🎯 How We Used the Three Words

| Word | How It's Used |
|------|--------------|
| **Orbit** | Tracks the real-time **International Space Station (ISS)** orbiting Earth at ~27,500 km/h. The ISS velocity directly drives the **rotation speed** of the animated bloom flowers. |
| **Cloud** | Fetches **live cloud cover percentage** from the Open-Meteo weather API at the ISS's exact geographic coordinates beneath it. Cloud density controls the **number of floating cloud particle layers** on the globe. |
| **Bloom** | A **generative SVG flower** blooms and pulses in real-time — its scale, color, and rotation are mathematically derived from the Orbit and Cloud data. More clouds = a bigger bloom. Faster orbit = faster rotation. |

---

## ✨ Features

- 🌐 **Interactive 3D Earth Globe** — Real NASA Blue Marble texture rendered with `react-globe.gl` and Three.js
- 🛰️ **Live ISS Tracking** — The ISS position is shown as a glowing dot on the globe with animated arcs to world cities
- ☁️ **Click Any City** — Click a city dot on the globe to fetch live weather data: cloud cover, temperature, humidity, wind speed, and bloom intensity
- 🌸 **Generative Bloom Art** — Animated SVG flowers pulse and rotate, driven entirely by live API data
- 📡 **Auto-refresh** — Data updates every 15 seconds automatically

---

## 🔧 Backend Features

### 1. `GET /api/bloom` — The Data Aggregator
The core backend feature. It **concurrently** fetches data from two free APIs and **transforms** the raw data into visual parameters:

```
ISS Velocity (27,500 km/h)  →  rotationSpeed (1.02x)
Cloud Cover below ISS (50%)  →  bloomScale (1.25x), particleDensity (50)
```

**APIs consumed:**
- [WhereTheISS.at API](https://wheretheiss.at) — Live ISS position, altitude, velocity
- [Open-Meteo API](https://open-meteo.com) — Real-time weather at ISS coordinates (no API key required)

### 2. `GET /api/city-weather?lat=&lng=&name=` — City Weather Lookup
When a user clicks a city on the globe, the backend fetches **live weather** for that city's coordinates and returns a unified response with a calculated **Bloom Intensity** score.

---

## 🛠️ Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React (Vite) + Tailwind CSS + Framer Motion |
| 3D Globe | `react-globe.gl` + Three.js |
| Backend | Node.js + Express |
| APIs | WhereTheISS.at · Open-Meteo |
| Deployment | Vercel (serverless functions) |

---

## 🚀 Running Locally

```bash
# Backend
cd backend
npm install
node server.js        # → http://localhost:3000

# Frontend (in a new terminal)
cd frontend
npm install
npm run dev           # → http://localhost:5173
```

---

## 🗂️ Project Structure

```
atmospheric-bloom/
├── backend/
│   └── server.js          # Express API server
├── frontend/
│   ├── api/
│   │   ├── bloom.js        # Vercel serverless: ISS + weather aggregator
│   │   └── city-weather.js # Vercel serverless: city-specific weather
│   ├── src/
│   │   ├── App.jsx         # Main 3D globe + UI
│   │   └── index.css       # Styles + animations
│   └── vercel.json         # Deployment config
└── README.md
```
