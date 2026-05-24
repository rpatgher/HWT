import { z } from "zod";
import { validateAddressSchema } from "./schema";

const ORS_URL = 'https://api.openrouteservice.org/v2/directions/driving-car';
const ORIGIN_LAT = 47.223052;
const ORIGIN_LNG = 8.816461;

export async function geocodeAddress(address: string) {
  const url =
    `https://api.openrouteservice.org/geocode/search` +
    `?text=${encodeURIComponent(address)}` +
    `&size=1`;

  const res = await fetch(url, {
    headers: {
      Authorization: process.env.ORS_API_KEY!
    }
  });

  if (!res.ok) {
    throw new Error('Geocoding failed');
  }

  const data = await res.json();

  if (!data.features.length) {
    throw new Error('Address not found');
  }

  const [lng, lat] = data.features[0].geometry.coordinates;

  return {
    lat,
    lng
  };
}

export async function getTravelTime(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number }
) {
  const response = await fetch(ORS_URL, {
    method: 'POST',
    headers: {
      'Authorization': process.env.ORS_API_KEY!,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      coordinates: [
        [origin.lng, origin.lat],
        [destination.lng, destination.lat]
      ]
    })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`ORS error: ${error}`);
  }

  const data = await response.json();

  const summary = data.routes[0].summary;

  return {
    distance_km: summary.distance ? summary.distance / 1000 : 0,
    duration_minutes: summary.duration ? Math.ceil(summary.duration / 60) : 0
  };
}


export async function runTool(data: z.infer<typeof validateAddressSchema>) {
    const geocode = await geocodeAddress(data.address);
    if (!geocode){
      return {
        message: "Invalid Address"
      }
    }
    const travelTime = await getTravelTime(
      { lat: ORIGIN_LAT, lng: ORIGIN_LNG },
      { lat: geocode.lat, lng: geocode.lng },
    );
    return {
      distance_km: travelTime.distance_km,
      duration_minutes: travelTime.duration_minutes,
    };
}
