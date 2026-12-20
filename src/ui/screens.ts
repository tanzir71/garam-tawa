import {place,keys,mini,panel,put,logo,till,stove,pantry,want,tawa,rule,title,body} from './parts.js'
import {GAME,money} from './game.js'
import {bangla} from './pixel.js'
import {text} from './text.en'
import {Game,dishes} from '../sim/game'
import {dist} from '../sim/street'
import type {View} from '../render/view'
import {goal,daysLeft,portions} from '../jobs/run'
import * as K from '../jobs/kitchen'
import {DAY,T} from '../tuning'
export const btn=(key:string,label:string,kind='paper')=>`<button data-act="${key}" class="btn p-${kind}">${label}</button>`
const main=(key:string,label:string)=>btn(key,label,'mustard')
const row=(a:string,b:string|number)=>`<div class="row sp g12">${body(a,'mutp')}${title(b)}</div>`
const card=(name:string,inside:string)=>panel('paper',[10,14],`<h2 class="t-head">${name}</h2>`+rule+inside,'col g8 card')
const wrap=(s:string)=>`<div class="row g8 wrap">${s}</div>`
export function screen(g:Game){
 const page=g.page,s=g.state
 if(page==='title'){
 const last=g.saves.loadRun()
 return `<div class="titleSide col g20"><div class="must">${bangla(GAME.native,20,innerHeight<500?2:3)}</div>
 <h1>${logo(Math.min(innerHeight<500?5:8,Math.floor((innerWidth-64)/54)))}</h1>
 <div class="col g8">${last?main('resume','Resume · Day '+(last.run.day+1))+btn('new','New run','ink'):main('new','New run')}
 ${btn('past','Past runs','ink')}</div>
 ${!g.saves.persistent||g.failed?body('Storage unavailable. This game cannot save.','red'):''}
 <a class="mut" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">${GAME.credit}</a></div>`}
 if(page==='replace')return card('Start another run?',body('This replaces your current save.')+wrap(main('replace','Start')+btn('title','Back')))
 if(page==='past')return card('Past runs',(g.saves.runs().map((r,i)=>wrap(money(r.score)+body(r.days+' days')+btn('replay:'+i,'Replay this seed','ink'))).join('')||body('Finished runs will appear here.'))+btn('title','Back','ink'))
 if(page==='pause')return card('Paused',row('Day '+(s.run.day+1),'Tin '+s.run.money)+body('1 Roll · 2 Chowmein · 3 Pav bhaji')+body('Space to cook · F for flame · C for cha')+main('continue','Continue')+wrap(btn('close','Count the tin')+btn('title','Save and quit')))
 if(page==='receipt'){const {today:t,profit}=s.receipt!
 return card('Day '+s.run.day+' · Counting the tin',money(profit,'head')+row(t.plates+' plates sold',t.sales)+row('Tips',t.tips)+row('Spent',t.spent)+row('Thrown away',t.waste)+row('Burnt',t.burnt)+row('Left without buying',t.walked)+rule+(s.run.over?main('title','Title screen'):main('next','Next day')))}
 return ''}
const ICON={roll:'roll',chow:'chowmein',bhaji:'pav_bhaji'}
const FACE={roll:['paratha','egg_paratha','egg_paratha'],chow:['wok_noodles','wok_noodles','wok_noodles'],bhaji:['bhaji_pan','bhaji_pan','bhaji_pan','bhaji_pan']}
export function strip(g:Game){
 const k=g.k,items=k.items.map(i=>{const m=K.moment(k,i,g.hands)
 return {id:String(i.id),s:FACE[i.dish][i.step],t:m.state==='cooking'?Math.min(.99,m.t/m.ready):1.2,act:m.act[0].toUpperCase()+m.act.slice(1),state:m.state==='late'?'late':''}})
 const pot=k.pot?[{id:'pot',s:'bhaji_pan',n:k.pot.plates,...(K.potState(k)==='catching'?{t:1.2,act:'Stir',state:'late'}:{})}]:[]
 return tawa([...items,...pot],{shelf:k.ready.map(p=>ICON[p.dish]),out:dishes.map((d,i)=>portions(g.run,d)<1?i:-1),places:k.places})
}
export function overlay(g:Game,v:View){
 const s=g.state,r=g.run,c=g.cart,p=g.pitch,d=g.open?g.w.city.districts.find(q=>q.id===p.district)!:g.district,target=g.w.city.pitches[g.target],close=dist(c,p)<=T.pitchRangeM
 const time=(r.hour%24)+':'+String(Math.floor(s.clock/DAY.hourS*60)).padStart(2,'0')
 let html=place(d.name,time+' · '+(close?p.name:target.name+' '+Math.round(dist(c,target))+' m'),d.bn)+till({today:r.today.sales+r.today.tips,streak:r.streak.toFixed(2),month:{have:r.money,goal:goal(r),left:daysLeft(r)}})
 let over=''
 html+=`<div class="center row g4 actions" style="top:20px">${btn('escape','Pause','ink')}${close?btn('e',g.open?'E · Pack up':'E · Raise canopy',g.open?'ink':'mustard'):''}</div>`
 if(g.open){
 html+=stove({meters:[r.gas/100,r.legs/100],flame:['low','mid','high'].indexOf(g.k.flame)}).replace('data-name="Stove"','data-name="Stove" data-act="f"')
 +pantry([['dough','dough'],['egg','eggs'],['vegetables','veg'],['noodles','noodles'],['pav','pav'],['chicken','chicken']].map(([a,b])=>[a,Math.floor(r.stock[b])]))+strip(g)
 if(r.today.plates<4)html+=keys([['1 2 3','Start a dish'],['Space','Flip, toss or mash on mint'],['F','Flame']],'bottom:136px;left:50%;transform:translateX(-50%)')
 const sorted=s.queue.map(o=>{const a=v.cart.getObjectByName('queue_'+o.spot)!,q=v.project(a.matrixWorld.elements[12],a.matrixWorld.elements[14],2.35);return {o,x:q.x,y:q.y}}).sort((a,b)=>a.x-b.x)
 let last=-100
 for(const {o,x,y} of sorted){const left=Math.max(x-40,last+90);last=left;over+=want(ICON[o.dish],1-o.wait/o.patienceS,`left:${left}px;top:${y-58}px`,o.left)}
 }else{
 html+=mini(c.x,c.z)+keys([['W S','Push'],['A D','Turn'],['Shift',text.lean],['Space',text.brake]])+
 `<div class="touch abs col g8" style="right:120px;bottom:36px">${btn('shift',text.lean)}${btn(' ',text.brake)}</div>`
 for(const a of g.w.city.pitches)if(dist(a,c)<T.chalkRangeM){const q=v.project(a.x,a.z,2.6);over+=`<div class="tag" style="left:${q.x}px;top:${q.y}px">${panel('ink',[1,4],a.id===g.home?text.home:a.name)}</div>`}}
 if(g.count||g.popTime>0)over+=put('Pop','ink',[2,6],'top:28%;left:50%;transform:translateX(-50%)',title(g.count?Math.ceil(g.count):g.notice,g.notice==='Burnt'?'red':'must'))
 return [html,over]
}
