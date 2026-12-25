import {valid} from '../session/route'
import {getDb} from '../../../db'
import {entries} from '../../../db/schema'
export async function GET(req:Request){
 if(!await valid(req))return new Response(null,{status:401,headers:{"Cache-Control":"no-store"}})
 const days:Record<string,number[]>={}
 for(const {day,slot,value} of await getDb().select().from(entries)){
  const row=days[day]??=Array(10).fill(0)
  if(slot<10)row[slot]=value
 }
 return Response.json(days,{headers:{'Cache-Control':'private, no-store'}})
}
export async function POST(req:Request){
 if(!await valid(req))return new Response(null,{status:401,headers:{"Cache-Control":"no-store"}})
 if(req.headers.get('content-type')!=='application/json'||req.headers.get('sec-fetch-site')==='cross-site')return new Response(null,{status:403})
 const {day,slot,value}=await req.json() as {day:string,slot:number,value:number}
 if(!/^\d{4}-\d\d-\d\d$/.test(day)||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day||!Number.isInteger(slot)||slot<0||slot>10||![0,1].includes(value))return new Response(null,{status:400})
 await getDb().insert(entries).values({day,slot,value}).onConflictDoUpdate({target:[entries.day,entries.slot],set:{value}})
 return new Response(null,{status:204})
}
