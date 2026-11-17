export type City = {
  name: string
  country: string
  latitude: number
  longitude: number
  /** Relative share of deliveries going to / from this city. */
  weight: number
}

/** European hubs used by the logistics demo data. Coordinates are approximate city centres. */
export const CITIES: readonly City[] = [
  { name: 'Paris', country: 'France', latitude: 48.857, longitude: 2.352, weight: 9 },
  { name: 'Lyon', country: 'France', latitude: 45.764, longitude: 4.836, weight: 4 },
  { name: 'Marseille', country: 'France', latitude: 43.296, longitude: 5.37, weight: 3 },
  { name: 'Berlin', country: 'Germany', latitude: 52.52, longitude: 13.405, weight: 8 },
  { name: 'Munich', country: 'Germany', latitude: 48.137, longitude: 11.575, weight: 5 },
  { name: 'Hamburg', country: 'Germany', latitude: 53.551, longitude: 9.994, weight: 4 },
  { name: 'Frankfurt', country: 'Germany', latitude: 50.11, longitude: 8.682, weight: 4 },
  { name: 'Madrid', country: 'Spain', latitude: 40.417, longitude: -3.704, weight: 6 },
  { name: 'Barcelona', country: 'Spain', latitude: 41.385, longitude: 2.173, weight: 5 },
  { name: 'Valencia', country: 'Spain', latitude: 39.47, longitude: -0.376, weight: 2 },
  { name: 'Rome', country: 'Italy', latitude: 41.903, longitude: 12.496, weight: 5 },
  { name: 'Milan', country: 'Italy', latitude: 45.464, longitude: 9.19, weight: 6 },
  { name: 'Naples', country: 'Italy', latitude: 40.852, longitude: 14.268, weight: 2 },
  { name: 'Amsterdam', country: 'Netherlands', latitude: 52.368, longitude: 4.904, weight: 5 },
  { name: 'Rotterdam', country: 'Netherlands', latitude: 51.924, longitude: 4.478, weight: 3 },
  { name: 'Brussels', country: 'Belgium', latitude: 50.85, longitude: 4.352, weight: 3 },
  { name: 'Antwerp', country: 'Belgium', latitude: 51.219, longitude: 4.402, weight: 2 },
  { name: 'Vienna', country: 'Austria', latitude: 48.208, longitude: 16.373, weight: 4 },
  { name: 'Zurich', country: 'Switzerland', latitude: 47.376, longitude: 8.541, weight: 3 },
  { name: 'Geneva', country: 'Switzerland', latitude: 46.204, longitude: 6.143, weight: 2 },
  { name: 'Warsaw', country: 'Poland', latitude: 52.23, longitude: 21.012, weight: 5 },
  { name: 'Krakow', country: 'Poland', latitude: 50.065, longitude: 19.945, weight: 3 },
  { name: 'Prague', country: 'Czechia', latitude: 50.075, longitude: 14.438, weight: 4 },
  { name: 'Lisbon', country: 'Portugal', latitude: 38.722, longitude: -9.139, weight: 3 },
  { name: 'Porto', country: 'Portugal', latitude: 41.158, longitude: -8.629, weight: 2 },
  { name: 'Copenhagen', country: 'Denmark', latitude: 55.676, longitude: 12.568, weight: 3 },
  { name: 'Stockholm', country: 'Sweden', latitude: 59.329, longitude: 18.069, weight: 3 },
  { name: 'Budapest', country: 'Hungary', latitude: 47.498, longitude: 19.04, weight: 3 },
  { name: 'Kyiv', country: 'Ukraine', latitude: 50.45, longitude: 30.523, weight: 4 },
  { name: 'Lviv', country: 'Ukraine', latitude: 49.839, longitude: 24.029, weight: 2 },
]

export const COUNTRIES: readonly string[] = [...new Set(CITIES.map((c) => c.country))].sort()
