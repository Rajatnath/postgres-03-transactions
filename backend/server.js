const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;
app.use(cors());

// Pre-defined cities with coordinates
const CITIES = [
    { name: 'New York', lat: 40.71, lng: -74.01, country: 'US' },
    { name: 'London', lat: 51.51, lng: -0.13, country: 'UK' },
    { name: 'Tokyo', lat: 35.68, lng: 139.69, country: 'JP' },
    { name: 'Sydney', lat: -33.87, lng: 151.21, country: 'AU' },
    { name: 'Dubai', lat: 25.20, lng: 55.27, country: 'AE' },
    { name: 'Mumbai', lat: 19.08, lng: 72.88, country: 'IN' },
    { name: 'São Paulo', lat: -23.55, lng: -46.63, country: 'BR' },
    { name: 'Paris', lat: 48.86, lng: 2.35, country: 'FR' },
    { name: 'Cape Town', lat: -33.93, lng: 18.42, country: 'ZA' },
    { name: 'Singapore', lat: 1.35, lng: 103.82, country: 'SG' },
    { name: 'Moscow', lat: 55.76, lng: 37.62, country: 'RU' },
    { name: 'Cairo', lat: 30.04, lng: 31.24, country: 'EG' },
];

// Feature 1: Full bloom state (ISS + weather at ISS location)
app.get('/api/bloom', async (req, res) => {
    try {
        const issData = await axios.get('https://api.wheretheiss.at/v1/satellites/25544');
        const velocity = issData.data.velocity;
        const { latitude, longitude } = issData.data;

        const weatherData = await axios.get(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=cloud_cover,temperature_2m,wind_speed_10m`
        );
        const current = weatherData.data.current;

        const rotationSpeed = Math.max(0.5, velocity / 27000);
        const bloomScale = 1.0 + (current.cloud_cover / 200);

        res.json({
            rotationSpeed: parseFloat(rotationSpeed.toFixed(3)),
            bloomScale: parseFloat(bloomScale.toFixed(3)),
            particleDensity: current.cloud_cover,
            iss: {
                latitude: parseFloat(latitude.toFixed(2)),
                longitude: parseFloat(longitude.toFixed(2)),
                velocity: Math.round(velocity),
            },
            weather: {
                cloudCover: current.cloud_cover,
                temperature: current.temperature_2m,
                windSpeed: current.wind_speed_10m,
            },
            cities: CITIES,
        });
    } catch (error) {
        console.error('Bloom error:', error.message);
        res.status(500).json({ error: 'Failed to fetch data' });
    }
});

// Feature 2: City-specific weather when user clicks a city
app.get('/api/city-weather', async (req, res) => {
    const { lat, lng, name } = req.query;
    if (!lat || !lng) return res.status(400).json({ error: 'lat and lng required' });

    try {
        const weatherData = await axios.get(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=cloud_cover,temperature_2m,wind_speed_10m,relative_humidity_2m,apparent_temperature&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`
        );
        const current = weatherData.data.current;

        res.json({
            city: name || 'Unknown',
            lat: parseFloat(lat),
            lng: parseFloat(lng),
            cloudCover: current.cloud_cover,
            temperature: current.temperature_2m,
            feelsLike: current.apparent_temperature,
            humidity: current.relative_humidity_2m,
            windSpeed: current.wind_speed_10m,
            bloomIntensity: parseFloat((1.0 + current.cloud_cover / 200).toFixed(3)),
        });
    } catch (error) {
        console.error('City weather error:', error.message);
        res.status(500).json({ error: 'Failed to fetch city weather' });
    }
});

app.listen(PORT, () => console.log(`Bloom Server → http://localhost:${PORT}`));
