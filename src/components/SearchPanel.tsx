import { useMemo, useRef, useState } from 'react'
import { BookOpen, Building2, GraduationCap, Music2, Search, Utensils, X } from 'lucide-react'
import { qualityLabels, type ModelBuilding } from '../data/schema.ts'
import { searchBuildings, type Filter } from '../data/search.ts'

function ItemIcon({ b }: { b: ModelBuilding }) {
  const Icon = b.category === 'library' ? BookOpen
    : b.category === 'dining' ? Utensils
    : b.name?.includes('音乐') ? Music2
    : b.category === 'academic' ? GraduationCap
    : Building2
  return <Icon size={15} strokeWidth={2}/>
}

export function SearchPanel({
  buildings,
  selectedId,
  onPick,
}: {
  buildings: ModelBuilding[]
  selectedId: string | null
  onPick: (id: string) => void
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [active, setActive] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  function reset() {
    setActive(0)
    if (list.current) list.current.scrollTop = 0
  }

  const counts = useMemo(() => {
    const named = buildings.filter(b => b.name).length
    return { all: buildings.length, named, unnamed: buildings.length - named }
  }, [buildings])

  const results = useMemo(() => searchBuildings(buildings, query, filter), [buildings, query, filter])

  return <div className="search-panel">
    <h2>查找建筑</h2>
    <div className="search-box">
      <Search size={15} className="search-ico"/>
      <input
        type="search"
        autoFocus={!window.matchMedia('(pointer: coarse)').matches}
        aria-controls="building-results"
        aria-activedescendant={results[active]?.building_id}
        aria-label="搜索石湖校区建筑"
        value={query}
        onChange={e => { reset(); setQuery(e.target.value) }}
        onKeyDown={e => {
          if (e.nativeEvent.isComposing || !results.length) return
          if (e.key === 'Enter') onPick(results[active].building_id)
          if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
          e.preventDefault()
          const next = (active + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length
          setActive(next)
          list.current?.children[next]?.scrollIntoView({block:'nearest'})
        }}
        placeholder="名称、编号（如 SH-BLD-001）…"
      />
      {query && (
        <button className="search-clear" aria-label="清空搜索" onClick={() => { reset(); setQuery('') }}>
          <X size={14}/>
        </button>
      )}
    </div>
    <div className="seg-group" role="group" aria-label="建筑筛选" onClick={reset}>
      <button aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>全部 {counts.all}</button>
      <button aria-pressed={filter === 'named'} onClick={() => setFilter('named')}>已命名 {counts.named}</button>
      <button aria-pressed={filter === 'unnamed'} onClick={() => setFilter('unnamed')}>未命名 {counts.unnamed}</button>
    </div>
    <div className="search-list" id="building-results" ref={list} role="list">
      {results.length === 0 ? (
        <div className="empty-search" role="status">
          未找到匹配的石湖校区建筑。可调整筛选，或改用建筑编号搜索已录入的 {counts.all} 栋轮廓。
        </div>
      ) : results.map((b,i) => (
        <button
          key={b.building_id}
          id={b.building_id}
          role="listitem"
          className="search-item"
          aria-current={i === active || selectedId === b.building_id ? 'true' : undefined}
          onClick={() => onPick(b.building_id)}
        >
          <span className="si-ico"><ItemIcon b={b}/></span>
          <span className="si-main">
            <strong>{b.name || '未命名建筑'}</strong>
            <small>{b.building_id} · 约 {Math.round(b.area_m2).toLocaleString()} m²</small>
            <small>位置{qualityLabels[b.position_quality]}　名称{b.name_quality === 'estimated' ? '待核' : qualityLabels[b.name_quality]}</small>
          </span>
          <span className={`q-dot q-${b.position_quality}`} title={b.position_quality === 'verified' ? '位置已核对' : '位置估算'}/>
        </button>
      ))}
    </div>
    <p className="panel-footnote" aria-live="polite">{results.length} 个结果 · 点选定位，或用 ↑ ↓ 选择后按回车</p>
  </div>
}
