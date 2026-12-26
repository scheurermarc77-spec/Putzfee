import {createRoot} from 'react-dom/client'
import '../app/globals.css'
const endpoint='https://kfpxheegmeupnuzqjqqt.supabase.co/rest/v1/'
const headers={apikey:'sb_publishable_vlP2dIHDTK-VY5LK-jeS_w_tN04WaK0','Content-Type':'application/json'}
'use client'
import {useState,useEffect,useRef} from 'react'
import {SprayCan,Layers,Hourglass,Settings,Trash2,X,Plus,ChevronLeft,ChevronRight,ChevronDown,CalendarDays,History,CloudCheck,Wallet,Check,Save} from 'lucide-react'
import './extra.css'
import {Timer,type Clock,type Action} from './Timer'
type Item={id:string,title:string,note:string,part:number,area?:string}
type Row={timer:Clock,tasks:Item[],done:Record<string,boolean>,paid:boolean,generation:string}
type Plan={nowMs:number,tasks:Item[],version:number,days:Record<string,Row>}
const lines=(text:string)=>text.split('\n').map(t=>t.trim()).filter(Boolean)
const parts=['Grundreinigung','Böden','Bei Restzeit']
const fmt=(d:string,o:Intl.DateTimeFormatOptions)=>new Date(d+'T12:00').toLocaleDateString('de-CH',o)
const key=(d:Date)=>d.toISOString().slice(0,10)
const count=(row:Row)=>row.tasks.filter(x=>row.done[x.id]).length
const finished=(row?:Row)=>!!row&&row.tasks.length>0&&count(row)===row.tasks.length
const full=(row?:Row)=>finished(row)&&row?.paid
async function rpc(name:string,body:object={}){
 const r=await fetch(endpoint+'rpc/pf_'+name,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(11000)})
 if(!r.ok)throw Error()
 return r.json()
}
function Celebration(){
 const rain=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const colors=['#814fe7','#f88ab7','#1ac991','#ffc546','#57acfd']
  for(let i=0;i<130;i++){
   const el=document.createElement('i')
   el.style.left=Math.random()*100+'%'
   el.style.background=colors[i%5]
   rain.current?.appendChild(el)
   const drift=Math.random()*260-130
   el.animate([{transform:'translate(0,-30px)'},{transform:'translate('+drift+'px,115vh) rotate('+Math.random()*1200+'deg) rotateX(800deg)'}],{duration:1800+Math.random()*1600,delay:Math.random()*700,easing:'ease-in'})
  }
 },[])
 return <div className="party" ref={rain}><strong role="status">🎉 Saubere Sache - danke.</strong></div>
}
const presets=['Unten','Oben','Küche','Bad','Keller','Aussen']
function detail(text:string){
 const m=text.match(/^(.{1,40}?)(\s+[-–—]\s+|:\s+)(.*)$/)
 const name=m?.[1].trim()||''
 return {area:presets.find(a=>a.toLowerCase()===name.toLowerCase())||name,title:m?m[3]:text,raw:text}
}
function grouped(note:string){
 const groups=new Map<string,ReturnType<typeof detail>[]>()
 for(const raw of new Set(lines(note))){
  const row=detail(raw)
  if(!groups.has(row.area))groups.set(row.area,[])
  groups.get(row.area)!.push(row)
 }
 return [...groups.values()].flat()
}
function AreaSelect({value,options,change,label}:{value:string,options:string[],change:(s:string)=>void,label:string}){
 return <select aria-label={label} value={value} onChange={e=>{
  const val=e.target.value
  if(val!=='__new__')return change(val)
  const name=window.prompt('Name der neuen Untergruppe')?.trim()
  if(!name)return
  if(name.length>40||/\s[-–—]\s|:\s/.test(name)||name==='__new__')return window.alert('Bitte einen kurzen Namen ohne Trennzeichen eingeben.')
  change(options.find(a=>a.toLowerCase()===name.toLowerCase())||name)
 }}>
 <option value="">Ohne Untergruppe</option>
 {options.map(a=><option key={a}>{a}</option>)}
 <option value="__new__">+ Eigene Untergruppe</option>
 </select>
}
type Draft=Item & {rows:ReturnType<typeof detail>[]}
function serialize(t:Draft){
 const {rows,...item}=t
 const note=rows.filter(r=>r.title.trim()).map(r=>{
  const old=detail(r.raw)
  if(old.area===r.area&&old.title===r.title.trim())return r.raw
  return (r.area?r.area+' – ':'')+r.title.trim()
 }).join('\n')
 return {...item,title:item.title.trim(),note}
}
function Editor({plan,day,close,refresh}:{plan:Plan,day:string,close:()=>void,refresh:()=>Promise<void>}){
 const [base]=useState(plan),[items,edit]=useState<Draft[]>(()=>base.tasks.map(t=>({...t,rows:grouped(t.note)}))),[also,apply]=useState(false)
 const [open,unlock]=useState(false),[err,msg]=useState(''),[busy,wait]=useState(false)
 const pwd=useRef(''),dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{dialog.current?.showModal();return()=>{pwd.current=''}},[])
 const options=[...new Set([...presets,...items.flatMap(t=>[t.area||'',...t.rows.map(r=>r.area)])].filter(Boolean))]
 function change(id:string,patch:Partial<Draft>){edit(old=>old.map(t=>t.id===id?{...t,...patch}:t))}
 function add(){
  const id='t'+crypto.randomUUID()
  edit(old=>[...old,{id,title:'',note:'',part:3,rows:[]}])
  requestAnimationFrame(()=>document.getElementById(id)?.focus())
 }
 function modify(t:Draft,j:number,patch:Partial<Draft['rows'][number]>){
  change(t.id,{rows:t.rows.map((r,k)=>k===j?{...r,...patch}:r)})
 }
 function append(t:Draft){
  change(t.id,{rows:[...t.rows,{area:t.area||'',title:'',raw:''}]})
  requestAnimationFrame(()=>document.getElementById(t.id+'-'+t.rows.length)?.focus())
 }
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy)return
  if(!open)pwd.current=String(new FormData(e.currentTarget).get('pw'))
  if(open&&(!items.length||items.some(t=>!t.title.trim())))return msg('Bitte gib jeder Aufgabe einen Titel.')
  const prepared=items.map(serialize).sort((a,b)=>a.part-b.part)
  if(open&&prepared.some(t=>t.note.length>2000))return msg('Bitte kürze die Detailaufgaben auf höchstens 2000 Zeichen pro Aufgabe.')
  if(open&&prepared.some(t=>new Set(lines(t.note).map(x=>JSON.stringify([detail(x).area,detail(x).title]))).size!==lines(t.note).length))return msg('Eine Detailaufgabe kommt in derselben Untergruppe doppelt vor.')
  wait(true);msg('')
  try{
   const result=await rpc('settings',{pw:pwd.current,...(open?{items:prepared,ver:base.version,target:also?day:null,gen:also?base.days[day]?.generation:null}:{})})
   if(result==='ok'){
    if(!open)unlock(true)
    else {await refresh();close()}
   }else msg(result==='locked'?'Zu viele Versuche. Bitte in 10 Minuten erneut versuchen.':result==='changed'?'Die Liste wurde inzwischen geändert. Öffne die Einstellungen erneut.':result==='bad'?'Bitte die Aufgaben prüfen.':'Das Passwort stimmt nicht.')
  }catch{msg('Keine Verbindung. Bitte nochmals versuchen.')}finally{wait(false)}
 }
 return <dialog ref={dialog} onCancel={e=>{e.preventDefault();if(!busy)close()}} aria-labelledby="settingsTitle">
 <form className="config" onSubmit={submit}>
 <div className="line"><Settings/><h2 id="settingsTitle">Einstellungen</h2><button type="button" aria-label="Schliessen" disabled={busy} onClick={close}><X/></button></div>
 {open?<><p>Die Vorlage gilt für neu gespeicherte Tage. Bereits gespeicherte Tage behalten ihre Liste.</p>
 {base.days[day]&&<label className="also"><input type="checkbox" checked={also} onChange={e=>apply(e.target.checked)}/>Auch für den {fmt(day,{dateStyle:'long'})} übernehmen</label>}
 <div className="editList">{items.map((t,i)=><fieldset key={t.id}><legend>Aufgabe {i+1}</legend>
 <div className="line"><input required maxLength={120} id={t.id} aria-label={'Titel '+(i+1)} placeholder="Neue Aufgabe" value={t.title} onChange={e=>change(t.id,{title:e.target.value})}/>
 <button type="button" className="red" aria-label={t.title+' entfernen'} disabled={items.length===1} onClick={()=>edit(items.filter(x=>x.id!==t.id))}><Trash2/></button></div>
 <select aria-label="Bereich" value={t.part} onChange={e=>change(t.id,{part:Number(e.target.value)})}>{parts.map((p,j)=><option key={p} value={j+1}>{j+1} · {p}</option>)}</select>
 <div className="detailEdit">Untergruppe der Hauptaufgabe</div>
 <AreaSelect value={t.area||''} label={'Untergruppe für Aufgabe '+(i+1)} options={options} change={area=>change(t.id,{area})}/>
 <details className="editSubs">
 <summary>Detailaufgaben ({t.rows.length})<ChevronDown/></summary>
 {t.rows.map((r,j)=><div key={j} className="editPoint">
 <div className="line"><span>{i+1}.{j+1}</span><AreaSelect label={'Untergruppe für '+(i+1)+'.'+(j+1)} value={r.area} options={options} change={area=>modify(t,j,{area})}/>
 <button type="button" className="red" aria-label={'Detailaufgabe '+(j+1)+' entfernen'} onClick={()=>change(t.id,{rows:t.rows.filter((_,k)=>k!==j)})}><Trash2/></button></div>
 <input id={t.id+'-'+j} aria-label={'Detailaufgabe '+(i+1)+'.'+(j+1)} value={r.title} placeholder="Detailaufgabe" required onChange={e=>modify(t,j,{title:e.target.value})}/>
 </div>)}
 <button className="add" type="button" onClick={()=>append(t)}><Plus/>Detailaufgabe hinzufügen</button>
 </details>
 </fieldset>)}</div>
 <button type="button" className="add" disabled={items.length>=80} onClick={add}><Plus/>Aufgabe hinzufügen</button></>:<label>Passwort<input name="pw" type="password" autoComplete="current-password" autoFocus required/></label>}
 {err&&<p className="red" role="alert">{err}</p>}
 <button className="primary" disabled={busy}>{busy?'Bitte warten …':open?'Änderungen speichern':'Einstellungen öffnen'}</button></form></dialog>
}
export default function Home(){
 const [today,setToday]=useState(''),[day,select]=useState(''),[month,setMonth]=useState('')
 const [plan,set]=useState<Plan>({nowMs:0,tasks:[],version:0,days:{}}),[state,status]=useState('Verbinden …'),[expanded,expand]=useState('')
 const [editing,edit]=useState(false),[party,celebrate]=useState(0)
 const [clockOffset,setOffset]=useState(0)
 const lock=useRef(false),rev=useRef(0),ready=!!plan.version,{days}=plan
 useEffect(()=>{if(party){const t=setTimeout(()=>celebrate(0),4200);return()=>clearTimeout(t)}},[party])
 async function sync(){
  if(lock.current)return
  const ticket=++rev.current
  try{
   const start=Date.now()
   const data=await rpc('plan') as Plan
   if(ticket===rev.current){setOffset(data.nowMs-(start+Date.now())/2);set(data);status('Synchronisiert')}
  }catch{if(ticket===rev.current)status('Verbindung unterbrochen')}
 }
 useEffect(()=>{
  const zurich=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Zurich'})
  const d=zurich.format(new Date())
  setToday(d);select(d);setMonth(d.slice(0,7));sync()
  const visible=()=>{if(!document.hidden){setToday(zurich.format(new Date()));sync()}}
  const timer=setInterval(visible,6000)
  document.addEventListener('visibilitychange',visible)
  window.addEventListener('focus',visible)
  return ()=>{document.removeEventListener('visibilitychange',visible);clearInterval(timer);window.removeEventListener('focus',visible)}
 },[])
 async function stamp(date:string,action:Action){
  if(lock.current||!ready)return
  const saved=days[date]
  lock.current=true;rev.current++;status('Speichert …')
  try{
   const start=Date.now()
   const data=await rpc('clock',{d:date,action,gen:saved?.generation??null,ver:plan.version,expected:saved?.timer.events.length??0}) as {row:Row,nowMs:number}
   setOffset(data.nowMs-(start+Date.now())/2)
   set({...plan,days:{...days,[date]:data.row}})
   status('Gespeichert')
  }catch{
   lock.current=false
   await sync()
   window.alert('Zeitstempel nicht bestätigt. Bitte prüfe den aktuellen Verlauf, bevor du erneut stempelst.')
  }finally{lock.current=false}
 }
 async function write(date:string,k:string){
  if(lock.current||!ready)return
  const prev=days[date]
  if(k==='remove'&&!window.confirm('Den '+fmt(date,{dateStyle:'long'})+' mit allen Häkchen, Zeitstempeln und dem Zahlungsstatus löschen?'))return
  const checked=k==='paid'?!prev?.paid:!prev?.done[k]
  lock.current=true;rev.current++;status('Speichert …')
  try{
   const result=await rpc('edit',{d:date,k,checked,gen:prev?.generation??null,ver:plan.version}) as Row|null
   const next={...days}
   if(k==='remove'){delete next[date];expand('');celebrate(0)}
   else if(result){
    next[date]=result
    if(k.startsWith('t')&&checked&&!finished(prev)&&finished(result))celebrate(Date.now())
    if(!checked&&k.startsWith('t'))celebrate(0)
   }
   set({...plan,days:next});status(k==='remove'?'Tag gelöscht':'Gespeichert')
  }catch{status('Speichern fehlgeschlagen');window.alert('Die Änderung konnte nicht bestätigt werden. Der Kalender wird aktualisiert.');lock.current=false;await sync()}
  finally{lock.current=false}
 }
 if(!day)return <main>Putzfee lädt …</main>
 const [y,m]=month.split('-').map(Number)
 const offset=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7
 const shift=(i:number)=>setMonth(key(new Date(Date.UTC(y,m-1+i,1))).slice(0,7))
 const row=days[day],n=row?count(row):0,total=(row?.tasks||plan.tasks).length
 const busy=!ready||state==='Speichert …'
 const error=state.includes('fehl')||state.includes('unterbrochen')
 function list(date:string,mini=false){
 const saved=days[date],tasks=saved?.tasks||plan.tasks
 return <div className={mini?'mini':'list'}><Timer key={date} clock={saved?.timer} offset={clockOffset} disabled={busy} send={action=>stamp(date,action)} mini={mini}/>{parts.map((name,idx)=>{
 const group=tasks.filter(t=>t.part===idx+1)
 if(!group.length)return null
 const Icon=[SprayCan,Layers,Hourglass][idx]
 const done=group.filter(t=>saved?.done[t.id]).length
 return <div key={idx} className={'zone zone'+(idx+1)} role="group" aria-label={name}>
 <h3><span className="mark"><Icon aria-hidden="true"/></span>
 <span><small>Teil {idx+1}</small>{name}</span>
 <span className={'score'+(done===group.length?' achieved':'')} aria-label={done+' von '+group.length+' erledigt'}>{done===group.length&&<Check/>}{done}/{group.length}</span></h3>
 {group.map(task=>{
 const {id,title,note}=task,i=tasks.indexOf(task)
 const details=grouped(note)
 const points=details.filter(t=>saved?.done[id+':'+t.raw]).length
 const mixed=points>0&&points<details.length
 return <div key={id} className={'task '+(saved?.done[id]?'ticked':'')}>
 <input type="checkbox" ref={el=>{if(el)el.indeterminate=mixed}} disabled={busy} checked={!!saved?.done[id]} onChange={()=>write(date,id)} aria-label={title}/>
 <label><button disabled={busy} onClick={()=>write(date,id)}><span className="ordinal">{i+1}.</span><span>{title}{task.area&&<span className="areaTag">{task.area}</span>}</span></button></label>
 {details.length>0&&<details className="subs" key={date+id}>
 <summary aria-label={'Detailaufgaben zu '+title+', '+points+' von '+details.length+' erledigt'}><span>{points}/{details.length} Detailaufgaben</span><span className="submeter" aria-hidden="true"><span style={{width:(100*points/details.length)+'%'}}/></span><ChevronDown/></summary>
 <div>{details.map(({raw,area,title:caption},index)=>{
 const k=id+':'+raw,yes=!!saved?.done[k]
 const heading=area||'Weitere'
 return <div key={k}>{details[index-1]?.area!==area&&(area||details.some(r=>r.area))&&<div className="area">{heading}</div>}<label className={'subrow '+(yes?'ticked':'')}><input type="checkbox" disabled={busy} checked={yes} onChange={()=>write(date,k)} aria-label={raw}/><span>{i+1}.{index+1}</span><span>{caption}</span></label></div>
 })}</div></details>}</div>})}</div>})}
 <label className={'pay '+(saved?.paid?'ticked':'')}><input type="checkbox" disabled={busy} checked={!!saved?.paid} onChange={()=>write(date,'paid')}/>Bezahlt<Wallet/></label>
 {saved&&<button className="removeDay red" disabled={busy} onClick={()=>write(date,'remove')}><Trash2/>Tag löschen</button>}</div>
 }
 return <><header><nav><img src="./putzfee-180.png" width="38" alt=""/>Putzfee<span role="status" className={error?'error':''}><CloudCheck size={18}/>{state}</span><button className="gear" title="Einstellungen" aria-label="Einstellungen" disabled={busy} onClick={()=>edit(true)}><Settings/></button></nav></header>
 <main><aside><section className="calendar">
 <div className="line"><CalendarDays/><h2>{fmt(month+'-01',{month:'long',year:'numeric'})}</h2><button aria-label="Vorheriger Monat" onClick={()=>shift(-1)}><ChevronLeft/></button><button aria-label="Nächster Monat" onClick={()=>shift(1)}><ChevronRight/></button></div>
 <div className="grid">{'Mo Di Mi Do Fr Sa So'.split(' ').map(s=><small key={s}>{s}</small>)}
 {Array.from({length:Math.ceil((offset+new Date(Date.UTC(y,m,0)).getUTCDate())/7)*7},(_,i)=>{
 const d=key(new Date(Date.UTC(y,m-1,i-offset+1)))
 return <button key={d} aria-label={d===today?'Heute, '+d:d} aria-current={d===today?'date':undefined} aria-pressed={day===d} className={[d.startsWith(month)?'':'muted',days[d]?'saved':'',full(days[d])?'green':'',day===d?'active':'',d===today?'now':''].join(' ')} onClick={()=>{select(d);setMonth(d.slice(0,7));if(innerWidth<800)document.querySelector('article')?.scrollIntoView({behavior:'smooth'})}}>{Number(d.slice(-2))}</button>
 })}</div>
 <footer><span>Gespeichert</span><span>Erledigt</span><button onClick={()=>{select(today);setMonth(today.slice(0,7))}}>Heute</button></footer></section>
 <section className="archive"><div className="line"><History/><h2>Gespeicherte Tage</h2><b>{Object.keys(days).length}</b></div>
 {!Object.keys(days).length&&<p>{ready?'Noch keine Tage gespeichert.':'Tage werden geladen …'}</p>}
 {Object.keys(days).sort().reverse().map(d=><div key={d}><button className={'entry '+(full(days[d])?'green':'')} aria-expanded={expanded===d} onClick={()=>{expand(expanded===d?'':d);select(d);setMonth(d.slice(0,7))}}><div>{fmt(d,{weekday:'short',day:'numeric',month:'short',year:'numeric'})}<small>{d===today?'Heute · ':''}{days[d].paid?'Bezahlt':'Zahlung offen'}</small></div>{count(days[d])}/{days[d].tasks.length}<ChevronDown/></button>{expanded===d&&list(d,true)}</div>)}</section></aside>
 <article className={full(row)?'complete':''}><div className="hero"><img src="./bucket.png" alt=""/><strong>{today===day?'Heute':'Putzplan'}</strong><h1>{fmt(day,{weekday:'long',day:'numeric',month:'long'})}</h1>
 <div className="progress">{n} von {total} Aufgaben erledigt<div><div style={{width:n/Math.max(total,1)*100+'%'}}/></div></div></div>
 <div className="body">{list(day)}
 {!days[day]?<button className="primary" disabled={busy} onClick={()=>write(day,"save")}><Save/>Tag speichern</button>:<p className="auto"><Check/>Änderungen werden automatisch gespeichert.</p>}</div></article></main>{editing&&<Editor day={day} plan={plan} close={()=>edit(false)} refresh={sync}/>}{party>0&&<Celebration key={party}/>}</>
}
createRoot(document.getElementById('root')!).render(<Home/>)
