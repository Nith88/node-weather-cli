# node-weather

A minimal Node.js CLI that reads command-line arguments and shows current weather for a city using the Open-Meteo APIs.

Requirements
- Node.js 18 or newer (for built-in `fetch`).

Usage

Run locally:

```bash
node index.js "London"
node index.js --city "New York"
node index.js -c "Tokyo"
```

Install globally (optional):

```bash
npm install -g .
node-weather "Paris"
```

Notes
- Uses Open-Meteo's geocoding and forecast endpoints — no API key required.
# node-weather-cli