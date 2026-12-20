import {DISTRICT} from '../tuning'
import {T} from '../tuning'
import {hash,nearest,type World,type Point} from '../world'
export const rad=Math.PI/180
export const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
export const angle=(d:number)=>Math.atan2(Math.sin(d),Math.cos(d))
export class Body {
 x=0;z=0; yaw=0; px=0;pz=0;pyaw=0;speed=0; model='';lane=0;direction=1; length=0; width=0; cruise=0;warn=Infinity; track=0
 before(){this.px=this.x;this.pz=this.z;this.pyaw=this.yaw}
 set(x:number,z:number,yaw:number){this.x=x;this.z=z;this.yaw=yaw;this.before()}
}
const walkers=['student_boy','office_man','student_girl','office_woman','aunty','uncle','shopper','taxi_driver']
const motors=['yellow_taxi','small_car','city_bus','yellow_taxi','auto_rickshaw','scooter','minibus','bicycle','hand_rickshaw','hand_cart']
export class Street {
 cart=new Body(); open=false; time=0;sinceOpen=0;kerb=0;home=T.homeId;target=T.homeId;lock=0;wet=false;flood=false;night=false;big=false;festival=false; tired=false;wheels=false
 vehicles:Body[]=[];people:Body[]=[];seed=0
 constructor(public w:World){this.cart.length=2.4;this.cart.width=1.2;this.arrive(T.startId)}
 arrive(id:number){const p=this.w.city.pitches[id];this.cart.set(p.x,p.z,p.face*rad+Math.PI/2);this.cart.speed=0;this.open=false;this.reset()}
 reset(){this.people.length=0;this.vehicles.length=0
 for(let i=0;i<T.walkers;i++)this.spawn(true,true)
 this.tram('5');this.tram('25')
 for(let i=0;i<T.vehicles;i++)this.spawn(false,true)}
 tram(line:string){const track=this.w.city.trams[line];let best=Infinity,at=0
 for(let i=0;i<track.length;i++){const d=Math.hypot(track[i][0]-this.cart.x,track[i][1]-this.cart.z);if(d<best){best=d;at=i}}
 const b=new Body();b.model='tram';b.length=18;b.width=2.25;b.cruise=T.tramMps;b.lane=+line;b.track=Math.max(1,at-9)
 this.onTrack(b,0);b.before();this.vehicles.push(b)}
 onTrack(b:Body,dt:number){const l=this.w.city.trams[b.lane],i=Math.floor(b.track),a=l[i-1],c=l[i],dx=c[0]-a[0],dz=c[1]-a[1],n=Math.hypot(dx,dz)||1
 b.x=a[0]+dx*(b.track-i)-dz*1.75/n;b.z=a[1]+dz*(b.track-i)+dx*1.75/n;b.yaw=Math.atan2(dx,dz)
 b.track+=dt*b.speed/n;if(b.track>=l.length)b.track=1}
 spawn(walk:boolean,initial:boolean,b=new Body()){
 const w=this.w,c=this.cart
 for(let k=0;k<350;k++){const i=++this.seed,r=initial?(walk?30:66):(walk?48:T.trafficRadiusM)
 const x=c.x+(hash(i,1)-.5)*2*r,z=c.z+(hash(i,2)-.5)*2*r,s=w.toKerb(x,z),d=Math.hypot(c.x-x,c.z-z)
 if(d<(initial?(walk?3:10):(walk?32:70))||d>r||!w.open(x,z))continue
 if(walk?(s> -T.pathMinM||s< -T.pathMaxM&&!(w.kindAt(x,z)===2||w.kindAt(x,z)===4)):(s<T.laneMinM||s>T.laneMaxM)) continue
 const list=walk?this.people:this.vehicles
 if(list.some(a=>a!==b&&Math.hypot(x-a.x,z-a.z)<(walk?1:6+a.length/2)))continue
 const type=Math.floor(hash(i,3)*(walk?8:10))
 b.model=walk?(hash(i,5)<.75?DISTRICT[this.district.id].who[type%4]:walkers[type]):motors[type]
 b.length=walk?.5:[4.48,3.78,9.53,4.48,2.67,1.63,6.73,1.7,2.63,3.83][type];b.width=walk?.5:b.length>6?2.5:b.length<2?.7:1.8
 b.direction=walk&&hash(i,6)<.5?-1:1;b.lane=s;b.speed=b.cruise=walk?.7+hash(i,7)*.8:type>=8?2:b.length<2?5:7+hash(i,5)*2
 b.set(x,z,w.laneHeading(x,z)+(b.direction<0?Math.PI:0))
 if(!list.includes(b))list.push(b);return
 }}
 get pitch(){return nearest(this.cart,this.w.city.pitches)}
 get district(){return nearest(this.cart,this.w.city.districts)}
 toggle(){const p=this.pitch,c=this.cart;if(!this.open&&dist(c,p)>T.pitchRangeM)return false
 this.open=!this.open;this.sinceOpen=0;c.set(p.x,p.z,p.face*rad+(this.open?0:Math.PI/2));c.speed=0;return true}
 fits(x:number,z:number,yaw:number){
 const dx=Math.sin(yaw)*T.halfAxisM,dz=Math.cos(yaw)*T.halfAxisM
 for(let j=-1;j<=1;j+=2){for(let i=0;i<8;i++){if(!this.w.open(x+j*dx+Math.sin(i*Math.PI/4)*T.radiusM,z+j*dz+Math.cos(i*Math.PI/4)*T.radiusM))return false}}
 return true}
 push(dt:number,drive:number,turn:number,lean:boolean,brake:boolean){
 const c=this.cart,old=this.w.toKerb(c.x,c.z),a=(lean?T.leanDegSec:T.turnDegSec)*rad*turn*dt
 const yaw=c.yaw-a,ax=(Math.sin(c.yaw)-Math.sin(yaw))*.6,az=(Math.cos(c.yaw)-Math.cos(yaw))*.6
 if(this.fits(c.x+ax,c.z+az,yaw)){c.yaw=yaw;c.x+=ax;c.z+=az}else if(this.fits(c.x,c.z,yaw))c.yaw=yaw
 let goal=drive<0?-T.reverseMps:drive*(lean?T.leanMps:T.pushMps)*(this.wheels?T.wheelsFactor:1)*(this.tired?T.tiredFactor:1)
 if(this.kerb>0)goal*=T.kerbFactor;if(this.flood&&old>=-1.5)goal*=T.floodFactor
 let close=0;for(const p of this.people)if(dist(p,c)<3)close++;if(close>4)goal=Math.min(goal,T.crowdMps)
 if(brake)c.speed=Math.sign(c.speed)*Math.max(0,Math.abs(c.speed)-T.leanMps*dt/T.brakeSeconds)
 else c.speed+=(goal-c.speed)*(1-Math.pow(.1,dt/T.accelerateSeconds))
 const dx=Math.sin(c.yaw)*c.speed*dt,dz=Math.cos(c.yaw)*c.speed*dt
 if(this.fits(c.x+dx,c.z+dz,c.yaw)){c.x+=dx;c.z+=dz}
 else{if(this.fits(c.x+dx,c.z,c.yaw))c.x+=dx;else if(this.fits(c.x,c.z+dz,c.yaw))c.z+=dz;c.speed*=.86}
 this.kerb=old*this.w.toKerb(c.x,c.z)<0?T.kerbSeconds:Math.max(0,this.kerb-dt)
 }
 follow(b:Body,dt:number,walk:boolean){
 const w=this.w,s=w.toKerb(b.x,b.z),gx=w.toKerb(b.x+1.5,b.z)-w.toKerb(b.x-1.5,b.z),gz=w.toKerb(b.x,b.z+1.5)-w.toKerb(b.x,b.z-1.5)
 if(Math.hypot(gx,gz)>.6&&s>-9){const dir=Math.atan2(gz,-gx)+(b.direction<0?Math.PI:0)-Math.atan((b.lane-s)*.6)*b.direction
 b.yaw+=Math.max(-1,Math.min(1,angle(dir-b.yaw)))*dt*(walk?5:2)}
 let x=b.x+Math.sin(b.yaw)*b.speed*dt,z=b.z+Math.cos(b.yaw)*b.speed*dt
 if(walk){const d=dist(b,this.cart);if(d<2){x+=(b.x-this.cart.x)*dt*2;z+=(b.z-this.cart.z)*dt*2}
 if(w.toKerb(x,z)>-2.95||!w.open(x,z)){b.yaw+=Math.PI;b.direction*=-1;return}}
 else if(w.toKerb(x,z)<1.3){b.yaw+=dt*2;return}
 b.x=x;b.z=z}
 step(dt:number,drive=0,turn=0,lean=false,brake=false){
 this.time+=dt;this.sinceOpen+=dt;this.lock=Math.max(0,this.lock-dt)
 const c=this.cart;c.before()
 if(!this.open&&!this.lock)this.push(dt,drive,turn,lean,brake)
 for(const p of this.people){p.before();this.follow(p,dt,true);if(dist(p,c)>52)this.spawn(true,false,p)}
 for(const b of this.vehicles){b.before();const tram=b.model==='tram'
 if(!tram&&dist(b,c)>T.trafficRadiusM){this.spawn(false,false,b);continue}
 const dx=Math.sin(b.yaw),dz=Math.cos(b.yaw),x=c.x-b.x,z=c.z-b.z
 const front=x*dx+z*dz-b.length/2-1.2,side=Math.abs(x*dz-z*dx)
 b.warn=side<b.width/2+1.7&&front>0?front/b.cruise:Infinity
 let stop=side<b.width/2+1.45&&front<Math.max(1.2,b.speed*.65)&&front> -b.length-2.4
 if(!stop)for(const a of this.vehicles){if(a===b)continue
 const u=a.x-b.x,v=a.z-b.z,f=u*dx+v*dz
 if(f>0&&f<(a.length+b.length)/2+1.8&&Math.abs(u*dz-v*dx)<(a.width+b.width)/2){stop=true;break}}
 if(!stop)for(const p of this.people){const u=p.x-b.x,v=p.z-b.z;if(Math.abs(u*dz-v*dx)<b.width/2+.55&&Math.abs(u*dx+v*dz)<b.length/2+1.6){stop=true;break}}
 b.speed=stop||tram&&this.flood?0:Math.min(b.cruise,b.speed+dt*4)
 if(tram)this.onTrack(b,dt);else this.follow(b,dt,false)
 }}
}
