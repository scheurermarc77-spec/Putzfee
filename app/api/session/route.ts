import {env} from 'cloudflare:workers'
import {getDb} from '../../../db'
import {sessions,attempts} from '../../../db/schema'
import {eq,lt,sql} from 'drizzle-orm'
const name='__Host-putzfee'
async function digest(s:string){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('')
}
function token(req:Request){return req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-putzfee=([a-f0-9]{64})(?:;|$)/)?.[1]}
function secret(){return (env as {PUTZFEE_PIN?:string}).PUTZFEE_PIN}
export async function valid(req:Request){
 const t=token(req),pin=secret()
 if(!t||!pin)return false
 const [s]=await getDb().select().from(sessions).where(eq(sessions.digest,await digest(t+pin)))
 return !!s&&s.expires>Date.now()
}
function reply(value:string,age:number){
 return new Response(null,{status:204,headers:{'Cache-Control':'no-store','Set-Cookie':name+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age}})
}
export async function POST(req:Request){
 if(req.headers.get('content-type')!=='application/json'||req.headers.get('sec-fetch-site')==='cross-site')return new Response(null,{status:403})
 const {code,logout}=await req.json() as {code?:string,logout?:boolean}
 const db=getDb(),pin=secret()
 if(!pin||!/^\d{8}$/.test(pin))return new Response(null,{status:503})
 if(logout){
  const t=token(req)
  if(t)await db.delete(sessions).where(eq(sessions.digest,await digest(t+pin)))
  return reply('',0)
 }
 if(typeof code!=='string'||!/^\d{8}$/.test(code))return new Response(null,{status:400})
 const bucket=Math.floor(Date.now()/600000)
 const [row]=await db.insert(attempts).values({bucket,tries:1}).onConflictDoUpdate({target:attempts.bucket,set:{tries:sql`tries+1`}}).returning()
 if(row.tries>10)return new Response(null,{status:429})
 if(await digest(code)!==await digest(pin))return new Response(null,{status:401})
 const t=(crypto.randomUUID()+crypto.randomUUID()).replaceAll('-',''),age=90*86400
 await db.delete(attempts).where(lt(attempts.bucket,bucket+1))
 await db.delete(sessions).where(lt(sessions.expires,Date.now()))
 await db.insert(sessions).values({digest:await digest(t+pin),expires:Date.now()+age*1000})
 return reply(t,age)
}
