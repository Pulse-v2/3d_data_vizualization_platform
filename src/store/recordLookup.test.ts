import { generateDeliveries } from '@/data/generateDeliveries'
import { findRecord, getIdIndex } from './recordLookup'

describe('recordLookup', () => {
  const records = generateDeliveries(100, 1)

  it('finds records by id', () => {
    expect(findRecord(records, records[42]!.id)).toBe(records[42])
    expect(findRecord(records, 'DLV-nope')).toBeNull()
    expect(findRecord(records, null)).toBeNull()
  })

  it('builds the index once per records array', () => {
    expect(getIdIndex(records)).toBe(getIdIndex(records))
    expect(getIdIndex(records.slice())).not.toBe(getIdIndex(records))
  })
})
