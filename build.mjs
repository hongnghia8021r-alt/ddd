import {readFile,writeFile,mkdir} from 'node:fs/promises'
import app from './game.mjs'
await mkdir('public',{recursive:true})
for(const path of ['/','/icon.png','/sw.js','/manifest.webmanifest','/license']){
 const r=await app.fetch(new Request('https://localhost'+path),{})
 if(!r.ok)throw Error(path)
 const data=path==='/'?(await r.text()).replace('后续开房时清理','过期数据定期清理'):Buffer.from(await r.arrayBuffer())
 await writeFile(path==='/'?'public/index.html':'public'+path,data)
}
const source=await readFile('game.mjs','utf8')
const core=source.slice(source.indexOf('const cards='),source.indexOf('async function play('))
if(!core.includes('function act('))throw Error('Missing room logic')
await writeFile('room-core.mjs',core+'\nexport {act,rand}\n')
