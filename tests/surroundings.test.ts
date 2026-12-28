import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { Matrix4, Mesh, PlaneGeometry, Raycaster, Texture, Vector2, Vector3 } from 'three'
import { origin } from '../src/data/geo.ts'
import { disposeObject } from '../src/data/load.ts'
import { mobility } from '../src/navigation/campus.ts'
import { contains } from '../src/navigation/geometry.ts'
import { applyWorldUVs } from '../src/scene/pbrTextures.ts'
import { moodPresets, skySunPosition } from '../src/scene/atmosphere.ts'
import { SHIHU_DEM as dem, SHIHU_LAKE_ENU as lake } from '../src/scene/shihuDem.ts'
import { makeSurroundings, sampleTerrainHeight } from '../src/scene/surroundings.ts'

test('N31E120 grid: original relative decimetres in north-first rows, EN shoreline', () => {
  const { nx,nz,eMin,eMax,nMin,nMax,baseElevationM,decimeters:h } = dem
  assert.deepEqual(origin, [120.5726,31.2518])
  assert.deepEqual([nx,nz,eMin,eMax,nMin,nMax,baseElevationM],[65,55,-2400,2400,-2000,2000,3.21])
  assert.equal(h.length,nx*nz)
  assert.ok(h.every(Number.isInteger))
  assert.equal(h[Math.floor(h.length/2)],0)
  assert.deepEqual([h[0],h[nx-1],h[h.length-nx],h.at(-1)], [29,56,1164,-27])
  assert.deepEqual([Math.min(...h),Math.max(...h)],[-32,2110])
  assert.equal(lake.length,79)
  assert.deepEqual(lake[0],lake.at(-1))
  assert.ok(lake.every(([e,n])=>Number.isInteger(e) && Number.isInteger(n) && e>1000))
  // Update only after rechecking new source samples, never from smoothed geometry.
  const digest=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
  assert.equal(digest(dem),'e6f5139e329560b37a7d5be387b3e3b234fe420be0748a2a6119e2fb4d457e44')
  assert.equal(digest(lake),'13e8d66dd30bc52efe4fc088dcf5611cd661af804f5e655c5f14776c4f4e34ef')
})

test('drawn terrain clears the campus and clipped lake, forest follows the triangle mesh', t => {
  const map = new Texture()
  const {group,forestMesh,setForestVisible}=makeSurroundings({
    campus:{map,normalMap:map},waterMap:map,waterNormal:map,normalScaleWater:new Vector2(),
  })
  t.after(()=>{disposeObject(group); map.dispose()})
  const terrain=group.getObjectByName('SurroundingsTerrain')
  const water=group.getObjectByName('ShihuLake')
  assert.ok(terrain instanceof Mesh && water instanceof Mesh)
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  const ground=(x:number,z:number)=>{
    ray.ray.origin.set(x,300,z)
    const hit=ray.intersectObject(terrain)[0]
    assert.ok(hit, 'no ground at '+[x,z])
    assert.ok(Math.abs(hit.point.y-sampleTerrainHeight(x,z))<0.001)
    return hit.point.y
  }
  assert.ok(ground(-2400,2000)>80 && ground(-2400,-2000)<10)
  assert.ok(ground(0,0)<0)
  for (const [x,z] of mobility.terrain.boundary) assert.ok(ground(x,z)<0)
  const pos=water.geometry.getAttribute('position')
  const points=new Set<string>()
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),z=pos.getZ(i)
    assert.ok(Math.abs(x)<=2400 && Math.abs(z)<=2000)
    assert.ok(ground(x,z)<water.position.y)
    points.add([x,z].join(','))
  }
  for(const [e,n] of lake) if(e<=2400 && n>=-2000) assert.ok(points.has([e,-n].join(',')))
  assert.equal(forestMesh.count,1650)
  const matrix=new Matrix4()
  for(let i=0;i<forestMesh.count;i+=31) {
    forestMesh.getMatrixAt(i,matrix)
    const {x,y,z}=new Vector3().setFromMatrixPosition(matrix)
    assert.ok(!contains([x,z],mobility.terrain.boundary))
    assert.ok(Math.abs(ground(x,z)-0.8-y)<0.001)
  }
  setForestVisible(false)
  assert.ok(!forestMesh.visible && water.visible && terrain.visible)
})

test('sky glow and environment point in the same direction as each preset sun', () => {
  for (const preset of Object.values(moodPresets)) {
    const {u,v}=skySunPosition(preset.sunPos)
    const phi=2*Math.PI*(1-u), theta=Math.PI*v
    const sky=new Vector3(-Math.cos(phi)*Math.sin(theta),Math.cos(theta),Math.sin(phi)*Math.sin(theta))
    assert.ok(sky.distanceTo(new Vector3(...preset.sunPos).normalize())<1e-6)
  }
})

test('translated roofs share metre-based UVs without modifying GLB positions', () => {
  const geom=new PlaneGeometry(2,2).rotateX(-Math.PI/2)
  const pos=geom.getAttribute('position')
  const before=pos.array.slice()
  applyWorldUVs(geom,10,true,{x:11,y:15,z:-19})
  const uv=geom.getAttribute('uv')
  assert.deepEqual([uv.getX(0),uv.getY(0)],[1,-2])
  assert.deepEqual(pos.array,before)
  geom.dispose()
})
