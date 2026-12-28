import { mkdir, writeFile } from 'node:fs/promises'

const box = '31.24750,120.56380,31.25620,120.58140'
const query = `[out:json][timeout:45];
(
  way(356387820);
  way[building](${box});
  rel[building](${box});
  way[highway](${box});
  way[natural=water](${box});
  way[waterway](${box});
  way[leisure~"^(pitch|track|stadium|sports_centre)$"](${box});
  way[landuse=grass](${box});
);
out geom;`
const endpoint = 'https://overpass-api.de/api/interpreter'
const response = await fetch(endpoint + '?data=' + encodeURIComponent(query), {
  headers: { 'User-Agent': 'ShihuCampus3D/0.1 (data development for USTS campus; nodejs)' },
  signal: AbortSignal.timeout(65000),
})
if (!response.ok) throw new Error(`Overpass HTTP ${response.status}`)
const { elements, osm3s, remark } = await response.json()
if (remark || !elements?.length) throw new Error(remark || 'Overpass 空响应')

// Do not retain arbitrary OSM metadata or any contributor identifiers.
const allowed = ['building', 'highway', 'natural', 'waterway', 'leisure', 'sport', 'landuse', 'name', 'width', 'height', 'building:levels']
for (const item of elements) {
  item.tags = Object.fromEntries(Object.entries(item.tags ?? {}).filter(([k]) => allowed.includes(k)))
  delete item.bounds
}
await mkdir('.cache', { recursive: true })
await writeFile('.cache/overpass.json', JSON.stringify({ endpoint, query, osm3s, elements }))
console.log(osm3s.timestamp_osm_base, elements.length, '→ .cache/overpass.json')
