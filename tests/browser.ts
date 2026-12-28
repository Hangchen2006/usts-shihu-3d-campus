import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium, type Page } from 'playwright-core'
import { preview } from 'vite'
import { world } from '../src/data/geo.ts'
import { loadCatalog } from '../scripts/catalog.ts'
import { checkFocus, checkResources, checkRoute, environmentCycle, instrumentResources } from './browserChecks.ts'

const browser = await chromium.launch({
  channel: process.argv.includes('--edge')?'msedge':'chrome', headless: true, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const errors: string[] = []
const screenshots=process.argv.includes('--edge')?'.cache/route1-edge':'.cache/route1-chrome'
const watch = (page: Page) => {
  page.setDefaultTimeout(10000)
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', request => {
    if (!request.url().startsWith('http://127.0.0.1:') && !/^(data|blob):/.test(request.url())) errors.push('非本地资源请求')
  })
  page.on('console', m => {
    if (m.type() === 'error' && !m.text().includes('503')) errors.push(m.text())
  })
}
const button = (page: Page, name: string) => page.getByRole('button',{ name, exact: true })
const shot = async (page: Page, name: string) => {
  await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))))
  return page.screenshot({path: screenshots + '/' + name + '.png'})
}
const assertLayoutClean = async (page: Page, width: number) => {
  const check = await page.evaluate((vw) => {
    const overflow = document.documentElement.scrollWidth > vw + 1
    const clippedMarkers: string[] = []
    document.querySelectorAll<HTMLElement>('.marker').forEach(el => {
      const r = el.getBoundingClientRect()
      if (r.left < -1 || r.right > vw + 1) clippedMarkers.push(`${el.textContent}(${Math.round(r.left)}..${Math.round(r.right)})`)
    })
    const brand = document.querySelector('.brand')?.getBoundingClientRect()
    const nav = document.querySelector('header nav')?.getBoundingClientRect()
    const headerOverlap = !!(brand && nav && brand.right > nav.left + 1)
    return { overflow, clippedMarkers, headerOverlap }
  }, width)
  assert.equal(check.overflow, false, `Horizontal overflow at width ${width}`)
  assert.deepEqual(check.clippedMarkers, [], `Clipped markers at width ${width}: ${check.clippedMarkers.join(', ')}`)
  assert.equal(check.headerOverlap, false, `Header brand/nav overlap at width ${width}`)
}
const server = await preview({ preview: { host: '127.0.0.1', port: 4183, open: false } })
const url = server.resolvedUrls!.local[0]
try {
  console.log(process.argv.includes('--edge')?'Edge':'Chrome', browser.version())
  await mkdir(screenshots, {recursive:true})
  const viewport = { width:1440, height:900 }
  const page = await browser.newPage({ viewport })
  watch(page)
  await page.addInitScript(instrumentResources)
  await page.addInitScript(()=>{
    let draws=0
    Object.defineProperty(window,'campusDraws',{get:()=>draws})
    for (const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'] as const) {
      const original=WebGL2RenderingContext.prototype[method]
      Object.defineProperty(WebGL2RenderingContext.prototype,method,{
        value(this:WebGL2RenderingContext,...args:unknown[]){draws++;return Reflect.apply(original,this,args)}
      })
    }
  })
  const draws=()=>page.evaluate(()=>Reflect.get(window,'campusDraws') as number)
  await page.goto(url)
  const library = button(page,'图书馆')
  await library.waitFor()
  assert.match(await page.locator('footer').innerText(),/示意[\s\S]*OpenStreetMap/)
  await assertLayoutClean(page, viewport.width)
  await shot(page,'desktop')
  const idle=await draws()
  assert.ok(idle>0)
  await page.waitForTimeout(500)
  assert.equal(await draws(),idle,'idle WebGL should not redraw')
  console.log('PASS idle 500 ms, 0 WebGL draw calls')
  await library.click()
  const panel = page.locator('aside')
  assert.match(await panel.innerText(), /SH-BLD-001[\s\S]*未知 · 体块为示意[\s\S]*osm:way\/920093687/)
  await shot(page,'selected')
  await button(page,'附近漫游').click()
  await button(page,'退出漫游').waitFor()
  await shot(page,'near-library')
  await button(page,'退出漫游').click()
  await library.click()
  await page.keyboard.press('Escape')
  await panel.waitFor({state:'hidden'})

  // T05: Search entry (empty non-Shihu result + selecting unnamed courtyard building SH-BLD-027)
  await button(page,'查找建筑').click()
  const searchInput = page.getByRole('searchbox', { name: '搜索石湖校区建筑' })
  await searchInput.fill('江枫校区')
  assert.match(await panel.innerText(), /未找到匹配的石湖校区建筑/)
  await searchInput.fill('SH-BLD-027')
  await shot(page, 'search')
  await panel.getByRole('listitem').first().click()
  assert.match(await panel.innerText(), /SH-BLD-027[\s\S]*未命名建筑[\s\S]*估算[\s\S]*osm:relation\/5321662/)
  await shot(page, 'unnamed-027')
  await button(page,'全景复位').click()
  await panel.waitFor({state:'hidden'})

  await button(page,'图层').click()
  await page.getByRole('switch',{name:'建筑体块'}).uncheck()
  await button(page,'查找建筑').click()
  await searchInput.fill('音乐')
  await searchInput.press('ArrowDown')
  await searchInput.press('Enter')
  assert.match(await panel.innerText(),/SH-BLD-021/)
  await page.locator('.marker[aria-pressed=true]').waitFor()
  await button(page,'全景复位').click()
  await library.waitFor()

  await button(page,'步行路线').click()
  const destination=page.getByRole('combobox',{name:'终点'})
  assert.match(await panel.innerText(),/146 米[\s\S]*2 分 2 秒[\s\S]*1\.2 米/)
  await checkRoute(page,await shot(page,'route'))
  await destination.selectOption('13710570377')
  assert.match(await panel.innerText(),/起点和终点相同/)
  await destination.selectOption('13710570375')
  assert.match(await panel.innerText(),/暂无可用步行路径[\s\S]*桥/)
  assert.equal(await page.locator('.trip-result,.routing a').count(),0)
  await shot(page,'no-path')
  await destination.selectOption('SH-BLD-001')
  assert.match(await panel.innerText(),/缺少已核对的楼门/)
  await page.getByRole('combobox',{name:'起点'}).selectOption('13710570374')
  await destination.selectOption('13710570375')
  await button(page,'交换起终点').click()
  assert.match(await panel.innerText(),/47 米[\s\S]*40 秒/)
  await button(page,'全景复位').click()
  await button(page,'第一人称漫游').click()
  const map=page.locator('.walk-map svg')
  const initial=await map.getAttribute('viewBox')
  await shot(page,'roam')
  await page.keyboard.down('w')
  await page.waitForFunction(v=>document.querySelector('.walk-map svg')?.getAttribute('viewBox')!==v,initial)
  await page.keyboard.up('w')
  const yaw=await map.locator('g').getAttribute('transform')
  await page.mouse.move(555,480)
  await page.mouse.down()
  await page.mouse.move(665,450,{steps:4})
  await page.mouse.up()
  await page.waitForFunction(v=>document.querySelector('.walk-map g')?.getAttribute('transform')!==v,yaw)
  await page.keyboard.press('Escape')
  await library.waitFor()
  assert.equal(await map.count(),0)
  console.log('PASS routing, disconnected graph, walk, keyboard, drag and exit')

  // T05: Data confidence coloring mode & quality tier switching
  await button(page,'图层').click()
  await button(page,'位置质量').click()
  assert.match(await page.locator('.quality-legend').innerText(), /位置已核对 \(24\)[\s\S]*位置估算 \(40\)/)
  await button(page,'关闭').click()
  await shot(page, 'quality-mode')
  await button(page,'图层').click()
  await button(page,'建筑层次').click()
  await button(page,'画质').click()
  const measureZoom=async()=>{
    await page.waitForTimeout(100)
    const current=await draws()
    await button(page,'放大').click()
    await page.waitForFunction(n=>Reflect.get(window,'campusDraws')>n,current)
    const count=(await draws())-current
    await button(page,'缩小').click()
    return count
  }
  const mediumDraws=await measureZoom()
  await button(page,'低').click()
  await page.getByRole('button',{name:'低',pressed:true,exact:true}).waitFor()
  const lowDraws=await measureZoom()
  console.log('WebGL draws at zoom (medium/low)',mediumDraws,lowDraws)
  assert.ok(lowDraws>0 && lowDraws<mediumDraws)
  await button(page,'高').click()
  await shot(page, 'quality-panel')
  await button(page,'中').click()
  await button(page,'关闭').click()
  await checkResources(page,screenshots)

  const compass = button(page,'回正北').locator('span')
  const before = await compass.getAttribute('style')
  await page.mouse.move(390,430)
  await page.mouse.down()
  await page.mouse.move(530,460, {steps:5})
  await page.mouse.up()
  await page.waitForFunction(style => document.querySelector('.compass span')?.getAttribute('style')!==style,before)
  assert.equal(await panel.count(),0)
  await button(page,'回正北').click()
  await page.waitForFunction(() => document.querySelector('.compass span')?.getAttribute('style')?.includes('rotate(0rad)'))
  const scale = page.locator('.scale')
  const start = await scale.getAttribute('style')
  await page.mouse.move(700,440)
  await page.mouse.wheel(0,-160)
  await page.waitForFunction(style => document.querySelector('.scale')?.getAttribute('style')!==style,start)
  await button(page,'全景复位').click()
  await button(page,'俯视图').click()
  await page.locator('.views [aria-pressed=true]').filter({hasText:'俯视图'}).waitFor()
  await shot(page,'plan')
  const markerLeft = await library.evaluate(el => el.style.left)
  await page.mouse.move(450,450)
  await page.mouse.down({ button:'right' })
  await page.mouse.move(510,450,{steps:4})
  await page.mouse.up({ button:'right' })
  await page.waitForFunction(left => [...document.querySelectorAll<HTMLElement>('.marker')].find(n=>n.textContent==='图书馆')?.style.left!==left,markerLeft)
  await button(page,'俯视图').click()
  await button(page,'图层').click()
  await page.getByRole('switch',{name:'建筑标签'}).uncheck()
  await page.getByRole('switch',{name:/坐标轴/}).check()
  await page.getByRole('switch',{name:/树木/}).uncheck()
  await button(page,'关闭').click()
  await library.waitFor({state:'hidden'})
  await shot(page,'coordinates')
  assert.match(await page.locator('.axes').innerText(),/100 m/)
  // No marker or DOM hit area here. Pick the projected GLB roof with a real canvas click.
  const point = loadCatalog().buildings.find(b => b.name==='图书馆')!.point
  const [x,,z] = world(point)
  const ppm = await scale.evaluate(node => node.getBoundingClientRect().width / parseFloat(node.textContent!))
  await page.mouse.click(viewport.width/2+x*ppm,viewport.height/2+z*ppm)
  assert.match(await panel.innerText(),/SH-BLD-001/)
  await page.close()
  console.log('PASS desktop, select, orbit, north, zoom, pan, plan, layers, roof raycast')

  for (const [width,height] of [[390,844],[820,1180],[320,680],[844,390]]) {
    const touch = await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
    watch(touch)
    await touch.goto(url)
    const pin = button(touch,'图书馆')
    await pin.waitFor()
    await assertLayoutClean(touch, width)
    await shot(touch,width === 390 ? 'mobile': width===820?'tablet':'view-'+width)
    if(width===390) await environmentCycle(touch,undefined,true)
    await pin.tap()
    const box = (await touch.locator('aside').boundingBox())!
    assert.ok(box.x>=0 && box.x+box.width<=width+1 && box.y+box.height<=height && box.height<height*(height<520 ? .8 : .6))
    await shot(touch,'touch-'+width)
    await button(touch,'关闭').tap()
    await button(touch,'数据说明').tap()
    assert.match(await touch.locator('aside').innerText(), /64 栋[\s\S]*51 条/)
    await button(touch,'关闭').tap()
    await button(touch,'步行路线').tap()
    await checkRoute(touch,await shot(touch,'route-'+width))
    await button(touch,'关闭').tap()
    await button(touch,'三维视图').tap()
    await button(touch,'第一人称漫游').tap()
    const beforeWalk=await touch.locator('.walk-map svg').getAttribute('viewBox')
    await button(touch,'前进').tap()
    await touch.waitForFunction(v=>document.querySelector('.walk-map svg')?.getAttribute('viewBox')!==v,beforeWalk)
    await shot(touch,'walk-'+width)
    await button(touch,'退出漫游').tap()
    await pin.waitFor()
    await touch.close()
    console.log('PASS touch simulation', width,height)
  }
  const small = await browser.newPage({hasTouch:true,isMobile:true})
  watch(small)
  for (const [width,height] of [[667,375],[320,568],[568,320]]) {
    await small.setViewportSize({width,height})
    await small.goto(url)
    await button(small,'步行路线').tap()
    await checkRoute(small,await shot(small,'route-'+width+'x'+height))
    await button(small,'关闭').tap()
    await button(small,'三维视图').tap()
    await checkFocus(small)
    await shot(small,'focus-'+width+'x'+height)
    console.log('PASS visible route endpoints and search focus',width,height)
  }
  await small.close()
  const retry = await browser.newPage()
  watch(retry)
  await retry.route('**/*.glb', async route=>{
    await retry.getByRole('status').waitFor()
    await shot(retry,'loading')
    await route.fulfill({status:503})
  }, {times:1})
  await retry.goto(url)
  assert.match(await retry.getByRole('alert').innerText(), /503/)
  await shot(retry,'error')
  await retry.route('**/*.glb',route=>route.fulfill({status:200,contentType:'text/html',body:'<html></html>'}),{times:1})
  await button(retry,'重新加载').click()
  assert.match(await retry.getByRole('alert').filter({hasText:'GLB'}).innerText(), /模型路径错误/)
  await button(retry,'重新加载').click()
  await button(retry,'图书馆').waitFor()
  await button(retry,'第一人称漫游').click()
  await retry.locator('canvas').evaluate(el=>(el as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
  assert.match(await retry.getByRole('alert').innerText(),/图形上下文丢失/)
  await button(retry,'重新加载').click()
  await button(retry,'图书馆').waitFor()
  console.log('PASS loading, HTML fallback and WebGL context loss during roam → retry')
  await retry.goto(url+'?empty=1')
  await retry.locator('.axes').waitFor()
  assert.equal(await retry.locator('.marker').count(),0)
  await shot(retry,'empty')
  await retry.close()
  const noGL = await browser.newPage()
  await noGL.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, type: string, ...options: unknown[]) {
        return type.startsWith('webgl') ? null : Reflect.apply(original,this,[type,...options])
      }
    })
  })
  await noGL.goto(url)
  assert.match(await noGL.getByRole('alert').innerText(),/WebGL 2/)
  await noGL.close()
  assert.deepEqual(errors,[])
  console.log('PASS model HTTP 503 → retry, empty scene, WebGL unavailable, no unexpected browser errors')
} finally {
  await browser.close()
  await server.close()
}
