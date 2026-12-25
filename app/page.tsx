'use client'
import {useState,useEffect,useRef} from 'react'
import {ChevronLeft,ChevronRight,ChevronDown,CalendarDays,History,CloudCheck,Wallet,Check,Save} from 'lucide-react'
const tasks=[
 ['Abstauben','Unten – Sofa, Fernseher, Bar, alle Wandecken und Ofen. Schneekugeln alle 2–3 Wochen.','Oben – Nachttische, alle Wandecken und Jukebox. Ventilatoren von Zeit zu Zeit.'],
 ['Bad reinigen','Unten – Spiegel, WC, Brünneli, Wände hinter dem WC und neben dem Brünneli. Dusche nach Bedarf.','Oben – Spiegel, WC, Brünneli, Dusche und Wände hinter WC und Brünneli. Badewanne nach Bedarf. Auf jeden Fall staubsaugen.'],
 ['Küche reinigen','Alles wegstellen, Ablagen und Herd putzen. Brünneli mit Zitronenstein reinigen. Fronten und Griffe sowie die Fronten von Backofen und Steamer abwischen.'],
 ['Staubsaugen','Alle Räume, Gänge und Bäder unten und oben staubsaugen.'],
 ['Alle Böden feucht aufnehmen'],
 ['Kellertreppe staubsaugen'],
 ['Schubladen und Kästli reinigen','In Küche und Bad ausräumen und putzen.'],
 ['Kühlschrank putzen'],['Fenster putzen']]
