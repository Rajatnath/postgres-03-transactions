import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import Globe from 'react-globe.gl';
import { Cloud, Orbit, X, Thermometer, Droplets, Wind, Satellite } from 'lucide-react';

// Use localhost in dev, relative in production (Vercel)
const API_BASE = import.meta.env.DEV ? 'http://localhost:3000' : '';

// SVG Bloom Flower component
function BloomFlower({ size = 50, color1 = '#06b6d4', color2 = '#a78bfa', delay = 0 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 100 100" className="bloom-flower" style={{ animationDelay: `${delay}s` }}>
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a, i) => (
                <ellipse key={i} cx="50" cy="50" rx="10" ry="28" fill={i % 2 === 0 ? color1 : color2} opacity={0.55}
                    transform={`rotate(${a} 50 50) translate(0 -14)`}
                />
            ))}
            <circle cx="50" cy="50" r="10" fill="#fbbf24" />
            <circle cx="50" cy="50" r="5" fill="#fef3c7" />
        </svg>
    );
}

function App() {
    const [bloomData, setBloomData] = useState(null);
    const [selectedCity, setSelectedCity] = useState(null);
    const [cityWeather, setCityWeather] = useState(null);
    const [loadingCity, setLoadingCity] = useState(false);
    const [loading, setLoading] = useState(true);
    const globeRef = useRef();

    useEffect(() => {
        axios.get(`${API_BASE}/api/bloom`).then(res => {
            setBloomData(res.data);
            setLoading(false);
        }).catch(() => setLoading(false));

        const interval = setInterval(() => {
            axios.get(`${API_BASE}/api/bloom`).then(res => setBloomData(res.data));
        }, 15000);
        return () => clearInterval(interval);
    }, []);

    // Auto-rotate globe
    useEffect(() => {
        if (globeRef.current) {
            const controls = globeRef.current.controls();
            controls.autoRotate = true;
            controls.autoRotateSpeed = 0.8;
            controls.enableZoom = true;
            controls.minDistance = 180;
            controls.maxDistance = 500;

            // Set initial camera
            globeRef.current.pointOfView({ altitude: 2.5 });
        }
    }, [loading]);

    const handleCityClick = useCallback(async (point) => {
        setSelectedCity(point);
        setLoadingCity(true);
        setCityWeather(null);

        // Zoom toward the city
        if (globeRef.current) {
            globeRef.current.pointOfView({ lat: point.lat, lng: point.lng, altitude: 1.8 }, 1000);
        }

        try {
            const res = await axios.get(`${API_BASE}/api/city-weather?lat=${point.lat}&lng=${point.lng}&name=${point.name}`);
            setCityWeather(res.data);
        } catch (err) {
            console.error('Failed to fetch city weather');
        } finally {
            setLoadingCity(false);
        }
    }, []);

    const closePanel = () => {
        setSelectedCity(null);
        setCityWeather(null);
        if (globeRef.current) {
            globeRef.current.pointOfView({ altitude: 2.5 }, 1000);
        }
    };

    if (loading || !bloomData) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-[#020810] gap-5">
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}>
                    <Satellite className="text-cyan-400/60 w-10 h-10" />
                </motion.div>
                <p className="text-white/30 text-xs tracking-[0.3em] uppercase" style={{ fontFamily: 'Space Grotesk' }}>Connecting to ISS...</p>
            </div>
        );
    }

    // Prepare city points for the globe
    const cityPoints = bloomData.cities.map(c => ({
        ...c,
        size: 0.6,
        color: '#06b6d4',
    }));

    // ISS point
    const issPoint = [{
        lat: bloomData.iss.latitude,
        lng: bloomData.iss.longitude,
        size: 1.2,
        color: '#fbbf24',
        name: 'ISS',
        country: '',
    }];

    // Arcs from ISS to cities 
    const arcs = bloomData.cities.map(c => ({
        startLat: bloomData.iss.latitude,
        startLng: bloomData.iss.longitude,
        endLat: c.lat,
        endLng: c.lng,
        color: ['rgba(6,182,212,0.3)', 'rgba(167,139,250,0.3)'],
    }));

    return (
        <div className="relative min-h-screen w-full overflow-hidden bg-[#020810]">

            {/* 3D Globe */}
            <div className="absolute inset-0 z-0">
                <Globe
                    ref={globeRef}
                    globeImageUrl="//unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
                    bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
                    backgroundImageUrl="//unpkg.com/three-globe/example/img/night-sky.png"
                    atmosphereColor="#38bdf8"
                    atmosphereAltitude={0.2}

                    pointsData={[...cityPoints, ...issPoint]}
                    pointAltitude={d => d.name === 'ISS' ? 0.15 : 0.01}
                    pointRadius={d => d.size}
                    pointColor={d => d.color}
                    pointLabel={d => `<div style="font-family:Space Grotesk;background:rgba(0,0,0,0.8);backdrop-filter:blur(10px);padding:8px 14px;border-radius:10px;border:1px solid rgba(255,255,255,0.1);font-size:12px;color:white;"><b>${d.name}</b>${d.country ? ` · ${d.country}` : ''}<br/><span style="font-size:10px;color:rgba(255,255,255,0.5);">Click to see weather</span></div>`}
                    onPointClick={handleCityClick}

                    arcsData={arcs}
                    arcColor="color"
                    arcStroke={0.3}
                    arcDashLength={0.4}
                    arcDashGap={0.2}
                    arcDashAnimateTime={4000}
                    arcAltitudeAutoScale={0.3}

                    width={window.innerWidth}
                    height={window.innerHeight}
                />
            </div>

            {/* Header */}
            <div className="absolute top-6 left-8 right-8 z-30 flex items-start justify-between pointer-events-none">
                <div>
                    <h1 className="text-xl font-bold tracking-tight text-white/90" style={{ fontFamily: 'Space Grotesk' }}>
                        Atmospheric Bloom
                    </h1>
                    <p className="text-[11px] text-white/30 tracking-wide mt-0.5">Real-time ISS Orbit · Cloud Cover · Generative Bloom</p>
                </div>
                <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-[10px] text-emerald-400/70 mono tracking-wide">LIVE</span>
                </div>
            </div>

            {/* Bloom Flowers floating on screen edges */}
            <div className="absolute top-20 left-6 z-20 pointer-events-none float-slow">
                <BloomFlower size={45} color1="#06b6d4" color2="#a78bfa" delay={0} />
            </div>
            <div className="absolute top-40 right-8 z-20 pointer-events-none float-slow" style={{ animationDelay: '2s' }}>
                <BloomFlower size={55} color1="#a78bfa" color2="#06b6d4" delay={1.5} />
            </div>
            <div className="absolute bottom-36 left-10 z-20 pointer-events-none float-slow" style={{ animationDelay: '1s' }}>
                <BloomFlower size={35} color1="#06b6d4" color2="#38bdf8" delay={0.8} />
            </div>
            <div className="absolute top-1/2 right-6 z-20 pointer-events-none float-slow" style={{ animationDelay: '3s' }}>
                <BloomFlower size={40} color1="#a78bfa" color2="#c4b5fd" delay={2} />
            </div>

            {/* Bottom ISS Status Bar */}
            <div className="absolute bottom-6 left-6 right-6 z-20 flex gap-4 pointer-events-none">
                <div className="glass px-5 py-3 flex items-center gap-4">
                    <div className="flex items-center gap-2" style={{ color: '#06b6d488' }}>
                        <Orbit className="w-4 h-4" />
                        <span className="text-[9px] uppercase tracking-[0.15em] font-semibold">ISS</span>
                    </div>
                    <span className="text-white/80 text-sm font-light">{bloomData.iss.velocity.toLocaleString()} <span className="text-white/30 text-xs mono">km/h</span></span>
                    <span className="text-white/20">|</span>
                    <span className="text-white/40 text-xs mono">{bloomData.iss.latitude}°, {bloomData.iss.longitude}°</span>
                </div>

                <div className="glass px-5 py-3 flex items-center gap-4">
                    <div className="flex items-center gap-2 text-sky-400/50">
                        <Cloud className="w-4 h-4" />
                        <span className="text-[9px] uppercase tracking-[0.15em] font-semibold">Cloud</span>
                    </div>
                    <span className="text-white/80 text-sm font-light">{bloomData.weather.cloudCover}<span className="text-white/30 text-xs">%</span></span>
                    <span className="text-white/20">|</span>
                    <span className="text-white/40 text-xs">{bloomData.weather.temperature}°C</span>
                </div>

                <div className="glass px-5 py-3 flex items-center gap-4">
                    <span className="text-emerald-400/50 text-[9px] uppercase tracking-[0.15em] font-semibold">Bloom</span>
                    <span className="text-white/80 text-sm font-light">{bloomData.bloomScale.toFixed(2)}x</span>
                </div>
            </div>

            {/* City Weather Panel (slides in on click) */}
            <AnimatePresence>
                {selectedCity && (
                    <motion.div
                        initial={{ x: 400, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: 400, opacity: 0 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                        className="absolute top-6 right-6 bottom-24 w-[320px] z-30 glass-bright p-6 flex flex-col pointer-events-auto"
                    >
                        {/* Close */}
                        <button onClick={closePanel} className="absolute top-4 right-4 text-white/30 hover:text-white/70 transition-colors cursor-pointer">
                            <X className="w-5 h-5" />
                        </button>

                        {/* City Header */}
                        <div className="mb-6">
                            <h2 className="text-xl font-semibold tracking-tight" style={{ fontFamily: 'Space Grotesk' }}>{selectedCity.name}</h2>
                            <p className="text-white/30 text-xs mt-1 mono">{selectedCity.lat.toFixed(2)}°, {selectedCity.lng.toFixed(2)}° · {selectedCity.country}</p>
                        </div>

                        {/* Bloom for this city */}
                        <div className="flex justify-center mb-6">
                            <BloomFlower
                                size={80}
                                color1={cityWeather && cityWeather.cloudCover > 50 ? '#a78bfa' : '#06b6d4'}
                                color2={cityWeather && cityWeather.cloudCover > 50 ? '#c4b5fd' : '#38bdf8'}
                                delay={0}
                            />
                        </div>

                        {loadingCity ? (
                            <div className="flex-1 flex items-center justify-center">
                                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}>
                                    <Satellite className="text-cyan-400/40 w-6 h-6" />
                                </motion.div>
                            </div>
                        ) : cityWeather ? (
                            <div className="flex flex-col gap-3 flex-1">
                                {/* Weather Stats */}
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="bg-white/[0.04] rounded-xl p-4">
                                        <div className="flex items-center gap-1.5 text-white/30 text-[9px] uppercase tracking-widest mb-2">
                                            <Cloud className="w-3 h-3" /> Cloud
                                        </div>
                                        <span className="text-2xl font-light text-white/90">{cityWeather.cloudCover}%</span>
                                    </div>
                                    <div className="bg-white/[0.04] rounded-xl p-4">
                                        <div className="flex items-center gap-1.5 text-white/30 text-[9px] uppercase tracking-widest mb-2">
                                            <Thermometer className="w-3 h-3" /> Temp
                                        </div>
                                        <span className="text-2xl font-light text-white/90">{cityWeather.temperature}°</span>
                                    </div>
                                    <div className="bg-white/[0.04] rounded-xl p-4">
                                        <div className="flex items-center gap-1.5 text-white/30 text-[9px] uppercase tracking-widest mb-2">
                                            <Droplets className="w-3 h-3" /> Humid
                                        </div>
                                        <span className="text-2xl font-light text-white/90">{cityWeather.humidity}%</span>
                                    </div>
                                    <div className="bg-white/[0.04] rounded-xl p-4">
                                        <div className="flex items-center gap-1.5 text-white/30 text-[9px] uppercase tracking-widest mb-2">
                                            <Wind className="w-3 h-3" /> Wind
                                        </div>
                                        <span className="text-2xl font-light text-white/90">{cityWeather.windSpeed}</span>
                                        <span className="text-xs text-white/30 ml-1">km/h</span>
                                    </div>
                                </div>

                                {/* Bloom Intensity */}
                                <div className="bg-white/[0.04] rounded-xl p-4 mt-auto">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-white/30 text-[9px] uppercase tracking-widest">Bloom Intensity</span>
                                        <span className="text-white/70 text-sm font-light">{cityWeather.bloomIntensity}x</span>
                                    </div>
                                    <div className="w-full bg-white/[0.06] rounded-full h-2 overflow-hidden">
                                        <motion.div
                                            className="h-full rounded-full"
                                            style={{ background: 'linear-gradient(90deg, #06b6d4, #a78bfa)' }}
                                            initial={{ width: 0 }}
                                            animate={{ width: `${(cityWeather.bloomIntensity / 1.5) * 100}%` }}
                                            transition={{ duration: 1, ease: 'easeOut' }}
                                        />
                                    </div>
                                </div>
                            </div>
                        ) : null}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Instruction hint */}
            {!selectedCity && (
                <motion.div
                    className="absolute bottom-20 left-1/2 -translate-x-1/2 z-20 pointer-events-none"
                    animate={{ opacity: [0.3, 0.6, 0.3] }}
                    transition={{ duration: 3, repeat: Infinity }}
                >
                    <p className="text-white/25 text-xs tracking-wide">Click on any city to explore its atmosphere</p>
                </motion.div>
            )}
        </div>
    );
}

export default App;
