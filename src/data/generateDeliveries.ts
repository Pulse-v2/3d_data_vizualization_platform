import type { Delivery, DeliveryStatus, VehicleType } from '@/domain/delivery'
import {
  createRandom,
  randomBetween,
  randomItem,
  randomNormal,
  randomWeighted,
  type Random,
} from '@/utils/random'
import { CITIES, type City } from './cities'

/** All generated timestamps fall in the 365 days before this instant, so output never depends on "now". */
export const GENERATOR_REFERENCE_DATE = Date.UTC(2026, 9, 31, 23, 59, 59)
const DAY_MS = 86_400_000
const HISTORY_DAYS = 365

const CUSTOMER_PREFIXES = [
  'Nordwind',
  'Atlas',
  'Bluehaven',
  'Cobalt',
  'Delta',
  'Evergreen',
  'Falcon',
  'Granite',
  'Harbor',
  'Iris',
  'Juniper',
  'Keystone',
  'Lumen',
  'Meridian',
  'Northstar',
  'Orion',
  'Pioneer',
  'Quartz',
  'Riverside',
  'Summit',
  'Tidal',
  'Umbra',
  'Vertex',
  'Westbrook',
  'Zenith',
  'Alder',
  'Beacon',
  'Crescent',
  'Driftwood',
  'Ember',
  'Fjord',
  'Gallant',
] as const
const CUSTOMER_SUFFIXES = [
  'Logistics',
  'Retail',
  'Foods',
  'Pharma',
  'Electronics',
  'Textiles',
  'Supplies',
  'Trading',
  'Furniture',
  'Motors',
] as const

const VEHICLE_SPEED_KMH: Record<VehicleType, number> = { car: 72, van: 64, truck: 56 }
const VEHICLE_BASE_PRICE: Record<VehicleType, number> = { car: 12, van: 25, truck: 60 }
const VEHICLE_PRICE_PER_KM: Record<VehicleType, number> = { car: 0.32, van: 0.45, truck: 0.85 }

const CITY_WEIGHTS: Record<string, number> = Object.fromEntries(
  CITIES.map((c) => [c.name, c.weight]),
)
const CITY_BY_NAME = new Map(CITIES.map((c) => [c.name, c]))

function pickCity(random: Random): City {
  const city = CITY_BY_NAME.get(randomWeighted(random, CITY_WEIGHTS))
  if (!city) throw new Error('pickCity: unknown city')
  return city
}

/** Great-circle distance in kilometres. */
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = Math.PI / 180
  const dLat = (lat2 - lat1) * toRad
  const dLon = (lon2 - lon1) * toRad
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(a))
}

function pickVehicle(random: Random, distanceKm: number): VehicleType {
  if (distanceKm < 60) return randomWeighted(random, { car: 6, van: 3, truck: 1 })
  if (distanceKm < 600) return randomWeighted(random, { car: 2, van: 5, truck: 3 })
  return randomWeighted(random, { car: 1, van: 3, truck: 6 })
}

function pickStatus(random: Random, ageDays: number): DeliveryStatus {
  // Recent deliveries are often still in flight; older ones are settled.
  if (ageDays < 14) return randomWeighted(random, { pending: 55, completed: 40, cancelled: 5 })
  return randomWeighted(random, { completed: 92, cancelled: 6, pending: 2 })
}

const round = (value: number, digits: number) => {
  const f = 10 ** digits
  return Math.round(value * f) / f
}

/**
 * Generates `count` fictional deliveries. The same `seed` always yields the same records,
 * so tests, screenshots and benchmarks are reproducible.
 */
export function generateDeliveries(count: number, seed: number): Delivery[] {
  const random = createRandom(seed)
  const deliveries: Delivery[] = new Array<Delivery>(count)

  for (let i = 0; i < count; i++) {
    const origin = pickCity(random)
    // ~15% of deliveries are local (same city), the rest go between hubs.
    const isLocal = random() < 0.15
    let destination = isLocal ? origin : pickCity(random)
    if (!isLocal && destination === origin) destination = pickCity(random)

    const latitude = round(destination.latitude + randomNormal(random) * 0.08, 5)
    const longitude = round(destination.longitude + randomNormal(random) * 0.12, 5)

    const straightKm = haversineKm(origin.latitude, origin.longitude, latitude, longitude)
    const roadFactor = randomBetween(random, 1.15, 1.4)
    const distance = round(Math.max(2, straightKm * roadFactor + randomBetween(random, 1, 8)), 1)

    const vehicleType = pickVehicle(random, distance)
    const drivingHours = distance / VEHICLE_SPEED_KMH[vehicleType]
    const restHours = Math.floor(drivingHours / 4.5) * 0.75
    const handlingHours = randomBetween(random, 0.3, 1.8)
    const delayFactor = Math.exp(randomNormal(random) * 0.15)
    const deliveryTime = Math.round((drivingHours + restHours + handlingHours) * 60 * delayFactor)

    const priceNoise = Math.exp(randomNormal(random) * 0.12)
    const price = round(
      (VEHICLE_BASE_PRICE[vehicleType] + distance * VEHICLE_PRICE_PER_KM[vehicleType]) * priceNoise,
      2,
    )

    // sqrt skews towards recent dates, giving the history a growth trend.
    const ageDays = HISTORY_DAYS * (1 - Math.sqrt(random()))
    const createdAt = new Date(GENERATOR_REFERENCE_DATE - ageDays * DAY_MS).toISOString()

    deliveries[i] = {
      id: `DLV-${100000 + i}`,
      customer: `${randomItem(random, CUSTOMER_PREFIXES)} ${randomItem(random, CUSTOMER_SUFFIXES)}`,
      originCity: origin.name,
      city: destination.name,
      country: destination.country,
      latitude,
      longitude,
      deliveryTime,
      distance,
      price,
      status: pickStatus(random, ageDays),
      vehicleType,
      createdAt,
    }
  }

  return deliveries
}
