export const DELIVERY_STATUSES = ['completed', 'pending', 'cancelled'] as const
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number]

export const VEHICLE_TYPES = ['car', 'van', 'truck'] as const
export type VehicleType = (typeof VEHICLE_TYPES)[number]

/**
 * A single delivery operation. Units:
 * - `distance` — kilometres (road distance)
 * - `deliveryTime` — minutes
 * - `price` — euros
 * - `createdAt` — ISO-8601 timestamp
 */
export type Delivery = {
  id: string
  customer: string
  /** City the delivery departed from. */
  originCity: string
  /** Destination city. */
  city: string
  /** Destination country. */
  country: string

  /** Destination coordinates. */
  latitude: number
  longitude: number

  deliveryTime: number
  distance: number
  price: number

  status: DeliveryStatus
  vehicleType: VehicleType

  createdAt: string
}

/** Fields of `Delivery` that hold numbers and can be mapped onto an axis. */
export type NumericDeliveryField = {
  [K in keyof Delivery]: Delivery[K] extends number ? K : never
}[keyof Delivery]
