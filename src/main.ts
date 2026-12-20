import {Timer} from 'three'
import {loadWorld} from './world'
import {Street,angle,dist} from './sim/street'
import {T} from './tuning'
import {View} from './render/view'
import {place,keys,mini,panel,put} from './ui/parts.js'
import {money} from './ui/game.js'
import {panelCss} from './ui/pixel.js'
import {text} from './ui/text.en'
import './ui/style.css'
const style=document.createElement('style');style.textContent=panelCss();document.head.append(style)
const hud=document.querySelector<HTMLElement>('#hud')!,menu=document.querySelector<HTMLElement>('#menu')!,tags=document.querySelector<HTMLElement>('#tags')!
const btn=(key:string,label:string,kind='paper')=>`<button data-act="${key}" class="btn p-${kind}">${label}</button>`
async function boot(){
 const w=await loadWorld('./world/'),st=new Street(w),view=new View(st)
 await Promise.all([view.init(),document.fonts.load('700 18px "Anek Bangla"')])
 const pressed=new Set<string>()
 let drag=-1,x=0,y=0,dx=0,dy=0
 function act(key:string){if(key==='e')st.toggle();update()}
 window.onkeydown=e=>{if(e.ctrlKey||e.metaKey)return;const key=e.key.toLowerCase();pressed.add(key);if(!e.repeat)act(key);if(key===' ')e.preventDefault()}
 window.onkeyup=e=>pressed.delete(e.key.toLowerCase())
 window.onblur=()=>{pressed.clear();drag=-1}
 window.onpointerdown=e=>{const key=(e.target as Element).closest<HTMLElement>('[data-act]')?.dataset.act
 if(key){if(key==='shift'||key===' ')pressed.add(key);return}
 if(e.clientX<innerWidth*.55){drag=e.pointerId;x=e.clientX;y=e.clientY;dx=dy=0}}
 window.onpointermove=e=>{if(e.pointerId===drag){dx=e.clientX-x;dy=e.clientY-y}}
 window.onpointerup=window.onpointercancel=e=>{if(e.pointerId===drag)drag=-1;else{pressed.delete('shift');pressed.delete(' ')}}
 window.onclick=e=>{const key=(e.target as Element).closest<HTMLElement>('[data-act]')?.dataset.act;if(key)act(key)}
 const has=(a:string,b=a)=>pressed.has(a)||pressed.has(b)
 function step(dt:number){
 let drive=+has('w','arrowup')-+has('s','arrowdown'),turn=+has('d','arrowright')-+has('a','arrowleft')
 if(drag>=0&&Math.hypot(dx,dy)>8){const d=angle(Math.atan2(dx+dy*1.73,-dx+dy*1.73)-st.cart.yaw);drive=Math.cos(d)>.2?1:0;turn=Math.min(1,Math.max(-1,-d*3))}
 st.step(dt,drive,turn,has('shift'),has(' '))
 }
 let last=''
 function update(){
 const c=st.cart,p=st.pitch,d=st.district,home=w.city.pitches[st.target],close=dist(c,p)<=T.pitchRangeM
 const html=place(d.name,close?p.name:'College Street · '+Math.round(dist(c,home))+' m',d.bn)
 +put('Cash tin','ink',[2,8],'right:24px;top:20px',money(0,'head'))
 +mini(c.x,c.z)+keys([['W S','Push'],['A D','Turn'],['Shift',text.lean],['Space',text.brake]])
 +`<div class="center row g8" style="bottom:80px">${close?btn('e','E · '+(st.open?text.pack:text.open),'mustard'):''}</div>
 <div class="touch abs col g8" style="right:120px;bottom:36px">${btn('shift',text.lean)}${btn(' ',text.brake)}</div>`
 if(html!==last){hud.innerHTML=last=html}
 let over=''
 for(const a of w.city.pitches)if(!st.open&&dist(a,c)<T.chalkRangeM){const q=view.project(a.x,a.z,2.6);over+=`<div class="tag" style="left:${q.x}px;top:${q.y}px">${panel('ink',[1,4],a.id===st.home?text.home:a.name)}</div>`}
 tags.innerHTML=over
 }
 const timer=new Timer();timer.connect(document)
 let acc=0,due=0
 function loop(ms:number){timer.update(ms);const dt=Math.min(timer.getDelta(),T.maxFrameSeconds);acc+=dt
 while(acc>=T.stepSeconds){step(T.stepSeconds);acc-=T.stepSeconds}
 view.draw(acc/T.stepSeconds,dt)
 if(ms>=due){update();due=ms+100}
 requestAnimationFrame(loop)}
 menu.innerHTML='';requestAnimationFrame(loop)
}
boot().catch(e=>{console.error(e);document.querySelector('#load')!.textContent='Could not load the street. Enable WebGL 2 and reload.'})
