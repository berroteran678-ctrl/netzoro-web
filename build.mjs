import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const url=new URL(process.env.SPLINE_URL)
if(url.origin!=='https://my.spline.design') throw Error('Invalid Spline URL')
const res=await fetch(url,{signal:AbortSignal.timeout(60000)})
if(!res.ok) throw Error('Spline '+res.status)
const html=await res.text()
const model=Buffer.from(JSON.parse(html.split('app.start(')[1].split(').then')[0]))
if(createHash('sha256').update(model).digest('hex')!=='ec6eb2c4c0b2ab5cf0c87eb72db2807601e7d6be334f42f9c01bfa1dec3d4017')throw Error('Unexpected scene')
mkdirSync('dist',{recursive:true})
writeFileSync('dist/entrada.bin',model)
writeFileSync('dist/robots.txt','User-agent: *\nDisallow: /\n')
writeFileSync('dist/index.html',readFileSync('viewer.html','utf8').replace('SPLINE_ORIGINAL',url.href))
import {cpSync} from 'node:fs'
cpSync('node_modules/@splinetool/runtime/build','dist/build',{recursive:true,filter:path=>!(/\.(gz|br)$/.test(path)||path.includes('standalone'))})
