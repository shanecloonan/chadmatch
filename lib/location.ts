/** Offset a GPS reading by 0.6–1.4 miles in a random direction. Never persist the raw fix. */
export function fuzzCoordinates(lat: number, lng: number) {
  const miles = 0.6 + Math.random() * 0.8;
  const bearing = Math.random() * Math.PI * 2;
  const milesPerDegLat = 69;
  const milesPerDegLng = Math.max(0.2, 69 * Math.cos((lat * Math.PI) / 180));
  const nextLat = lat + (miles * Math.cos(bearing)) / milesPerDegLat;
  const nextLng = lng + (miles * Math.sin(bearing)) / milesPerDegLng;
  return {
    lat: Math.round(nextLat * 10000) / 10000,
    lng: Math.round(nextLng * 10000) / 10000,
  };
}

export const LOCATION_NOTE =
  "Your pin is automatically offset ~1 mile for safety — we never store or show your exact location.";
