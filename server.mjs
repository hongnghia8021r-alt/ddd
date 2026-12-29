import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import game from './game.mjs'
const db=new DatabaseSync(process.env.DB_FILE||'rooms.sqlite')
db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY,data TEXT NOT NULL,seq INTEGER NOT NULL,expires INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS room_expiry ON rooms(expires);')
const DB={prepare(sql){return {bind(...args){return {first:()=>db.prepare(sql).get(...args),run:()=>({meta:db.prepare(sql).run(...args)})}}}}}
const limits=new Map()
setInterval(()=>{db.prepare('DELETE FROM rooms WHERE expires<=?').run(Date.now());limits.clear()},60000).unref()
const server=createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,'http://localhost')
 if(!['GET','HEAD','POST'].includes(req.method)){res.writeHead(405).end();return}
 if(req.method==='POST'&&req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host){res.writeHead(403).end();return}
 let raw=''
 for await (const chunk of req){raw+=chunk;if(raw.length>2048){res.writeHead(413).end();return}}
 if(req.method==='POST'){
 const obj=JSON.parse(raw)
 if(!obj||typeof obj!=='object')throw Error()
 if(obj.op==='create'){
 const ip=process.env.TRUST_PROXY==='1'?req.headers['x-real-ip']||req.socket.remoteAddress:req.socket.remoteAddress
 const count=(limits.get(ip)||0)+1;limits.set(ip,count)
 if(count>30||db.prepare('SELECT count(*) AS n FROM rooms').get().n>5000){res.writeHead(429).end('{}');return}
 }}
 const response=await game.fetch(new Request(url,{method:req.method,headers:req.headers,body:raw||undefined}),{DB})
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()')
 res.writeHead(response.status,Object.fromEntries(response.headers))
 res.end(req.method==='HEAD'?undefined:Buffer.from(await response.arrayBuffer()))
 }catch{res.writeHead(400).end('{}')}
})
server.listen(Number(process.env.PORT||8080),process.env.HOST||'127.0.0.1',()=>console.log('Ready',server.address().port))
