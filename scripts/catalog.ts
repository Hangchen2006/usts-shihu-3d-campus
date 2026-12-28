import { readFileSync } from 'node:fs'
import { parse } from 'csv-parse/sync'
import { isQuality, type Building } from '../src/data/schema.ts'

type Row = Record<string, string>
export interface Source {
  source_id: string
  title: string
  url: string
  license: string
  coordinate_system: string
  redistribution_allowed: string
}

function csv(text: string, key: string): Row[] {
  const rows: Row[] = parse(text, { columns: true, bom: true, trim: true, skip_empty_lines: true })
  const ids = new Set<string>()
  for (const row of rows) {
    if (!row[key] || ids.has(row[key])) throw Error('缺少或重复 ' + key)
    ids.add(row[key])
  }
  if (!rows.length) throw Error('空表 ' + key)
  return rows
}

export function parseCatalog(sourceText: string, buildingText: string) {
  const sources = new Map<string, Source>()
  for (const s of csv(sourceText, 'source_id')) {
    const { source_id, title, url, license, coordinate_system, redistribution_allowed } = s
    if (!/^SRC-\d{3}$/.test(source_id) || !title || !url || !license || !coordinate_system || !redistribution_allowed)
      throw Error('来源字段缺失 ' + source_id)
    sources.set(source_id, { source_id, title, url, license, coordinate_system, redistribution_allowed })
  }
  for (const id of ['SRC-001', 'SRC-002']) {
    const src = sources.get(id)
    if (src?.coordinate_system !== 'WGS84 (EPSG:4326)' || !src.license.startsWith('ODbL 1.0') ||
        !src.redistribution_allowed.startsWith('conditional')) throw Error('请复核矢量许可或坐标系 ' + id)
  }
  const refs = new Set<string>()
  const buildings = csv(buildingText, 'building_id').map((r): Building => {
    const { building_id, footprint_ref, position_quality, height_quality, facade_quality } = r
    const source_ids = r.source_ids.split(';')
    const longitude = Number(r.longitude), latitude = Number(r.latitude)
    const height_m = r.height_m === '' ? null : Number(r.height_m)
    const floors = r.floors === '' ? null : Number(r.floors)
    if (!/^SH-BLD-\d{3}$/.test(building_id) || !/^osm:(way|relation)\/\d+$/.test(footprint_ref) ||
        refs.has(footprint_ref) || !source_ids.includes('SRC-002') || source_ids.some(id => !sources.has(id)) ||
        r.coordinate_system !== 'WGS84' || !(longitude > 120.56 && longitude < 120.59 && latitude > 31.24 && latitude < 31.26) ||
        !isQuality(position_quality) || !isQuality(height_quality) || !isQuality(facade_quality) ||
        (height_m === null) !== (height_quality === 'unknown') ||
        (height_m !== null && (!Number.isFinite(height_m) || height_m <= 0)) ||
        (floors !== null && (!Number.isInteger(floors) || floors < 1))) throw Error('建筑字段无效 ' + building_id)
    refs.add(footprint_ref)
    return {
      building_id, footprint_ref, source_ids, point: [longitude, latitude],
      name: r.name || null, category: r.category, height_m, floors,
      position_quality, height_quality, facade_quality,
      name_quality: r.name ? 'estimated' : 'unknown', floors_quality: floors === null ? 'unknown' : 'estimated',
    }
  })
  return { sources, buildings }
}

export function loadCatalog() {
  return parseCatalog(readFileSync('data/sources.csv', 'utf8'), readFileSync('data/buildings.csv', 'utf8'))
}
