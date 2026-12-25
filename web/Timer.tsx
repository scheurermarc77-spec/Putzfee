import {useState,useEffect} from 'react'
import {Clock3,Play,Pause,Square,ChevronDown} from 'lucide-react'
import './timer.css'
export type Action='start'|'stop'|'pause'|'resume'
export type Clock={used:number,events:{kind:Action,at:number}[]}
const target=10800000
const pad=(n:number)=>String(n).padStart(2,'0')
const hhmmss=(s:number)=>[Math.floor(s/3600), Math.floor(s/60)%60,s%60].map(pad).join(':')
const zurich=new Intl.DateTimeFormat('de-CH',{timeZone:'Europe/Zurich',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
const label={start:'Eingestempelt',stop:'Ausgestempelt',pause:'Pausenbeginn',resume:'Pausenende'}
export function stats(timer:Clock,now:number){
 const last=timer.events.at(-1)
 const running=last?.kind==='start'||last?.kind==='resume'
 const elapsed=timer.used+(running?Math.max(0,now-last.at):0)
 return {running,paused:last?.kind==='pause',elapsed,left:Math.max(0,target-elapsed)}
}
export function Timer({clock={used:0,events:[]},offset,disabled,send,mini=false}:{clock?:Clock,offset:number,disabled:boolean,send:(action:Action)=>void,mini?:boolean}){
 const [,tick]=useState(0)
 const {running,paused,elapsed,left}=stats(clock,Date.now()+offset)
 const total=clock.events.length
 useEffect(()=>{
  if(!running)return
  const id=setInterval(()=>tick(n=>n+1),500)
  return ()=>clearInterval(id)
 },[running])
 const state=paused?'Pausiert':running?'Läuft':total?'Ausgestempelt':'Bereit'
 return <div className={'clock '+(mini?'compact ':'')+(paused?'paused':running?'running':'')}>
 <div className="clockline"><Clock3 size={18}/><b>Putzzeit</b><span>{state}</span></div>
 <div className="numbers"><div><strong role="timer">{hhmmss(Math.ceil(left/1000))}</strong><small>{left?'Restzeit':'3 Stunden erreicht'}</small></div>
 <div><b>{elapsed>target?'+ '+hhmmss(Math.floor((elapsed-target)/1000)):hhmmss(Math.floor(elapsed/1000))}</b><small>{elapsed>target?'Zusatzzeit':'Arbeitszeit'}</small></div></div>
 <div className="track" role="progressbar" aria-label="Verbleibende Putzzeit" aria-valuemin={0} aria-valuemax={10800} aria-valuenow={Math.ceil(left/1000)}><div style={{width:left/target*100+'%'}}/></div>
 <div className="controls">
 {running||paused?<><button disabled={disabled} onClick={()=>send(paused?'resume':'pause')}>{paused?<Play/>:<Pause/>}{paused?'Fortsetzen':'Pause'}</button>
 <button disabled={disabled} onClick={()=>send('stop')}><Square/>Ausstempeln</button></>:<button disabled={disabled} onClick={()=>send('start')}><Play/>{total?'Erneut einstempeln':'Einstempeln'}</button>}
 </div>
 {total>0&&<details className="stamps"><summary>Zeitstempel ({total})<ChevronDown/></summary>
 {clock.events.map(({kind,at},i)=><div className="stamp" key={i}><span>{label[kind]}</span><time dateTime={new Date(at).toISOString()}>{zurich.format(at)}</time></div>)}
 <div className="stamp sum"><span>Arbeitszeit gesamt</span><b>{hhmmss(Math.floor(elapsed/1000))}</b></div>
 </details>}
 </div>
}
