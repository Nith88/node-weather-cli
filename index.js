#!/usr/bin/env node
// index.js - simple CLI that reads command-line arguments

function printHelp() {
  console.log(`Usage:
  node index.js "City Name"
  node index.js --city "City Name"
  node index.js -c "City Name"

Options:
  -c, --city   Specify the city name
  -h, --help   Show this help message
`);
}

const argv = process.argv.slice(2);

let city;
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '-h' || a === '--help') {
    printHelp();
    process.exit(0);
  }
  if (a === '-c' || a === '--city') {
    city = argv[i + 1];
    i++;
    continue;
  }
  if (!city) city = a;
}

if (!city) {
  console.error('❌ Please provide a city name.');
  printHelp();
  process.exit(1);
}

async function getCoordinates(cityName) {
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1`;
  const response = await fetchWithTimeout(geoUrl, { timeout: 8000 });
  if (!response.ok) {
    throw new Error(`Failed to fetch location data (status ${response.status}).`);
  }

  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    throw new Error('City not found.');
  }

  const { latitude, longitude, name } = data.results[0];
  return { latitude, longitude, name };
}

// Helper: fetch with timeout and basic retry
async function fetchWithTimeout(url, { timeout = 8000, retries = 1, retryDelay = 500 } = {}) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);

  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (err) {
    clearTimeout(id);
    if ((err.name === 'AbortError' || err.type === 'request-timeout' || err.code === 'ETIMEDOUT') && retries > 0) {
      await new Promise((r) => setTimeout(r, retryDelay));
      return fetchWithTimeout(url, { timeout, retries: retries - 1, retryDelay });
    }
    throw err;
  }
}

async function getWeather(latitude, longitude) {
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`;

  let response;
  try {
    response = await fetchWithTimeout(weatherUrl, { timeout: 8000, retries: 2, retryDelay: 700 });
  } catch (err) {
    throw new Error(`Network error while fetching weather: ${err.message}`);
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Weather API error: ${response.status} ${response.statusText} ${text}`);
  }

  let data;
  try {
    data = await response.json();
  } catch (err) {
    throw new Error('Failed to parse weather response as JSON.');
  }

  if (!data || !data.current_weather) {
    throw new Error('No current weather available in API response.');
  }

  return data.current_weather;
}

async function main() {
  try {
    const { latitude, longitude, name } = await getCoordinates(city);
    const weather = await getWeather(latitude, longitude);
    if (!weather) throw new Error('No current weather available');

    console.log(`Weather in ${name}: ${weather.temperature}°C, Wind ${weather.windspeed} km/h`);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

main();