// Standalone in the extracted preview. Only the allowlisted static tree is served.
import { createServer } from 'node:http'
import { readdirSync,readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',glb:'model/gltf-binary',md:'text/plain; charset=utf-8'}
const files=new Map()
const base=new URL('./site/',import.meta.url)
for (const name of ['index.html','campus.svg','THIRD_PARTY.md',...readdirSync(new URL('assets/',base)).map(n=>'assets/'+n)]) {
  const type=types[name.split('.').pop()]
  if(!type) continue
  const bytes=readFileSync(new URL(name,base))
  files.set('/'+name,{type,bytes,compressed:gzipSync(bytes)})
}
const server=createServer((req,res)=>{
  const path=req.url.split('?')[0]
  const file=files.get(path==='/'?'/index.html':path)
  if(!file || !['GET','HEAD'].includes(req.method)) {res.writeHead(404);res.end();return}
  const gzip=/\bgzip\b/.test(req.headers['accept-encoding']||'')
  const body=gzip?file.compressed:file.bytes
  if(gzip) res.setHeader('Content-Encoding','gzip')
  res.writeHead(200,{'Content-Type':file.type,'Content-Length':body.length,Vary:'Accept-Encoding','X-Content-Type-Options':'nosniff'})
  res.end(req.method==='HEAD'?undefined:body)
})
server.listen(Number(process.argv[2]??4174),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'))
