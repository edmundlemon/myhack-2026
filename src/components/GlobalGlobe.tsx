import React, { useRef, useEffect, useState } from 'react';
import * as d3 from 'd3';
import * as topojson from 'topojson-client';
import { motion, AnimatePresence } from 'motion/react';
import { Globe as GlobeIcon, MapPin, Search, Plane, Users, Rocket, Zap } from 'lucide-react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface Props {
  onRegionSelect: (region: string | null) => void;
  onCountrySelect: (country: string | null) => void;
  selectedRegion: string | null;
  selectedCountry: string | null;
}

const REGIONS = [
  { id: 'north-america', name: 'North America', color: '#60a5fa', center: [-100, 40], countries: ['USA', 'Canada', 'Mexico'] },
  { id: 'europe', name: 'Europe', color: '#818cf8', center: [15, 50], countries: ['UK', 'Germany', 'France', 'Italy'] },
  { id: 'asia', name: 'Asia', color: '#f472b6', center: [100, 30], countries: ['Japan', 'China', 'India', 'Singapore', 'Malaysia'] },
  { id: 'africa', name: 'Africa', color: '#fbbf24', center: [20, 0], countries: ['Nigeria', 'Kenya', 'South Africa', 'Egypt', 'Tanzania'] },
  { id: 'south-america', name: 'South America', color: '#34d399', center: [-60, -20], countries: ['Brazil', 'Argentina', 'Chile', 'Colombia'] },
  { id: 'oceania', name: 'Oceania', color: '#a78bfa', center: [140, -25], countries: ['Australia', 'New Zealand', 'Fiji'] },
];

