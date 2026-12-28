import assert from 'node:assert/strict'
import type { Page } from 'playwright-core'
import { demNotice } from '../src/data/credits.ts'

// Runs before the app loads. Count explicit GL allocations/releases without
// holding strong references to the handles or changing production code.
export function instrumentResources() {
  const live: Record<string,number> = {}
  const gl = WebGL2RenderingContext.prototype
  Object.defineProperty(window,'campusResources',{get:()=>({...live})})
  for (const kind of ['Buffer','Texture','VertexArray','Framebuffer','Renderbuffer','Program']) {
    live[kind] = 0
    const objects = new WeakSet<object>()
    for (const action of ['create','delete']) {
      const name = action + kind
      const original = Reflect.get(gl,name)
      Object.defineProperty(gl,name,{
        value(this: WebGL2RenderingContext,...args:object[]) {
          const result = Reflect.apply(original,this,args)
          if (action==='create' && result) { objects.add(result); live[kind]++ }
          if (action==='delete' && objects.delete(args[0])) live[kind]--
          return result
        },
      })
    }
  }
}

const painted = (page:Page)=>page.evaluate(()=>new Promise<void>(resolve=>
  requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))

export async function checkCredits(page:Page) {
  await page.getByRole('button',{name:'数据说明'}).click()
  const panel=page.locator('aside')
  const text=await panel.innerText()
  for(const part of [demNotice.attribution,demNotice.disclaimer,demNotice.redistribution,'SRC-004','SRC-005'])
    assert.ok(text.includes(part),'missing displayed source notice')
  assert.equal(await panel.getByRole('link',{name:/WorldDEM-30/}).getAttribute('href'),demNotice.licenseUrl)
  await page.getByRole('button',{name:'关闭',exact:true}).click()
}

// Sample the composited scene away from headers, drawers and active controls.
// A CSS-only button change must not count as a lighting change.
async function scenePixels(page:Page, path:string) {
  const png=await page.screenshot({path})
  return page.evaluate(async b64=>{
    const image=new Image()
    image.src='data:image/png;base64,'+b64
    await image.decode()
    const ctx=document.createElement('canvas').getContext('2d')!
    const {width:w,height:h}=image
    ctx.drawImage(image,w*.12,h*.22,w*.44,h*.40,0,0,64,40)
    return Array.from(ctx.getImageData(0,0,64,40).data)
  },png.toString('base64'))
}

export async function environmentCycle(page:Page, dir?:string, touch=false) {
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const action=touch?'tap':'click'
  const frames: number[][]=[]
  const capture=async(name:string)=>{
    await painted(page)
    if (dir) frames.push(await scenePixels(page,dir+'/'+name+'.png'))
  }
  await button('图层')[action]()
  const toggle=page.getByRole('switch',{name:/周边山水/})
  assert.ok(await toggle.isChecked())
  for(const on of [false,true]) {
    await toggle[action]()
    assert.equal(await toggle.isChecked(),on)
    assert.equal(await page.locator('main.has-surroundings').count(),Number(on))
    await capture(on?'surroundings-on':'surroundings-off')
  }
  await button('画质')[action]()
  assert.equal(await button('晴朗日间').getAttribute('aria-pressed'),'true')
  for (const [name,id] of [['黄金黄昏','golden'],['清晨薄雾','morning'],['晴朗日间','day']]) {
    await button(name)[action]()
    assert.equal(await button(name).getAttribute('aria-pressed'),'true')
    assert.equal(await page.locator('.mood-seg [aria-pressed=true]').count(),1)
    await page.locator('main.mood-'+id).waitFor()
    await capture('mood-'+id)
  }
  if (dir) {
    for(const [a,b] of [[0,1],[2,3],[2,4],[3,4]]) {
      const delta=frames[a].reduce((sum,v,i)=>sum+Math.abs(v-frames[b][i]),0)/(64*40*3)
      assert.ok(delta>2,'no visible scene change '+[a,b,delta])
    }
  }
  await button('关闭')[action]()
  await painted(page)
}