type Days=Record<string,number[]>
const fmt=(d:string,o:Intl.DateTimeFormatOptions)=>new Date(d+'T12:00').toLocaleDateString('de-CH',o)
const key=(d:Date)=>d.toISOString().slice(0,10)
const count=(row:number[])=>row.slice(0,9).filter(Boolean).length
const full=(row?:number[])=>row?.every(Boolean)
const empty=Array(10).fill(0)
export default function Home(){
 const [today,setToday]=useState(''),[day,select]=useState(''),[month,setMonth]=useState('')
 const [days,set]=useState<Days>({}),[state,status]=useState('Verbinden …'),[expanded,expand]=useState('')
 const lock=useRef(false),rev=useRef(0),[ready,enable]=useState(false)
 const [locked,showLock]=useState(false),[message,msg]=useState(''),[waiting,wait]=useState(false)
 function clear(){rev.current++;set({});enable(false);showLock(true);expand('')}
 async function session(code?:string){
  wait(true);msg('')
  try{
   const r=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(code?{code}:{logout:true}),signal:AbortSignal.timeout(12000)})
   if(!r.ok){msg(r.status===429?'Zu viele Versuche. Bitte in 10 Minuten erneut versuchen.':r.status===401?'Die PIN stimmt nicht.':'Verbindung fehlgeschlagen. Bitte erneut versuchen.');return}
   if(code){await sync()}else clear()
  }catch{msg('Verbindung fehlgeschlagen. Bitte erneut versuchen.')}
  finally{wait(false)}
 }
 async function sync(){
  if(lock.current)return
  const ticket=++rev.current
  try{
   const r=await fetch('/api/days',{cache:'no-store',signal:AbortSignal.timeout(5000)})
   if(r.status===401){if(ticket===rev.current)clear();return}
   if(!r.ok)throw Error()
   const data=await r.json() as Days
   if(ticket===rev.current){set(data);showLock(false);enable(true);status('Synchronisiert')}
  }catch{if(ticket===rev.current){status('Verbindung unterbrochen');msg('Verbindung unterbrochen.')}}
 }
 useEffect(()=>{
  const d=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Zurich'}).format(new Date())
  setToday(d);select(d);setMonth(d.slice(0,7));sync()
  const timer=setInterval(()=>{if(!document.hidden)sync()},6000)
  window.addEventListener('focus',sync)
  return ()=>{clearInterval(timer);window.removeEventListener('focus',sync)}
 },[])
 async function write(date:string,slot:number){
  if(lock.current||!ready)return
  lock.current=true;rev.current++
  const row=[...(days[date]||empty)],value=row[slot]?0:1
  if(slot<10)row[slot]=value
  status('Speichert …');set({...days,[date]:row})
  try{
   const r=await fetch('/api/days',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({day:date,slot,value}),signal:AbortSignal.timeout(12000)})
   if(r.status===401){clear();return}
   if(!r.ok)throw Error()
   status('Gespeichert')
  }catch{set(days);status('Speichern fehlgeschlagen')}
  finally{lock.current=false}
 }
 if(locked)return <div className="gate"><form onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const pin=String(new FormData(form).get('pin'));form.reset();session(pin)}}><img src="/bucket.png" width="146" alt=""/><h1>Putzfee</h1><label htmlFor="pin">Gemeinsame PIN eingeben</label><input id="pin" name="pin" autoComplete="current-password" type="password" inputMode="numeric" required minLength={8} maxLength={8} pattern="[0-9]{8}" placeholder="8 Ziffern"/><button className="primary" disabled={waiting}>{waiting?'Wird geprüft …':'Putzplan öffnen'}</button><p role="alert">{message}</p></form></div>
 if(!day)return <main>Putzfee lädt …</main>
 const [y,m]=month.split('-').map(Number)
 const offset=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7
 const shift=(i:number)=>setMonth(key(new Date(Date.UTC(y,m-1+i,1))).slice(0,7))
 const row=days[day]||empty,n=count(row)
 const busy=!ready||state==='Speichert …'
 const error=state.includes('fehl')||state.includes('unterbrochen')
 function box(date:string,i:number){
 return <input type="checkbox" disabled={busy} checked={!!days[date]?.[i]} onChange={()=>write(date,i)} aria-label={tasks[i]?.[0]||'Bezahlt'}/>
 }
 function list(date:string,mini=false){
 return <div className={mini?'mini':'list'}>{tasks.map(([name,...info],i)=><div key={i}>
 {[0,3,5].includes(i)&&<h3>{i===0?'Teil 1 · Grundreinigung':i===3?'Teil 2 · Böden':'Teil 3 · Bei Restzeit'}</h3>}
 <div className="task">{box(date,i)}<label className={days[date]?.[i]?'done':''}><button disabled={busy} onClick={()=>write(date,i)}>{i+1}. {name}</button></label>
 {!!info.length&&<details><summary aria-label={'Hinweise zu '+name}><ChevronDown/></summary>{info.map(t=><p key={t}>{t}</p>)}</details>}</div></div>)}
 <label className="pay">{box(date,9)}Bezahlt<Wallet/></label></div>
 }
 return <><header><nav><img src="/favicon.svg" width="38" alt=""/>Putzfee<span role="status" className={error?'error':''}><CloudCheck size={18}/>{state}</span><button className="exit" disabled={busy||waiting} onClick={()=>session()}>Abmelden</button></nav>{message&&<div role="alert">{message}</div>}</header>
 <main><aside><section className="calendar">
 <div className="line"><CalendarDays/><h2>{fmt(month+'-01',{month:'long',year:'numeric'})}</h2><button aria-label="Vorheriger Monat" onClick={()=>shift(-1)}><ChevronLeft/></button><button aria-label="Nächster Monat" onClick={()=>shift(1)}><ChevronRight/></button></div>
 <div className="grid">{'Mo Di Mi Do Fr Sa So'.split(' ').map(s=><small key={s}>{s}</small>)}
 {Array.from({length:Math.ceil((offset+new Date(Date.UTC(y,m,0)).getUTCDate())/7)*7},(_,i)=>{
 const d=key(new Date(Date.UTC(y,m-1,i-offset+1)))
 return <button key={d} aria-label={d} aria-pressed={day===d} className={[d.startsWith(month)?'':'muted',days[d]?'saved':'',full(days[d])?'green':'',day===d?'active':'',d===today?'now':''].join(' ')} onClick={()=>{select(d);setMonth(d.slice(0,7));if(innerWidth<800)document.querySelector('article')?.scrollIntoView({behavior:'smooth'})}}>{Number(d.slice(-2))}</button>
 })}</div>
 <footer><span>Gespeichert</span><span>Erledigt</span><button onClick={()=>{select(today);setMonth(today.slice(0,7))}}>Heute</button></footer></section>
 <section className="archive"><div className="line"><History/><h2>Gespeicherte Tage</h2><b>{Object.keys(days).length}</b></div>
 {!Object.keys(days).length&&<p>{ready?'Noch keine Tage gespeichert.':'Tage werden geladen …'}</p>}
 {Object.keys(days).sort().reverse().map(d=><div key={d}><button className={'entry '+(full(days[d])?'green':'')} aria-expanded={expanded===d} onClick={()=>{expand(expanded===d?'':d);select(d);setMonth(d.slice(0,7))}}><div>{fmt(d,{weekday:'short',day:'numeric',month:'short',year:'numeric'})}<small>{days[d][9]?'Bezahlt':'Zahlung offen'}</small></div>{count(days[d])}/9<ChevronDown/></button>{expanded===d&&list(d,true)}</div>)}</section></aside>
 <article className={full(row)?'complete':''}><div className="hero"><img src="/bucket.png" alt=""/><strong>{today===day?'Heute':'Putzplan'}</strong><h1>{fmt(day,{weekday:'long',day:'numeric',month:'long'})}</h1>
 <div className="progress">{n} von 9 Aufgaben erledigt<div><div style={{width:n/9*100+'%'}}/></div></div></div>
 <div className="body">{list(day)}
 {!days[day]?<button className="primary" disabled={busy} onClick={()=>write(day,10)}><Save/>Tag speichern</button>:<p className="auto"><Check/>Änderungen werden automatisch gespeichert.</p>}</div></article></main></>
}
