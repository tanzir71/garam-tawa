import {Timer} from 'three'
import {loadWorld} from './world'
import {Game} from './sim/game'
import {screen,overlay} from './ui/screens'
import {angle} from './sim/street'
import {T} from './tuning'
import {View} from './render/view'
import {panelCss} from './ui/pixel.js'
import {text} from './ui/text.en'
import './ui/style.css'
const style=document.createElement('style');style.textContent=panelCss();document.head.append(style)
const hud=document.querySelector<HTMLElement>('#hud')!,menu=document.querySelector<HTMLElement>('#menu')!,tags=document.querySelector<HTMLElement>('#tags')!
async function boot(){
 const w=await loadWorld('./world/'),st=new Game(w),view=new View(st)
 await Promise.all([view.init(),document.fonts.load('700 18px "Anek Bangla"')])
 const pressed=new Set<string>()
 let drag=-1,x=0,y=0,dx=0,dy=0
 function act(key:string){st.action(key);update()}
 window.onkeydown=e=>{if(e.ctrlKey||e.metaKey)return;const key=e.key.toLowerCase();pressed.add(key);if(!e.repeat)act(key);if(key===' ')e.preventDefault()}
 window.onkeyup=e=>pressed.delete(e.key.toLowerCase())
 window.onblur=()=>{pressed.clear();drag=-1}
 window.onpointerdown=e=>{const key=(e.target as Element).closest<HTMLElement>('[data-act]')?.dataset.act
 const el=(e.target as Element).closest<HTMLElement>('[data-id],[data-dish]')
 if(el){act(el.dataset.id?'item:'+el.dataset.id:'dish:'+el.dataset.dish);return}
 if(key){if(key==='shift'||key===' ')pressed.add(key);else act(key);return}
 if(st.playing&&st.open){act(' ');return}
 if(e.clientX<innerWidth*.55){drag=e.pointerId;x=e.clientX;y=e.clientY;dx=dy=0}}
 window.onpointermove=e=>{if(e.pointerId===drag){dx=e.clientX-x;dy=e.clientY-y}}
 window.onpointerup=window.onpointercancel=e=>{if(e.pointerId===drag)drag=-1;else{pressed.delete('shift');pressed.delete(' ')}}
 const has=(a:string,b=a)=>pressed.has(a)||pressed.has(b)
 function step(dt:number){
 let drive=+has('w','arrowup')-+has('s','arrowdown'),turn=+has('d','arrowright')-+has('a','arrowleft')
 if(drag>=0&&Math.hypot(dx,dy)>8){const d=angle(Math.atan2(dx+dy*1.73,-dx+dy*1.73)-st.cart.yaw);drive=Math.cos(d)>.2?1:0;turn=Math.min(1,Math.max(-1,-d*3))}
 st.advance(dt,drive,turn,has('shift'),has(' '))
 }
 let last='',lastPage=''
 function update(){
 if(lastPage!==st.page+st.revision){lastPage=st.page+st.revision;menu.dataset.page=st.page;menu.innerHTML=screen(st);hud.innerHTML=tags.innerHTML=last=''}
 if(st.page!=='play')return
 const [html,over]=overlay(st,view)
 if(last!==html)hud.innerHTML=last=html
 tags.innerHTML=over
 }
 const timer=new Timer();timer.connect(document)
 let acc=0,due=0
 function loop(ms:number){timer.update(ms);const dt=Math.min(timer.getDelta(),T.maxFrameSeconds);acc+=dt
 while(acc>=T.stepSeconds){step(T.stepSeconds);acc-=T.stepSeconds}
 if(st.page==='play'||lastPage!==st.page+st.revision||ms<2400)view.draw(acc/T.stepSeconds,dt)
 if(ms>=due){update();due=ms+65}
 requestAnimationFrame(loop)}
 menu.innerHTML='';requestAnimationFrame(loop)
}
boot().catch(e=>{console.error(e);document.querySelector('#load')!.textContent='Could not load the street. Enable WebGL 2 and reload.'})

