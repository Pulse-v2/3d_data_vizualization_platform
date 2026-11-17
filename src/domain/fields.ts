import type { NumericDeliveryField } from './delivery'

export const NUMERIC_FIELD_LABELS: Record<NumericDeliveryField, string> = {
  distance: 'Distance',
  deliveryTime: 'Delivery time',
  price: 'Price',
  latitude: 'Latitude',
  longitude: 'Longitude',
}

export const NUMERIC_FIELD_UNITS: Record<NumericDeliveryField, string> = {
  distance: 'km',
  deliveryTime: 'min',
  price: '€',
  latitude: '°',
  longitude: '°',
}
