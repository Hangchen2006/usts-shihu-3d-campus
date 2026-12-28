import type { Pair } from './geo.ts'

export const qualities = ['verified', 'estimated', 'unknown'] as const
export type Quality = typeof qualities[number]
export const qualityLabels: Record<Quality, string> = { verified: '已核对', estimated: '估算', unknown: '未知' }

export interface Building {
  building_id: string
  footprint_ref: string
  name: string | null
  category: string
  point: Pair
  source_ids: string[]
  position_quality: Quality
  name_quality: Quality
  height_quality: Quality
  floors_quality: Quality
  facade_quality: Quality
  height_m: number | null
  floors: number | null
}

export interface ModelBuilding extends Building {
  area_m2: number
  dimensions_quality: Quality
  heightSource: 'placeholder' | 'catalog'
  displayHeight_m: number
}

export function isQuality(value: unknown): value is Quality {
  return qualities.some(q => q === value)
}

export function readBuilding(row: Record<string, unknown>): ModelBuilding {
  const b = row as unknown as ModelBuilding
  if (!/^SH-BLD-\d{3}$/.test(b.building_id) || !/^osm:(way|relation)\/\d+$/.test(b.footprint_ref)
    || ![b.position_quality, b.name_quality, b.height_quality, b.facade_quality, b.floors_quality, b.dimensions_quality].every(isQuality)
    || !Array.isArray(b.source_ids) || !b.source_ids.includes('SRC-002')
    || b.source_ids.some(id => typeof id !== 'string' || !/^SRC-\d{3}$/.test(id))
    || !Array.isArray(b.point) || b.point.length !== 2 || !b.point.every(Number.isFinite)
    || b.point[0] < 120.56 || b.point[0] > 120.59 || b.point[1] < 31.24 || b.point[1] > 31.26
    || (typeof b.name === 'string' && !b.name.trim())
    || !(typeof b.name === 'string' || b.name === null) || typeof b.category !== 'string'
    || !Number.isFinite(b.area_m2) || !Number.isFinite(b.displayHeight_m) || !(b.area_m2 > 0 && b.displayHeight_m > 0)
    || (b.name === null) !== (b.name_quality === 'unknown')
    || (b.height_m === null ? b.heightSource !== 'placeholder' || b.height_quality !== 'unknown'
      : b.heightSource !== 'catalog' || b.height_m !== b.displayHeight_m || b.height_quality === 'unknown')
    || (b.floors === null ? b.floors_quality !== 'unknown' : b.floors_quality === 'unknown' || !Number.isInteger(b.floors) || b.floors < 1)) {
    throw Error('模型中的建筑资料无效 ' + b.building_id)
  }
  return b
}
