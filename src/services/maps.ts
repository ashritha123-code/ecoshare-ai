export interface LatLng {
  lat: number;
  lng: number;
}

// Calculate distance between two coordinates in km using Haversine formula
export function calculateDistance(coord1: LatLng, coord2: LatLng): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((coord2.lat - coord1.lat) * Math.PI) / 180;
  const dLng = ((coord2.lng - coord1.lng) * Math.PI) / 180;
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((coord1.lat * Math.PI) / 180) *
      Math.cos((coord2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
      
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in km
}

// Format distance value to display
export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} meters`;
  }
  return `${km.toFixed(1)} km`;
}

// Generate route path points between two locations (driving simulation)
export function getRoutePath(start: LatLng, end: LatLng, stepsCount = 20): LatLng[] {
  const path: LatLng[] = [];
  
  // We simulate a slightly winding street path rather than a straight line
  for (let i = 0; i <= stepsCount; i++) {
    const fraction = i / stepsCount;
    
    // Linear interpolation
    const lat = start.lat + (end.lat - start.lat) * fraction;
    const lng = start.lng + (end.lng - start.lng) * fraction;
    
    // Add subtle deviation for realism (simulating city blocks)
    let devLat = 0;
    let devLng = 0;
    if (i > 0 && i < stepsCount) {
      const devScale = 0.001; // Scale of street deviation
      devLat = Math.sin(fraction * Math.PI * 4) * devScale;
      devLng = Math.cos(fraction * Math.PI * 4) * devScale;
    }
    
    path.push({
      lat: lat + devLat,
      lng: lng + devLng,
    });
  }
  
  return path;
}

// Get eta estimate based on distance (assuming average speed 40km/h in city)
export function estimateDuration(distanceKm: number): string {
  const averageSpeedKmh = 35; 
  const hours = distanceKm / averageSpeedKmh;
  const minutes = Math.round(hours * 60);
  
  if (minutes < 1) {
    return 'Less than a minute';
  }
  if (minutes < 60) {
    return `${minutes} mins`;
  }
  const hrs = Math.floor(minutes / 60);
  const remainingMins = minutes % 60;
  return `${hrs} hr ${remainingMins} mins`;
}
