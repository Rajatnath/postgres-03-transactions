const axios = require('axios');

module.exports = async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');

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
        res.status(500).json({ error: 'Failed to fetch city weather' });
    }
};