export async function checkResources(page: Page, dir:string) {
  const session = await page.context().newCDPSession(page)
  const snapshot = async () => {
    await session.send('HeapProfiler.collectGarbage')
    const heap = await session.send('Runtime.getHeapUsage')
    const handles = await page.evaluate(()=>Reflect.get(window,'campusResources') as Record<string,number>)
    return {heapBytes: heap.usedSize, handles}
  }
  const cycle = async () => {
    const click = (name:string) => page.getByRole('button',{name,exact:true}).click()
    await click('步行路线')
    await page.locator('.trip-result').waitFor()
    await click('交换起终点')
    await click('关闭')
    await click('第一人称漫游')
    await page.keyboard.press('a')
    await page.keyboard.press('s')
    await page.keyboard.press('d')
    await click('退出漫游')
    await click('三维视图')
    await page.getByRole('button',{name:'图书馆',exact:true}).waitFor()
    await page.evaluate(()=>new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  }
  try {
    await checkCredits(page)
    await environmentCycle(page,dir)
    const initial = await snapshot()
    const samples = []
    for(let i=0;i<6;i++) {
      await environmentCycle(page)
      const state=await snapshot()
      samples.push(state.heapBytes)
      assert.deepEqual(state.handles,initial.handles,'environment cycle '+(i+1))
    }
    assert.ok(initial.handles.Texture>0 && initial.handles.Program>0)
    console.log('PASS 6 environment cycles (18 mood changes), after GC',JSON.stringify({initial,samples}))
    await cycle()
    const before = await snapshot()
    for (let i=0; i<6; i++) await cycle()
    const after = await snapshot()
    console.log('6 route/roam cycles, after GC', JSON.stringify({before,after}))
    assert.ok(before.handles.Buffer > 0)
    assert.deepEqual(after.handles, before.handles)
    assert.equal(await page.locator('canvas').count(),1)
    assert.equal(await page.locator('aside,.walk-map').count(),0)
  } finally { await session.detach() }
}

// Check the composite screenshot, so a correct 3D line hidden under HTML fails.
// Only inspect the small strip around the expected central axis of the south path.
export async function checkRoute(page:Page, png:Buffer) {
  const info = await page.evaluate(async data=>{
    const card=document.querySelector('aside')!
    const box=card.getBoundingClientRect()
    const image=new Image()
    image.src='data:image/png;base64,'+data
    await image.decode()
    const ctx=document.createElement('canvas').getContext('2d')!
    ctx.canvas.width=innerWidth
    ctx.canvas.height=innerHeight
    ctx.drawImage(image,0,0,innerWidth,innerHeight)
    const drawer=box.left<innerWidth*.1
    const x=Math.round((drawer?innerWidth:box.left)/2)
    const yEnd=Math.floor(drawer?box.top:innerHeight-60)
    const strip=ctx.getImageData(x-10,60,21,yEnd-60).data
    let start=Infinity, end=-1, line=0
    for(let p=0;p<strip.length;p+=4) {
      const r=strip[p], g=strip[p+1], b=strip[p+2]
      const y=Math.floor(p/84)+60
      if (r<35 && g>105 && g<165 && b>75 && b<135) start=Math.min(start,y)
      if (r>195 && g<115 && b<90) end=Math.max(end,y)
      if (r<100 && g>75 && g<170 && b>180) line++
    }
    return {start,end,line,overflow:card.scrollHeight-card.clientHeight}
  },png.toString('base64'))
  assert.ok(info.start && info.end-info.start>80 && info.line>80, 'route obscured '+JSON.stringify(info))
  assert.ok(info.overflow<=1, 'route card clipped '+JSON.stringify(info))
  assert.equal(await page.locator('.views [aria-pressed=true]').count(),1)
  assert.equal(await page.locator('footer a').getAttribute('href'),'https://www.openstreetmap.org/copyright')
}

export async function checkFocus(page:Page) {
  await page.getByRole('button',{name:'查找建筑'}).tap()
  const input=page.getByRole('searchbox')
  await input.fill('图书馆')
  await input.press('Enter')
  const marker=page.locator('.marker[aria-pressed=true]')
  await marker.waitFor()
  // React can mark the previous frame's label selected before the on-demand
  // renderer publishes the new projection. Wait for the painted view.
  await page.evaluate(()=>new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  assert.ok(await marker.evaluate(el=>{
    const r=el.getBoundingClientRect()
    return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('.marker')===el
  }), 'focused building covered by panel')
  assert.match(await page.locator('aside').innerText(),/SH-BLD-001/)
}
