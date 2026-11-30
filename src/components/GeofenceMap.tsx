import React, { useState } from "react";
import { Map, MapPin, ZoomIn, ZoomOut, Compass, RefreshCw, Layers } from "lucide-react";

interface MapPlot {
  id: string;
  staffName: string;
  staffId: string;
  checkInCoords?: string; // "lat,lng"
  checkOutCoords?: string;
  checkInTime?: string;
  checkOutTime?: string;
  status?: string;
}

interface GeofenceMapProps {
  plots: MapPlot[];
  geofenceLat: number;
  geofenceLng: number;
  geofenceRadiusMeters: number;
  onRefresh?: () => void;
}

export default function GeofenceMap({ plots, geofenceLat, geofenceLng, geofenceRadiusMeters, onRefresh }: GeofenceMapProps) {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [selectedPlot, setSelectedPlot] = useState<MapPlot | null>(null);

  // Convert GPS Coordinates to SVG Canvas X, Y coordinates
  // Centered around the geofence center point
  const convertCoordsToXY = (coordsStr: string) => {
    try {
      const [lat, lng] = coordsStr.split(",").map(Number);
      
      // Scaling factor: degrees to pixels
      // Center of canvas is 250, 250
      const center_x = 250;
      const center_y = 250;
      
      // Around 6.5244 lat, 1 degree lat is approx 111km, 1 degree lng is approx 111km
      // Scaling so geofenceRadiusMeters (e.g. 150m) fits beautifully inside a radius of 120 pixels
      const scale = 120 / geofenceRadiusMeters; // pixels per meter
      
      // Calculate delta meters
      const deltaLatMeters = (lat - geofenceLat) * 111320;
      const deltaLngMeters = (lng - geofenceLng) * 111320 * Math.cos(geofenceLat * Math.PI / 180);
      
      // Calculate X and Y coordinates (Y increases downwards in SVG, so subtract lat)
      const x = center_x + (deltaLngMeters * scale * zoomLevel);
      const y = center_y - (deltaLatMeters * scale * zoomLevel);
      
      return { x, y, lat, lng };
    } catch (e) {
      return { x: 250, y: 250, lat: geofenceLat, lng: geofenceLng };
    }
  };

  const centerPoint = { x: 250, y: 250 };
  const campusRadiusPx = 120 * zoomLevel;

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 overflow-hidden" id="geofence-map-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-4 mb-4 gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
            <Map className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Campus Geofence Tracker</h3>
            <p className="text-xs text-slate-400">Real-time attendance coordinates plotted on active school geofence</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setZoomLevel(prev => Math.min(prev + 0.2, 1.8))}
            className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg border border-slate-200 transition"
            title="Zoom In"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button 
            onClick={() => setZoomLevel(prev => Math.max(prev - 0.2, 0.6))}
            className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg border border-slate-200 transition"
            title="Zoom Out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          {onRefresh && (
            <button 
              onClick={onRefresh}
              className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg border border-slate-200 transition flex items-center gap-1 text-xs"
              title="Refresh plots"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Sync Map</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        
        {/* Interactive SVG Radar Map Canvas */}
        <div className="lg:col-span-3 bg-slate-950 rounded-2xl border border-slate-800 p-2 h-[450px] relative flex items-center justify-center overflow-hidden select-none">
          
          {/* Subtle Map Overlay Elements */}
          <div className="absolute top-4 left-4 z-10 flex flex-col gap-1.5 text-white/55 font-mono text-[10px] pointer-events-none bg-slate-900/80 p-2.5 rounded-lg border border-slate-800 backdrop-blur-sm">
            <p className="font-bold text-white text-xs mb-1">CAMPUS PORTAL</p>
            <p>LAT: {geofenceLat.toFixed(6)}</p>
            <p>LNG: {geofenceLng.toFixed(6)}</p>
            <p>GEOFENCE RADIUS: {geofenceRadiusMeters}m</p>
            <p>ACTIVE USERS TODAY: {plots.length}</p>
          </div>

          <div className="absolute bottom-4 right-4 z-10 text-white/30 pointer-events-none">
            <Compass className="h-10 w-10 animate-pulse" />
          </div>

          {/* Map Vector Stage */}
          <svg viewBox="0 0 500 500" className="w-full h-full max-h-[430px]">
            {/* Grid Pattern Background */}
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
              </pattern>
              <radialGradient id="ringGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(59, 130, 246, 0.0)" />
                <stop offset="90%" stopColor="rgba(59, 130, 246, 0.08)" />
                <stop offset="100%" stopColor="rgba(59, 130, 246, 0.2)" />
              </radialGradient>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />

            {/* School Campus Building Mock Vector Footprints to look professional */}
            <g stroke="rgba(255,255,255,0.05)" fill="rgba(255,255,255,0.02)">
              {/* Main Admin Block */}
              <rect x={centerPoint.x - 140} y={centerPoint.y - 120} width="70" height="40" rx="3" />
              <text x={centerPoint.x - 105} y={centerPoint.y - 100} fill="rgba(255,255,255,0.15)" fontSize="8" textAnchor="middle" fontFamily="monospace">ADMIN BLOCK</text>
              
              {/* Science Lecture Hall */}
              <rect x={centerPoint.x + 80} y={centerPoint.y - 90} width="60" height="50" rx="3" />
              <text x={centerPoint.x + 110} y={centerPoint.y - 65} fill="rgba(255,255,255,0.15)" fontSize="8" textAnchor="middle" fontFamily="monospace">SCIENCE Ctr</text>

              {/* Main Library & Assembly Area */}
              <circle cx={centerPoint.x - 90} cy={centerPoint.y + 110} r="35" />
              <text x={centerPoint.x - 90} y={centerPoint.y + 113} fill="rgba(255,255,255,0.15)" fontSize="8" textAnchor="middle" fontFamily="monospace">LIBRARY</text>
              
              {/* Main School Field Lawn */}
              <ellipse cx={centerPoint.x + 100} cy={centerPoint.y + 120} rx="50" ry="30" strokeDasharray="3,3" />
              <text x={centerPoint.x + 100} y={centerPoint.y + 123} fill="rgba(255,255,255,0.1)" fontSize="8" textAnchor="middle" fontFamily="monospace">ACADEMIC OVAL</text>
            </g>

            {/* Radar Sweep Circle Lines */}
            <circle cx={centerPoint.x} cy={centerPoint.y} r={campusRadiusPx * 0.5} stroke="rgba(255,255,255,0.03)" fill="none" />
            <circle cx={centerPoint.x} cy={centerPoint.y} r={campusRadiusPx * 1.5} stroke="rgba(255,255,255,0.02)" fill="none" />

            {/* Approved School Geofence Circle Radius */}
            <circle 
              cx={centerPoint.x} 
              cy={centerPoint.y} 
              r={campusRadiusPx} 
              fill="url(#ringGlow)" 
              stroke="rgba(59, 130, 246, 0.45)" 
              strokeWidth="1.5" 
              strokeDasharray="4,4" 
            />

            {/* Center School Landmark Pin */}
            <g>
              <circle cx={centerPoint.x} cy={centerPoint.y} r="15" fill="rgba(59, 130, 246, 0.2)" />
              <circle cx={centerPoint.x} cy={centerPoint.y} r="4" fill="#3b82f6" />
              <text x={centerPoint.x} y={centerPoint.y - 18} fill="#3b82f6" fontSize="10" fontWeight="bold" textAnchor="middle" fontFamily="sans-serif">
                CAMPUS CENTER
              </text>
            </g>

            {/* Plot Active Staff Locations */}
            {plots.map((plot) => {
              if (plot.checkInCoords) {
                const checkInXY = convertCoordsToXY(plot.checkInCoords);
                const isSelected = selectedPlot?.id === plot.id;
                
                return (
                  <g 
                    key={`in-${plot.id}`} 
                    onClick={() => setSelectedPlot(plot)}
                    className="cursor-pointer group"
                  >
                    {/* Glowing pulse ring if selected */}
                    {isSelected && (
                      <circle cx={checkInXY.x} cy={checkInXY.y} r="18" fill="none" stroke="#10b981" strokeWidth="2" className="animate-ping" style={{ transformOrigin: `${checkInXY.x}px ${checkInXY.y}px` }} />
                    )}

                    {/* Standard Hover Glow Ring */}
                    <circle cx={checkInXY.x} cy={checkInXY.y} r="10" fill="rgba(16, 185, 129, 0.15)" className="group-hover:scale-150 transition-transform" />
                    
                    {/* Check In Marker Core */}
                    <circle cx={checkInXY.x} cy={checkInXY.y} r="5" fill="#10b981" stroke="#ffffff" strokeWidth="1" />
                    
                    {/* Small tag identifier */}
                    <text 
                      x={checkInXY.x} 
                      y={checkInXY.y - 10} 
                      fill="#e2e8f0" 
                      fontSize="8" 
                      textAnchor="middle" 
                      className="opacity-0 group-hover:opacity-100 bg-slate-900 transition-opacity font-medium pointer-events-none"
                    >
                      {plot.staffName}
                    </text>
                  </g>
                );
              }
              return null;
            })}

            {/* Plot Active Staff Checkout Locations if different */}
            {plots.map((plot) => {
              if (plot.checkOutCoords && plot.checkOutCoords !== plot.checkInCoords) {
                const checkOutXY = convertCoordsToXY(plot.checkOutCoords);
                const isSelected = selectedPlot?.id === plot.id;
                
                return (
                  <g 
                    key={`out-${plot.id}`} 
                    onClick={() => setSelectedPlot(plot)}
                    className="cursor-pointer group"
                  >
                    {isSelected && (
                      <circle cx={checkOutXY.x} cy={checkOutXY.y} r="18" fill="none" stroke="#f97316" strokeWidth="2" className="animate-ping" style={{ transformOrigin: `${checkOutXY.x}px ${checkOutXY.y}px` }} />
                    )}

                    <circle cx={checkOutXY.x} cy={checkOutXY.y} r="10" fill="rgba(249, 115, 22, 0.15)" className="group-hover:scale-150 transition-transform" />
                    <circle cx={checkOutXY.x} cy={checkOutXY.y} r="5" fill="#f97316" stroke="#ffffff" strokeWidth="1" />
                  </g>
                );
              }
              return null;
            })}
          </svg>
        </div>

        {/* Selected Staff Pin Sidebar Info */}
        <div className="lg:col-span-1 bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-bold text-slate-450 uppercase tracking-wider mb-3">Geofence Inspector</h4>
            
            {selectedPlot ? (
              <div className="space-y-4">
                <div className="p-3 bg-white border border-slate-200 rounded-lg shadow-sm">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center font-bold text-blue-600 text-sm">
                      {selectedPlot.staffName.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800 leading-tight">{selectedPlot.staffName}</p>
                      <p className="text-[11px] text-slate-400 font-mono">ID: {selectedPlot.staffId}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 font-mono text-[11px] text-slate-600">
                  <div className="p-2.5 bg-emerald-500/5 rounded-lg border border-emerald-500/10">
                    <p className="text-emerald-700 font-bold mb-1">▼ CHECK-IN POINT</p>
                    <p className="text-slate-500">Time: {selectedPlot.checkInTime ? new Date(selectedPlot.checkInTime).toLocaleTimeString() : "N/A"}</p>
                    <p className="text-slate-500 truncate" title={selectedPlot.checkInCoords}>GPS: {selectedPlot.checkInCoords}</p>
                    <span className="inline-block mt-1.5 px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded">
                      {selectedPlot.status || "OK"}
                    </span>
                  </div>

                  {selectedPlot.checkOutCoords && (
                    <div className="p-2.5 bg-orange-500/5 rounded-lg border border-orange-500/10">
                      <p className="text-orange-700 font-bold mb-1">▲ CHECK-OUT POINT</p>
                      <p className="text-slate-500">Time: {selectedPlot.checkOutTime ? new Date(selectedPlot.checkOutTime).toLocaleTimeString() : "N/A"}</p>
                      <p className="text-slate-500 truncate" title={selectedPlot.checkOutCoords}>GPS: {selectedPlot.checkOutCoords}</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-400 space-y-3">
                <div className="h-10 w-10 mx-auto rounded-full bg-slate-200/50 flex items-center justify-center">
                  <MapPin className="h-5 w-5 text-slate-400" />
                </div>
                <p className="text-xs max-w-[180px] mx-auto leading-relaxed">Click any green or orange beacon on the radar grid to inspect coordinates.</p>
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 pt-3 mt-4">
            <div className="flex items-center gap-4 text-[10px] font-semibold tracking-wider font-mono text-slate-500">
              <div className="flex items-center gap-1">
                <div className="h-2 w-2 bg-emerald-500 rounded-full"></div>
                <span>CHECK-IN</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="h-2 w-2 bg-orange-500 rounded-full"></div>
                <span>CHECK-OUT</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
