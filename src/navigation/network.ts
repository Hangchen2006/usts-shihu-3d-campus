import type { Pair, Path } from '../data/geo.ts'
import { clearSegment, distance, type Terrain } from './geometry.ts'

export interface Stop { id: string, label: string, point: Pair }
export interface Link { from: string, to: string, way: number }
export interface Network { stops: Stop[], links: Link[] }
export interface Mobility { terrain: Terrain, network: Network, roads: Path[], timestamp: string, source: string }
export const walkingSpeed = 1.2 // m/s, a UI assumption, never a measured speed
export type Route = { path: Stop[], ways: number[], metres: number, seconds: number }

export function validateNetwork({stops,links}: Network, terrain: Terrain) {
  const map = new Map(stops.map(stop=>[stop.id,stop]))
  if (!links.length || map.size!==stops.length) throw Error('步道节点重复或缺失')
  for (const {from,to} of links) {
    const a=map.get(from), b=map.get(to)
    if (!a || !b || !(distance(a.point,b.point)>0) || !clearSegment(terrain,a.point,b.point,0)) {
      throw Error('步道无效或穿越校界、建筑、水域')
    }
  }
}

// Bidirectional links only. Node identity comes from OSM, never proximity.
export function shortestRoute({stops,links}: Network, start: string, end: string): Route | null {
  const byId = new Map(stops.map(s=>[s.id,s]))
  if (!byId.has(start) || !byId.has(end)) return null
  const costs = new Map([[start,0]])
  const previous = new Map<string,{id:string,way:number}>()
  const pending = new Set(byId.keys())
  while (pending.size) {
    let current: string | undefined
    let best = Infinity
    for (const id of pending) {
      const cost = costs.get(id) ?? Infinity
      if (cost < best) { current=id; best=cost }
    }
    if (current===undefined) return null
    if (current===end) break
    pending.delete(current)
    for (const edge of links) {
      const next = edge.from===current ? edge.to : edge.to===current ? edge.from : undefined
      if (!next || !pending.has(next)) continue
      const alt = best+distance(byId.get(current)!.point,byId.get(next)!.point)
      if (alt < (costs.get(next) ?? Infinity)) {
        costs.set(next,alt)
        previous.set(next,{id:current,way:edge.way})
      }
    }
  }
  const metres=costs.get(end)!
  const path=[byId.get(end)!], ways:number[]=[]
  let id=end
  while (id!==start) {
    const prev=previous.get(id)!
    ways.unshift(prev.way)
    id=prev.id
    path.unshift(byId.get(id)!)
  }
  return {path, ways:[...new Set(ways)], metres, seconds:Math.ceil(metres/walkingSpeed)}
}

export function approvedTags(tags: Record<string,string>, endpoints: Record<string,string>[]) {
  return tags.highway==='footway' && tags.oneway==='no' &&
    Object.keys(tags).every(key=>key==='highway' || key==='oneway') &&
    endpoints.every(tags=>Object.keys(tags).length===0)
}
