'use client';

import React, { useEffect, useState, useRef } from 'react';
import { LatLng, getRoutePath, calculateDistance, formatDistance } from '../services/maps';
import { isGoogleMapsConfigured } from '../services/firebaseClient';
import { Play, Pause, Navigation } from 'lucide-react';

interface MapViewProps {
  startLoc?: LatLng;
  endLoc?: LatLng;
  liveCourierLoc?: LatLng | null;
  pins?: { id: string; label: string; lat: number; lng: number; category: string }[];
  onPinClick?: (pinId: string) => void;
  interactive?: boolean;
}

declare global {
  interface Window {
    google?: {
      maps?: {
        Map: new (el: HTMLElement, opts: Record<string, unknown>) => unknown;
        Marker: new (opts: Record<string, unknown>) => {
          setMap: (m: unknown) => void;
          addListener: (ev: string, cb: () => void) => void;
        };
        Polyline: new (opts: Record<string, unknown>) => { setMap: (m: unknown) => void };
      };
    };
  }
}

export default function MapView({
  startLoc = { lat: 12.9716, lng: 77.5946 },
  endLoc = { lat: 12.9784, lng: 77.6408 },
  liveCourierLoc = null,
  pins = [],
  onPinClick,
}: MapViewProps) {
  const [route, setRoute] = useState<LatLng[]>([]);
  const [courierPos, setCourierPos] = useState<LatLng | null>(null);
  const [, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [googleMapsLoaded, setGoogleMapsLoaded] = useState(false);
  const [googleMapsFailed, setGoogleMapsFailed] = useState(false);

  const animationRef = useRef<NodeJS.Timeout | null>(null);
  const googleMapContainerRef = useRef<HTMLDivElement | null>(null);

  const isRouteMode = pins.length === 0;

  useEffect(() => {
    if (!isGoogleMapsConfigured || typeof window === 'undefined') return;
    if (window.google?.maps) {
      setGoogleMapsLoaded(true);
      return;
    }

    const existingScript = document.getElementById('ecoshare-google-maps-script');
    if (existingScript) {
      existingScript.addEventListener('load', () => setGoogleMapsLoaded(true));
      return;
    }

    const script = document.createElement('script');
    script.id = 'ecoshare-google-maps-script';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}`;
    script.async = true;
    script.defer = true;
    script.onload = () => setGoogleMapsLoaded(true);
    script.onerror = () => setGoogleMapsFailed(true);
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    if (!isRouteMode) {
      setRoute([]);
      setCourierPos(null);
      return;
    }
    const routePoints = getRoutePath(startLoc, endLoc, 40);
    setRoute(routePoints);
    setStepIndex(0);
    if (liveCourierLoc) {
      setCourierPos(liveCourierLoc);
    } else if (routePoints.length > 0) {
      setCourierPos(routePoints[0]);
    }
  }, [startLoc.lat, startLoc.lng, endLoc.lat, endLoc.lng, isRouteMode, liveCourierLoc]);

  useEffect(() => {
    if (liveCourierLoc) {
      setCourierPos(liveCourierLoc);
      return;
    }
    if (isPlaying && route.length > 0) {
      animationRef.current = setInterval(() => {
        setStepIndex((prevIndex) => {
          const nextIndex = prevIndex + 1;
          if (nextIndex >= route.length) return 0;
          setCourierPos(route[nextIndex]);
          return nextIndex;
        });
      }, 500);
    } else if (animationRef.current) {
      clearInterval(animationRef.current);
    }

    return () => {
      if (animationRef.current) clearInterval(animationRef.current);
    };
  }, [isPlaying, route, liveCourierLoc]);

  useEffect(() => {
    if (
      !googleMapsLoaded ||
      googleMapsFailed ||
      !googleMapContainerRef.current ||
      !window.google?.maps
    ) {
      return;
    }

    try {
      const gm = window.google.maps;
      const center = pins.length > 0 ? { lat: pins[0].lat, lng: pins[0].lng } : startLoc;
      const map = new gm.Map(googleMapContainerRef.current, {
        center,
        zoom: 13,
        disableDefaultUI: false,
      });

      if (pins.length > 0) {
        pins.forEach((pin) => {
          const marker = new gm.Marker({
            position: { lat: pin.lat, lng: pin.lng },
            map,
            title: pin.label,
          });
          marker.addListener('click', () => onPinClick?.(pin.id));
        });
      } else {
        new gm.Marker({ position: startLoc, map, label: 'D', title: 'Donor Pickup' });
        new gm.Marker({ position: endLoc, map, label: 'R', title: 'Receiver Destination' });
        if (courierPos) {
          new gm.Marker({ position: courierPos, map, label: 'C', title: 'Live GPS' });
        }
        if (route.length > 0) {
          new gm.Polyline({
            path: route,
            geodesic: true,
            strokeColor: '#10b981',
            strokeOpacity: 0.9,
            strokeWeight: 4,
            map,
          });
        }
      }
    } catch {
      setGoogleMapsFailed(true);
    }
  }, [googleMapsLoaded, googleMapsFailed, pins, startLoc, endLoc, route, courierPos, onPinClick]);

  const allPoints: LatLng[] = [
    ...(pins.length > 0 ? pins.map((p) => ({ lat: p.lat, lng: p.lng })) : [startLoc, endLoc]),
    ...(courierPos ? [courierPos] : []),
  ];
  const lats = allPoints.map((p) => p.lat);
  const lngs = allPoints.map((p) => p.lng);
  const minLat = Math.min(...lats) - 0.01;
  const maxLat = Math.max(...lats) + 0.01;
  const minLng = Math.min(...lngs) - 0.01;
  const maxLng = Math.max(...lngs) + 0.01;

  const toSvgCoords = (gps: LatLng) => {
    const x = ((gps.lng - minLng) / (maxLng - minLng || 0.01)) * 500;
    const y = 500 - ((gps.lat - minLat) / (maxLat - minLat || 0.01)) * 500;
    return { x, y };
  };

  const startXY = toSvgCoords(startLoc);
  const endXY = toSvgCoords(endLoc);
  const courierXY = courierPos ? toSvgCoords(courierPos) : null;
  const currentDistance = courierPos ? calculateDistance(courierPos, endLoc) : 0;

  return (
    <div className="relative w-full h-[380px] bg-slate-900 rounded-3xl overflow-hidden border border-emerald-500/10 shadow-inner">
      {isGoogleMapsConfigured && googleMapsLoaded && !googleMapsFailed ? (
        <div ref={googleMapContainerRef} className="w-full h-full" />
      ) : (
        <svg className="w-full h-full" viewBox="0 0 500 500" preserveAspectRatio="xMidYMid slice">
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="rgba(16, 185, 129, 0.06)"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />

          <path
            d="M 0 100 Q 150 120 250 100 T 500 80"
            fill="none"
            stroke="rgba(255, 255, 255, 0.04)"
            strokeWidth="20"
            strokeLinecap="round"
          />
          <path
            d="M 120 0 L 140 500"
            fill="none"
            stroke="rgba(255, 255, 255, 0.04)"
            strokeWidth="16"
          />
          <path
            d="M 380 0 L 320 500"
            fill="none"
            stroke="rgba(255, 255, 255, 0.04)"
            strokeWidth="16"
          />
          <path
            d="M 0 350 H 500"
            fill="none"
            stroke="rgba(255, 255, 255, 0.04)"
            strokeWidth="24"
          />
          <path
            d="M 0 240 Q 250 200 500 280"
            fill="none"
            stroke="rgba(255, 255, 255, 0.04)"
            strokeWidth="16"
          />

          {route.length > 0 && (
            <path
              d={`M ${route
                .map((pt) => {
                  const xy = toSvgCoords(pt);
                  return `${xy.x} ${xy.y}`;
                })
                .join(' L ')}`}
              fill="none"
              stroke="rgb(16, 185, 129)"
              strokeWidth="3.5"
              strokeDasharray="6, 4"
              className="animate-[dash_2s_linear_infinite]"
            />
          )}

          {pins.map((pin) => {
            const pinXY = toSvgCoords({ lat: pin.lat, lng: pin.lng });
            return (
              <g key={pin.id} className="cursor-pointer group" onClick={() => onPinClick?.(pin.id)}>
                <circle
                  cx={pinXY.x}
                  cy={pinXY.y}
                  r="16"
                  fill="rgba(16, 185, 129, 0.15)"
                  className="animate-ping"
                />
                <circle
                  cx={pinXY.x}
                  cy={pinXY.y}
                  r="7"
                  fill={pin.category === 'Food' ? '#eab308' : '#10b981'}
                  stroke="#fff"
                  strokeWidth="1.5"
                />
                <foreignObject x={pinXY.x - 45} y={pinXY.y - 30} width="90" height="22">
                  <div className="bg-black/80 text-[8px] text-white px-1.5 py-0.5 rounded text-center truncate pointer-events-none font-sans border border-emerald-500/20">
                    {pin.label}
                  </div>
                </foreignObject>
              </g>
            );
          })}

          {route.length > 0 && (
            <>
              <g transform={`translate(${startXY.x}, ${startXY.y})`}>
                <circle r="12" fill="rgba(244, 63, 94, 0.2)" />
                <circle r="6" fill="#f43f5e" stroke="#fff" strokeWidth="1.5" />
                <text
                  y="-14"
                  textAnchor="middle"
                  className="text-[10px] font-bold fill-rose-400 font-sans"
                >
                  Donor
                </text>
              </g>

              <g transform={`translate(${endXY.x}, ${endXY.y})`}>
                <circle r="12" fill="rgba(59, 130, 246, 0.2)" />
                <circle r="6" fill="#3b82f6" stroke="#fff" strokeWidth="1.5" />
                <text
                  y="-14"
                  textAnchor="middle"
                  className="text-[10px] font-bold fill-blue-400 font-sans"
                >
                  Pickup Spot
                </text>
              </g>

              {courierXY && (
                <g
                  transform={`translate(${courierXY.x}, ${courierXY.y})`}
                  className="transition-all duration-300"
                >
                  <circle r="14" fill="rgba(16, 185, 129, 0.3)" className="animate-ping" />
                  <rect
                    x="-8"
                    y="-8"
                    width="16"
                    height="16"
                    rx="4"
                    fill="#10b981"
                    stroke="#fff"
                    strokeWidth="1.5"
                  />
                </g>
              )}
            </>
          )}
        </svg>
      )}

      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between bg-black/80 backdrop-blur-md border border-white/10 rounded-2xl p-3 text-white">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-emerald-500/20 rounded-xl text-emerald-400">
            <Navigation className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">
              {isGoogleMapsConfigured && googleMapsLoaded && !googleMapsFailed
                ? 'Google Maps Live'
                : liveCourierLoc
                ? 'Live GPS Active'
                : 'Interactive Map'}
            </div>
            <div className="text-xs font-bold font-sans">
              {route.length > 0
                ? `Distance to Pickup: ${formatDistance(currentDistance)}`
                : `${pins.length} active donation spot(s) nearby`}
            </div>
          </div>
        </div>

        {route.length > 0 && !liveCourierLoc && (
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
        )}
      </div>
    </div>
  );
}
