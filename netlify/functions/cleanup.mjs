import {getStore} from '@netlify/blobs'
export const config={schedule:'14 * * * *'}
export default async function cleanup(){
 const store=getStore({name:'rooms',consistency:'strong'})
 for await(const page of store.list({paginate:true})){
  for(const {key} of page.blobs){
   const row=await store.getWithMetadata(key,{type:'json'})
   if(row&&row.data.expires<Date.now()-60000)await store.delete(key)
  }
 }
}
