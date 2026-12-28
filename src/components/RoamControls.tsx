import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, LogOut } from 'lucide-react'
import { mobility } from '../navigation/campus.ts'
import type { Pose, WalkKey } from '../scene/roam.ts'
import type { Path } from '../data/geo.ts'

const {terrain}=mobility
const path=(line:Path)=>'M'+line.map(p=>p.map(Math.round).join(',')).join('L')
const footprint=terrain.buildings.flat().map(path).join('')
const campus=path(terrain.boundary)
const lakes=terrain.lakes.flat().map(path).join('')
const canals=terrain.canals.map(path).join('')
const roads=mobility.roads.map(path).join('')
const actions = [['KeyW','前进', ArrowUp],['KeyA','向左平移',ArrowLeft],['KeyS','后退',ArrowDown],['KeyD','向右平移',ArrowRight]] as const

export function RoamControls({pose,press,exit}:{
  pose:Pose, press:(key:WalkKey,down:boolean)=>void, exit:()=>void
}) {
  const [x,z]=pose.point
  return <div className="roam">
    <button className="exit card" onClick={exit}><LogOut/>退出漫游</button>
    <div className="walk-map card">
      <svg viewBox={`${x-130} ${z-130} 260 260`} role="img" aria-label="漫游位置，正北向上">
        <path d={campus} fill="#dceadd"/>
        <path d={lakes} fill="#6bbacb"/>
        <path d={canals} fill="none" stroke="#6bbacb" strokeWidth="7"/>
        <path d={roads} fill="none" stroke="#fff" strokeWidth="5"/>
        <path d={footprint} fill="#809998" fillRule="evenodd"/>
        <g transform={`translate(${x} ${z}) rotate(${pose.yaw*180/Math.PI})`}>
          <path d="M0 -19 L13 13 L0 8 L-13 13Z" fill="#007767" stroke="white" strokeWidth="3"/>
        </g>
      </svg>
      <span>N</span>
    </div>
    <div className="dpad" aria-label="移动控制">
      {actions.map(([key,title,Icon])=><button
        key={key} aria-label={title} className="card"
        onPointerDown={e=>{ e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); press(key,true) }}
        onPointerUp={()=>press(key,false)} onPointerCancel={()=>press(key,false)}
        onLostPointerCapture={()=>press(key,false)}
        onContextMenu={e=>e.preventDefault()}
        onKeyDown={e=>{ if(e.key==='Enter'||e.key===' ') press(key,true) }}
        onKeyUp={()=>press(key,false)} onBlur={()=>press(key,false)}
      ><Icon/></button>)}
    </div>
    <div className="walk-hint card" role="status">
      <strong>{pose.blocked?'前方受阻，请换方向':'自由漫游 · 非实地导航'}</strong>
      <span className="keyboard">WASD 移动 · 拖动或方向键转向 · Esc 退出</span>
      <span className="touch">按住方向按钮移动，拖动画面转向</span>
    </div>
  </div>
}