export default function GlobalGlobe({ onRegionSelect, onCountrySelect, selectedRegion, selectedCountry }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rotation, setRotation] = useState([0, -10]);
  const [isDragging, setIsDragging] = useState(false);
  const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);
  const [worldData, setWorldData] = useState<any>(null);

  useEffect(() => {
    fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
      .then(response => response.json())
      .then(data => {
        setWorldData(topojson.feature(data, data.objects.countries));
      });
  }, []);

  const [counts, setCounts] = useState({ talent: 0, founder: 0, investor: 0 });
  const [activeCountries, setActiveCountries] = useState<string[]>([]);

  useEffect(() => {
    async function fetchActiveCountries() {
      try {
        const usersRef = collection(db, 'users');
        const snap = await getDocs(usersRef);
        const countries = new Set<string>();
        snap.forEach(doc => {
          const data = doc.data();
          if (data.country) countries.add(data.country);
        });
        setActiveCountries(Array.from(countries));
      } catch (err) {
        console.error("Error fetching active countries:", err);
      }
    }
    fetchActiveCountries();
  }, []);

  useEffect(() => {
    if (!selectedRegion) {
      setCounts({ talent: 0, founder: 0, investor: 0 });
      return;
    }
    
    async function fetchCounts() {
      try {
        const usersRef = collection(db, 'users');
        const getCount = async (role: string) => {
          const q = query(usersRef, where('region', '==', selectedRegion), where('role', '==', role));
          const snap = await getDocs(q);
          return snap.size;
        };
        
        const [t, f, i] = await Promise.all([
          getCount('talent'),
          getCount('founder'),
          getCount('investor')
        ]);
        
        setCounts({ talent: t, founder: f, investor: i });
      } catch (err) {
        console.error("Error fetching region counts:", err);
      }
    }
    fetchCounts();
  }, [selectedRegion]);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current || !worldData) return;

    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) return;

    const width = containerRef.current.clientWidth;
    const height = 450;
    canvas.width = width;
    canvas.height = height;

  const projection = d3.geoOrthographic()
      .scale(selectedRegion ? 600 : 200)
      .translate([width / 2, height / 2])
      .rotate([rotation[0], rotation[1]]);

    const path = d3.geoPath(projection, context);

    const render = () => {
      context.clearRect(0, 0, width, height);

      // Ocean
      context.beginPath();
      context.arc(width / 2, height / 2, projection.scale(), 0, 2 * Math.PI);
      context.fillStyle = '#020617';
      context.fill();

      // Atmospheric glow
      const glowScale = projection.scale();
      const glow = context.createRadialGradient(width/2, height/2, glowScale * 0.9, width/2, height/2, glowScale * 1.05);
      glow.addColorStop(0, 'rgba(59, 130, 246, 0)');
      glow.addColorStop(1, 'rgba(59, 130, 246, 0.15)');
      context.beginPath();
      context.arc(width / 2, height / 2, glowScale * 1.05, 0, 2 * Math.PI);
      context.fillStyle = glow;
      context.fill();

      // Graticule
      context.beginPath();
      path(d3.geoGraticule()());
      context.strokeStyle = 'rgba(255,255,255,0.03)';
      context.stroke();

      // Land outlines
      if (worldData) {
        worldData.features.forEach((feature: any) => {
          const isSelected = selectedCountry === feature.properties.name;
          context.beginPath();
          path(feature);
          context.fillStyle = isSelected ? 'rgba(59, 130, 246, 0.3)' : 'rgba(255,255,255,0.08)';
          context.fill();
          context.strokeStyle = isSelected ? '#3b82f6' : 'rgba(255,255,255,0.15)';
          context.lineWidth = isSelected ? 1.5 : 0.5;
          context.stroke();
        });
      }

      // Markers for regions
      REGIONS.forEach(region => {
        const coords = projection(region.center as [number, number]);
        if (!coords) return;

        const [x, y] = coords;
        const visible = d3.geoDistance(region.center as [number, number], [-rotation[0], -rotation[1]]) < Math.PI / 2;

        if (visible) {
          const isSelected = selectedRegion === region.id;
          const isHovered = hoveredRegion === region.id;

          context.beginPath();
          context.arc(x, y, isSelected || isHovered ? 8 : 5, 0, 2 * Math.PI);
          context.fillStyle = region.color;
          context.shadowBlur = isHovered ? 20 : 5;
          context.shadowColor = region.color;
          context.fill();
          
          if (isSelected || isHovered) {
            context.beginPath();
            context.arc(x, y, 16, 0, 2 * Math.PI);
            context.strokeStyle = `${region.color}66`;
            context.lineWidth = 2;
            context.stroke();
          }
          context.shadowBlur = 0;
        }
      });

      // Markers for active countries
      if (worldData) {
        activeCountries.forEach(countryName => {
          const feature = worldData.features.find((f: any) => f.properties.name === countryName);
          if (feature) {
            const centroid = d3.geoCentroid(feature);
            const coords = projection(centroid);
            if (coords) {
              const [x, y] = coords;
              const visible = d3.geoDistance(centroid, [-rotation[0], -rotation[1]]) < Math.PI / 2;
              if (visible) {
                const isSelected = selectedCountry === countryName;
                context.beginPath();
                context.arc(x, y, isSelected ? 4 : 2, 0, 2 * Math.PI);
                context.fillStyle = isSelected ? '#3b82f6' : '#60a5fa';
                context.fill();
                if (isSelected) {
                   context.shadowBlur = 10;
                   context.shadowColor = '#3b82f6';
                   context.stroke();
                   context.shadowBlur = 0;
                }
              }
            }
          }
        });
      }
    };

    render();

    // Auto rotate if no selection
    if (!selectedRegion && !hoveredRegion && !isDragging) {
      const timer = d3.timer(() => {
        setRotation(prev => [prev[0] + 0.15, prev[1]]);
      });
      return () => timer.stop();
    }
  }, [rotation, selectedRegion, hoveredRegion, worldData]);

  return (
    <div className="relative w-full glass-panel overflow-hidden border-blue-500/20 bg-blue-950/10 min-h-[450px]" ref={containerRef}>
      <div className="absolute top-8 left-8 z-10">
        <h3 className="text-3xl font-serif italic text-white flex items-center gap-3">
          <GlobeIcon className="text-blue-400 w-8 h-8 animate-pulse" />
          Global Node Graph
        </h3>
        <p className="text-[10px] text-slate-500 uppercase tracking-[0.3em] font-bold mt-2">Connecting regional innovation ecosystems</p>
      </div>

      {!worldData ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="animate-spin h-12 w-12 border-b-2 border-blue-500 rounded-full" />
        </div>
      ) : (
        <motion.canvas 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          ref={canvasRef} 
          className={`cursor-pointer ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          onMouseDown={(e) => {
            setIsDragging(true);
            setLastMousePos({ x: e.clientX, y: e.clientY });
          }}
          onMouseMove={(e) => {
            if (!isDragging) return;
            const dx = e.clientX - lastMousePos.x;
            const dy = e.clientY - lastMousePos.y;
            setRotation(prev => [prev[0] + dx * 0.5, prev[1] - dy * 0.5]);
            setLastMousePos({ x: e.clientX, y: e.clientY });
          }}
          onMouseUp={() => setIsDragging(false)}
          onMouseLeave={() => setIsDragging(false)}
          onClick={(e) => {
            if (!canvasRef.current || !worldData || isDragging) return;
            const rect = canvasRef.current.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const width = rect.width;
            const height = rect.height;
            
            const projection = d3.geoOrthographic()
              .scale(selectedRegion ? 600 : 200)
              .translate([width / 2, height / 2])
              .rotate([rotation[0], rotation[1]]);
            
            const invert = projection.invert?.([x, y]);
            if (invert) {
              const country = worldData.features.find((f: any) => d3.geoContains(f, invert as [number, number]));
              if (country) {
                onCountrySelect(country.properties.name);
                // Also auto-select region if it matches
                const region = REGIONS.find(r => r.countries.includes(country.properties.name) || r.id === country.properties.region);
                if (region && selectedRegion !== region.id) {
                   onRegionSelect(region.id);
                   setRotation([-region.center[0], -region.center[1]]);
                }
              } else {
                onCountrySelect(null);
              }
            }
          }}
        />
      )}

      {selectedRegion && (
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onRegionSelect(null);
            onCountrySelect(null);
          }}
          className="absolute bottom-8 right-8 z-20 px-4 py-2 bg-blue-600/20 border border-blue-500/40 rounded-lg text-[9px] font-bold text-blue-400 uppercase tracking-widest hover:bg-blue-600/40 transition-all backdrop-blur-md"
        >
          Reset View
        </button>
      )}

      <div className="absolute top-8 right-8 z-10 flex flex-col gap-3">
        {REGIONS.map(region => (
          <button
            key={region.id}
            onMouseEnter={() => setHoveredRegion(region.id)}
            onMouseLeave={() => setHoveredRegion(null)}
            onClick={() => {
              onRegionSelect(selectedRegion === region.id ? null : region.id);
              setRotation([-region.center[0], -region.center[1]]);
            }}
            className={`px-5 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all flex items-center justify-between gap-4 border min-w-[180px] ${
              selectedRegion === region.id 
                ? 'bg-blue-600 border-blue-400 text-white shadow-xl shadow-blue-500/30 translate-x-[-8px]' 
                : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: region.color }} />
              {region.name}
            </div>
            {selectedRegion === region.id && <Plane className="w-4 h-4 animate-bounce" />}
          </button>
        ))}
      </div>

      <AnimatePresence>
        {selectedRegion && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute bottom-8 left-8 p-8 glass-panel border-blue-500/40 bg-blue-900/10 max-w-sm backdrop-blur-xl"
          >
            <div className="flex items-center gap-3 mb-4">
              <MapPin className="w-5 h-5 text-blue-400" />
              <span className="text-lg font-serif italic text-white">
                {REGIONS.find(r => r.id === selectedRegion)?.name} Protocol
              </span>
            </div>
            
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="text-center">
                <Users className="w-4 h-4 text-blue-300 mx-auto mb-1" />
                <span className="block text-[8px] text-slate-500 uppercase font-bold">Talent</span>
                <span className="text-xs font-mono text-white">{counts.talent + 120}</span>
              </div>
              <div className="text-center">
                <Rocket className="w-4 h-4 text-purple-300 mx-auto mb-1" />
                <span className="block text-[8px] text-slate-500 uppercase font-bold">Founders</span>
                <span className="text-xs font-mono text-white">{counts.founder + 12}</span>
              </div>
              <div className="text-center">
                <Zap className="w-4 h-4 text-orange-300 mx-auto mb-1" />
                <span className="block text-[8px] text-slate-500 uppercase font-bold">Investors</span>
                <span className="text-xs font-mono text-white">{counts.investor + 4}</span>
              </div>
            </div>

            <p className="text-[10px] text-slate-400 font-light leading-relaxed mb-6 italic">
              Major Nodes: {REGIONS.find(r => r.id === selectedRegion)?.countries.join(' • ')}
            </p>
            
            <div className="flex items-center justify-between border-t border-white/5 pt-4">
              <span className="text-[8px] text-blue-400 font-bold uppercase tracking-widest">Active Linkages</span>
              <div className="flex -space-x-2">
                {[1,2,3,4].map(i => (
                  <div key={i} className="w-5 h-5 rounded-full bg-slate-800 border border-white/20" />
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
