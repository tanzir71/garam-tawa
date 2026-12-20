import {Street,dist} from './street'
import type {World} from '../world'
import type {Person,Run,Shift,Day,Plan,Start} from '../jobs/types'
import * as K from '../jobs/kitchen'
import {act,newRun,canMake,portions,summary} from '../jobs/run'
import {makePlans,arrivals,crowdAt,pull,reasons,buys} from '../jobs/generator'
import {newSeed} from '../jobs/rng'
import {makeSaves,autosave} from '../jobs/save'
import {BOARD,DAY,DISH,T} from '../tuning'
export const dishes:K.Dish[]=['roll','chow','bhaji']
type Customer=Person&{spot:number,left:number,wait:number}
function fresh(){return {clock:0,k:K.newKitchen(),queue:[] as Customer[],line:[] as Person[],eaters:[] as {who:string,left:number}[],open:false,screen:'play',receipt:null as ReturnType<typeof act.close>|null}}
type Session=ReturnType<typeof fresh>&{run:Run;day:Day;plans:Plan[]}
export class Game extends Street{
 saves=makeSaves<Session,{}>()
 active=false;page='title';state!:Session;count=0;notice='';popTime=0;failed=false;returnTo='title';replay?:Start
 get run(){return this.state.run as Shift}
 get k(){return this.state.k}
 get hands(){return this.run.legs<30?.7:1}
 get playing(){return this.page==='play'&&!this.count}
 constructor(w:World){super(w)
 this.arrive(T.homeId);this.toggle()
 autosave(this.saves,()=>this.snapshot())
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&this.playing)this.go('pause')})
 }
 snapshot(){
 if(!this.active||this.run.over)return null
 const c=this.cart,r=this.run;r.pose={x:c.x,z:c.z,yaw:c.yaw}
 if(this.open||this.vehicles.every(a=>dist(a,c)>6))r.safePose=r.pose
 this.state.open=this.open;this.state.screen=this.page==='pause'?'play':this.page
 return this.state}
 save(){const s=this.snapshot();if(s)this.failed=!this.saves.saveRun(s)}
 go(page:string){this.page=page;this.save()}
 resume(){
 const s=this.saves.loadRun();if(!s)return
 this.state=s;this.active=true;const r=s.run;this.home=r.home;this.target=r.pitch;this.arrive(r.pitch)
 const p=s.open?r.pose:r.safePose||r.pose;if(p)this.cart.set(p.x,p.z,p.yaw)
 this.open=s.open;this.reset();this.page=s.screen==='play'?'pause':s.screen
 }
 start(opts:Start={seed:newSeed(),home:T.homeId,season:'winter',homeDistrict:'college'}){
 const run=newRun(opts);this.active=true;this.home=opts.home;this.morning(run)}
 morning(run:Run){
 const {day,plans}=makePlans(this.w.city,run)
 this.state={...fresh(),day,plans,run}
 this.arrive(run.home);this.target=run.home
 day.on=[];day.wet=[];day.sky='clear';plans[0].hours=[16,19];act.begin(run,plans[0])
 Object.assign(run.stock,{dough:24,eggs:34,noodles:22,pav:12,veg:60,chicken:10})
 this.toggle();this.customers();this.go('play')}
 customers(){const r=this.run,p=this.w.city.pitches[r.pitch],day=this.state.day,h=r.hour
 const rate=crowdAt(day,p.district,h)*pull(day,r,p.district,h,BOARD[r.board.roll])
 this.state.line=arrivals(r,day,p,h).filter(c=>c.u<rate/30&&c.at>=this.state.clock)}
 pop(str:string){this.notice=str;this.popTime=1.2}
 cook(d:K.Dish){if(!canMake(this.run,d))return this.pop('Out of stock or gas')
 if(!K.start(this.k,d))this.pop('No room on the tawa')}
 press(id?:string){
 const u=id||K.urgent(this.k,this.hands)
 if(!u){if(!this.k.items.length&&this.state.queue.length)this.cook(this.state.queue[0].dish);return}
 if(u==='pot'){K.stir(this.k);return}
 const a=K.act(this.k,typeof u==='string'?+u:u.id,this.hands)
 if(a)this.pop(a.mark==='perfect'?'Perfect':a.mark==='good'?'Good':a.mark==='early'?'Too soon':'Dry')}
 trade(dt:number){
 const s=this.state,r=this.run,d=r.plan.district,k=s.k
 while(s.line.length&&s.line[0].at<=s.clock){
 const c=s.line.shift()!
 if(s.queue.length>=6){act.walked(r,d);continue}
 const why=reasons(s.day,r,d,r.hour,portions(r,c.dish),r.plan)
 if(!buys(c,BOARD[r.board[c.dish]],why.total)){act.walked(r,d,'price');this.pop('Too dear');continue}
 let spot=0;while(s.queue.some(o=>o.spot===spot))spot++
 s.queue.push({...c,spot,wait:0,left:c.n})}
 for(const e of K.tick(k,dt,this.hands)){
 if(e.item){act.burnt(r,e.item.dish);this.pop('Burnt')}else this.pop(e.what==='cold'?'Gone cold':'The pot dried')}
 for(let i=0;i<s.queue.length;i++){
 const o=s.queue[i];o.wait+=dt
 while(o.left&&canMake(r,o.dish)){
 const p=K.hand(k,o.dish);if(!p)break
 const paid=act.serve(r,d,o.dish,p.quality,{chicken:o.chicken&&r.stock.chicken>=1})
 r.gas=Math.max(0,Math.min(100,r.gas-DISH[o.dish].gas*(K.FLAME[k.flame].gas-1)))
 o.left--;o.wait=Math.max(0,o.wait-8);this.pop('+'+paid+(p.quality==='perfect'?' with tip':''))}
 if(!o.left||o.wait>o.patienceS){if(o.left)act.walked(r,d);else s.eaters.push({who:o.who,left:6+4*o.odd});s.queue.splice(i--,1)}}
 for(let i=s.eaters.length-1;i>=0;i--)if((s.eaters[i].left-=dt)<=0)s.eaters.splice(i,1)
 }
 close(){this.state.receipt=act.close(this.run,this.state.day)
 if(this.run.over){this.saves.addRun(summary(this.run,Date.now()));this.saves.clearRun()}
 this.go('receipt')}
 action(key:string){
 const [cmd,arg]=key.split(':')
 if(key==='title'){this.save();this.active=false;this.page='title';return}
 if(key==='past'){this.page='past';return}
 if(key==='new'){if(this.saves.loadRun()){this.page='replace';return}this.start();return}
 if(key==='replace'){this.start(this.replay);this.replay=undefined;return}
 if(cmd==='replay'){const row=this.saves.runs()[+arg];this.replay={seed:row.seed,season:row.season,home:row.home,homeDistrict:this.w.city.pitches[row.home].district};this.page='replace';return}
 if(key==='resume'){this.resume();return}
 if(key==='continue'||key==='escape'&&this.page==='pause'){this.count=3;this.go('play');return}
 if(key==='next'){this.morning(this.run);return}
 if(key==='close'){this.close();return}
 if(!this.playing)return
 if(key==='escape'){this.go('pause');return}
 if(key==='e'&&this.toggle()){if(this.open){const p=this.pitch,r=this.run;r.pitch=r.plan.pitch=p.id;r.plan.district=p.district;this.customers()}else this.state.queue=[];this.save();return}
 if(!this.open)return
 if(cmd==='dish')this.cook(arg as K.Dish)
 if(cmd==='item')this.press(arg)
 if(['1','2','3'].includes(key))this.cook(dishes[+key-1])
 if(key===' ')this.press()
 if(key==='f')this.k.flame=this.k.flame==='mid'?'high':this.k.flame==='high'?'low':'mid'
 if(key==='c')this.pop(act.cha(this.run)?'Cha · +14 legs':'No more cha')
 }
 advance(dt:number,drive:number,turn:number,lean:boolean,brake:boolean){
 if(this.count){this.count=Math.max(0,this.count-dt);return}
 if(!this.playing)return
 this.step(dt,drive,turn,lean,brake);this.popTime-=dt
 const r=this.run,s=this.state
 s.clock+=dt
 if(this.open)this.trade(dt)
 if(s.clock>=DAY.hourS){s.clock-=DAY.hourS;act.hourPasses(r)
 if(r.hour>=r.plan.hours[1])return this.close()
 this.customers();this.save()}
 }
}
