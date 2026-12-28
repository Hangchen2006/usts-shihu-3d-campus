import { PerspectiveCamera, MathUtils } from 'three'
import { clearSegment, distance } from '../navigation/geometry.ts'
import { mobility } from '../navigation/campus.ts'
import type { Pair } from '../data/geo.ts'

export type WalkKey = 'KeyW'|'KeyS'|'KeyA'|'KeyD'|'ArrowLeft'|'ArrowRight'|'ArrowUp'|'ArrowDown'
export interface Pose {point:Pair, yaw:number, blocked:boolean}
const validKeys = new Set(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'])

export function createRoam(canvas:HTMLCanvasElement, render:()=>void, report:(pose:Pose)=>void) {
  const camera = new PerspectiveCamera(66,1,.08,3800)
  const keys = new Set<string>()
  const abort = new AbortController()
  const options = {signal:abort.signal}
  let point:Pair=[0,0], yaw=0, pitch=0, blocked=false
  let active=false, previous=0, id=0
  let drag:{id:number,x:number,y:number}|null=null
  let lastReport=0

  function update(force=false) {
    camera.position.set(point[0],2.35,point[1]) // road surface is drawn at 0.7 m
    camera.rotation.set(pitch,-yaw,0,'YXZ')
    const now=performance.now()
    if (force || now-lastReport>=80) {
      report({point,yaw,blocked})
      lastReport=now
    }
    render()
  }
  function step(dt:number) {
    const down=(code:string)=>Number(keys.has(code))
    yaw+=(down('ArrowRight')-down('ArrowLeft'))*dt*1.75
    pitch=MathUtils.clamp(pitch+(down('ArrowUp')-down('ArrowDown'))*dt,-1.25,1.25)
    const f=down('KeyW')-down('KeyS'), r=down('KeyD')-down('KeyA')
    const metres=dt*4/Math.max(1,Math.hypot(f,r))
    if (f || r) {
      const next:Pair=[
        point[0]+metres*(f*Math.sin(yaw)+r*Math.cos(yaw)),
        point[1]+metres*(-f*Math.cos(yaw)+r*Math.sin(yaw)),
      ]
      blocked=!clearSegment(mobility.terrain,point,next)
      if (!blocked) point=next
    }
    update()
  }
  function tick(now:number) {
    id=0
    if (!active || !keys.size) return
    step(Math.min(.08,Math.max(0,(now-previous)/1000)))
    previous=now
    id=requestAnimationFrame(tick)
  }
  function stop() {
    keys.clear()
    drag=null
    cancelAnimationFrame(id)
    id=0
  }
  function press(code:string, down:boolean) {
    if (!active || !validKeys.has(code)) return
    if (down && !keys.has(code)) {
      keys.add(code)
      if (!id) {
        previous=performance.now()
        step(.06)
        id=requestAnimationFrame(tick)
      }
    } else if (!down) {
      keys.delete(code)
      if (!keys.size) {
        cancelAnimationFrame(id)
        id=0
        update(true)
      }
    }
  }
  window.addEventListener('keydown',e=>{
    if (!active || !validKeys.has(e.code) || e.ctrlKey || e.altKey || e.metaKey) return
    e.preventDefault()
    if (!e.repeat) press(e.code,true)
  },options)
  window.addEventListener('keyup',e=>press(e.code,false),options)
  window.addEventListener('blur',stop,options)
  document.addEventListener('visibilitychange',stop,options)
  canvas.addEventListener('pointerdown',e=>{
    if (!active || drag || e.button!==0) return
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  },options)
  canvas.addEventListener('pointermove',e=>{
    if (!active || drag?.id!==e.pointerId) return
    yaw+=(e.clientX-drag.x)*.005
    pitch=MathUtils.clamp(pitch-(e.clientY-drag.y)*.005,-1.25,1.25)
    drag.x=e.clientX
    drag.y=e.clientY
    update()
  },options)
  canvas.addEventListener('lostpointercapture',e=>{
    if (active && drag?.id===e.pointerId) { drag=null; update(true) }
  },options)
  function enter(focus?:Pair) {
    const {stops,links}=mobility.network
    const a=stops.find(s=>s.id===links[0].from)!.point, b=stops.find(s=>s.id===links[0].to)!.point
    const s=Math.min(.25, 9/distance(a,b))
    point=[a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s]
    yaw=Math.atan2(b[0]-a[0],a[1]-b[1])
    // Pick a viewing location only. It never supplies an entrance or route link.
    if (focus) {
      const options=mobility.roads.flat()
        .filter(p=>clearSegment(mobility.terrain,p,p,3))
        .sort((p,q)=>distance(p,focus)-distance(q,focus))
      const walls={...mobility.terrain,canals:[],lakes:[]}
      const closest=options.length ? distance(options[0],focus) : Infinity
      const nearby=options.filter(p=>distance(p,focus)<closest+55)
      const candidate=nearby.find(p=>clearSegment(walls,p,p,24))
        ?? nearby.find(p=>clearSegment(walls,p,p,12)) ?? options[0]
      if (candidate) {
        point=candidate
        yaw=Math.atan2(focus[0]-point[0],point[1]-focus[1])
      }
    }
    if (!clearSegment(mobility.terrain,point,point)) throw Error('漫游起点被遮挡')
    active=true
    pitch=focus ? .09 : -.04
    blocked=false
    update(true)
  }
  function exit() { active=false; stop() }
  return {camera,enter,exit,press,dispose(){exit();abort.abort()}}
}
