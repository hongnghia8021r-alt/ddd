import {getStore} from '@netlify/blobs'
import {act,rand} from '../../room-core.mjs'
export const config={path:'/play'}
export async function play(store,d){
 if(d.op==='create'){
  const key=rand().slice(0,16)
  const room={p:{},rev:0,phase:'join',host:null,pack:'5',done:0,used:[],v:{},reason:'',expires:Date.now()+3600000}
  return (await store.setJSON(key,room,{onlyIfNew:true})).modified?{key}:{ok:false}
 }
 if(typeof d.key!=='string'||!/^[0-9a-f]{16}$/.test(d.key))return {ok:false}
 for(let i=0;i<8;i++){
  const row=await store.getWithMetadata(d.key,{type:'json'})
  if(!row||row.data.expires<=Date.now())return {ok:false}
  const r=row.data,old=JSON.stringify(r)
  let out
  try{out=act(r,d,Date.now())}catch{return {error:'牌局已更新，请确认空座或等待四人上线后重试'}}
  if(old===JSON.stringify(r)||(!out.me&&d.op!=='leave'))return out
  r.expires=Date.now()+3600000
  if((await store.setJSON(d.key,r,{onlyIfMatch:row.etag})).modified)return out
  await new Promise(f=>setTimeout(f,25+Math.random()*80))
 }
 return {error:'房间忙，请再试一次'}
}
export default async function handler(request){
 if(request.method!=='POST'||!request.headers.get('content-type')?.startsWith('application/json'))return new Response(null,{status:405})
 if(request.headers.get('sec-fetch-site')==='cross-site')return new Response(null,{status:403})
 const body=await request.text()
 if(body.length>2048)return new Response(null,{status:413})
 let d
 try{d=JSON.parse(body)}catch{}
 if(!d||typeof d.op!=='string')return new Response(null,{status:400})
 return Response.json(await play(getStore({name:'rooms',consistency:'strong'}),d),{headers:{'Cache-Control':'no-store'}})
}
