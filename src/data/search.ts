import type { Building } from './schema.ts'

export type Filter = 'all' | 'named' | 'unnamed'
export const categoryLabels: Record<string,string> = {
  library: '图书馆', dining: '食堂餐饮', academic: '教学与学院', research: '科研楼宇',
  dormitory: '学生宿舍', campus_service: '校园服务', unknown: '用途待核实',
}

const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[\s_-]+/gu, '')

export function searchBuildings<T extends Building>(items: T[], query: string, filter: Filter = 'all'): T[] {
  const q = normalize(query)
  if (query.trim() && !q) return []
  const matches: {item: T, rank: number}[] = []
  for (const item of items) {
    if ((filter === 'named' && !item.name) || (filter === 'unnamed' && item.name)) continue
    const name = normalize(item.name ?? '')
    const id = normalize(item.building_id)
    const ref = normalize(item.footprint_ref)
    let rank = 0
    if (q && q !== name && q !== id && q !== ref && q !== ref.split('/')[1]) {
      if (id.endsWith(q) && /^\d{3}$/.test(q)) rank = 1
      else if (name.startsWith(q)) rank = 2
      else if (name.includes(q)) rank = 3
      else if (id.includes(q) || ref.includes(q)) rank = 4
      else if (normalize(categoryLabels[item.category] ?? '').includes(q)) rank = 5
      else continue
    }
    matches.push({item, rank})
  }
  return matches.sort((a,b) => a.rank-b.rank || a.item.building_id.localeCompare(b.item.building_id)).map(m=>m.item)
}
