// Optional source comparison, independent of the offline test suite. See tests/README.md.
// Byte ranges are for the pinned N31E120 COG only. Never decode a changed layout by guesswork.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { eastNorth, origin, type Pair } from '../src/data/geo.ts'
import { SHIHU_DEM as dem } from '../src/scene/shihuDem.ts'

const readRange = (file:string, digest:string)=>{
  const bytes=readFileSync('.cache/dem/'+file)
  assert.equal(createHash('sha256').update(bytes).digest('hex'),digest,'Review N31E120 source version and COG layout')
  return bytes
}
const header=readRange('header-check.bin','5c45e60645e7156a1d9356b05135396cd2d4fcf1ffde633e2a1d96035830df28')
const data=readRange('both.bin','84b50ef030c4f108e8d3a2ab4be81a530cda57e52669369d344c13cc07a84e43')
// PixelIsPoint, top-left sample at 120E 32N. COG tiles 9 and 10 cover grid columns 1 and 2 in row 2.
const side=1024
const pixel=header.readDoubleLE(414)
assert.equal(pixel,1/3600)
const west=header.readDoubleLE(462), north=header.readDoubleLE(470)
const blocks=[9,10].map(id=>{
  const start=header.readUInt32LE(1096+4*id)-31126287
  const length=header.readUInt32LE(1160+4*id)
  const bytes=inflateSync(data.subarray(start,start+length),{maxOutputLength:side*side*4})
  assert.equal(bytes.length,side*side*4)
  // TIFF predictor 3: undo byte differencing per scanline, then interleave the four byte planes.
  const rowBytes=4*side
  const floats=Buffer.alloc(bytes.length)
  for(let row=0;row<bytes.length;row+=rowBytes) {
    for(let j=1;j<rowBytes;j++) bytes[row+j]+=bytes[row+j-1]
    for(let j=0;j<rowBytes;j++) floats[row+(j%side)*4+Math.floor(j/side)]=bytes[row+j]
  }
  return floats
})
function value(x:number,y:number) {
  const row=y-2*side
  assert.ok(row>=0 && row<side)
  return blocks[Math.floor(x/side)-1].readFloatBE(4*(row*side+x%side))
}
function sample([lon,lat]:Pair) {
  const x=(lon-west)/pixel, y=(north-lat)/pixel
  const i=Math.floor(x), j=Math.floor(y)
  const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
  return lerp(lerp(value(i,j),value(i+1,j),x-i),lerp(value(i,j+1),value(i+1,j+1),x-i),y-j)
}

// Invert the local linearized WGS84 scales used for DEM sampling, then
// quantify their difference from the campus ECEF tangent-plane transform.
const rad=Math.PI/180, lat=origin[1]*rad
const e2=1-(1-1/298.257223563)**2
const w=Math.sqrt(1-e2*Math.sin(lat)**2)
const scaleE=rad*6378137*Math.cos(lat)/w
const scaleN=rad*6378137*(1-e2)/w**3
const base=sample(origin)
assert.equal(Number(base.toFixed(2)),dem.baseElevationM)
let maxHeightError=0, maxHorizontalOffset=0
const {nx,nz,eMin,eMax,nMin,nMax,decimeters}=dem
assert.equal(decimeters.length,nx*nz)
for (const [i,h] of decimeters.entries()) {
  const e=eMin+(i%nx)*(eMax-eMin)/(nx-1)
  const n=nMax-Math.floor(i/nx)*(nMax-nMin)/(nz-1)
  const coords:Pair=[origin[0]+e/scaleE,origin[1]+n/scaleN]
  const [exactE,exactN]=eastNorth(coords)
  maxHorizontalOffset=Math.max(maxHorizontalOffset,Math.hypot(exactE-e,exactN-n))
  const relative=sample(coords)-base
  maxHeightError=Math.max(maxHeightError,Math.abs(relative-h/10))
  assert.equal(Math.round(relative*10) || 0,h,'DEM sample '+i)
}
assert.ok(maxHorizontalOffset<1)
console.log('PASS N31E120', {samples:nx*nz,base,maxHeightError,maxHorizontalOffset})
