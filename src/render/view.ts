import {levels} from './detail'
import {edge} from '../sim/events'
import {hash} from '../world'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {U,G,C,MOOD,propMat,setLamps} from './look'
import {terrain,dress,type Item} from './terrain'
import {Game} from '../sim/game'
import {Body,rad,angle,dist} from '../sim/street'
import {T} from '../tuning'
const point=new THREE.Vector3(),dummy=new THREE.Object3D()
export class View {
 renderer=new THREE.WebGLRenderer({antialias:true})
 scene=new THREE.Scene();cam=new THREE.OrthographicCamera(-1,1,1,-1,1,500)
 sun=new THREE.DirectionalLight();sky=new THREE.HemisphereLight()
 loader=new GLTFLoader();files:Record<string,string>={};loading=new Map<string,Promise<THREE.Group>>()
 tiers=new Map<string,THREE.InstancedMesh[]>()
 batches=new Map<string,THREE.InstancedMesh>();items:Item[]=[];near:Item[]=[];lamps:number[][]=[]
 woman!:THREE.Group;cart!:THREE.Group;vendor!:THREE.Group;rails!:THREE.Mesh
 x=0;z=0;cx=Infinity;cz=Infinity;ox=0;oz=0;size=T.pushViewM;aspect=1
 rain=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:'#dfe9ea',transparent:true,opacity:.42}))
 line=new THREE.Mesh(new THREE.PlaneGeometry(5,.12).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xf3eedf,transparent:true,opacity:.75}))
 tint=new THREE.Color()
 steam=new THREE.InstancedMesh(new THREE.PlaneGeometry(.18,.18),new THREE.MeshBasicMaterial({color:0xf3eedf,transparent:true,opacity:.42,depthWrite:false,side:THREE.DoubleSide}),12)
 constructor(public street:Game){
 const drops:number[]=[];for(let i=0;i<1800;i++){const x=(hash(i,1)-.5)*90,z=(hash(i,2)-.5)*90,y=hash(i,3)*28;drops.push(x,y,z,x+.12,y+1.1,z-.1)}
 this.rain.geometry.setAttribute('position',new THREE.Float32BufferAttribute(drops,3))
 this.scene.add(this.rain,this.line,this.steam);this.steam.frustumCulled=false
 const r=this.renderer,L=this.sun
 r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap
 document.body.prepend(r.domElement);this.resize();window.addEventListener('resize',()=>this.resize())
 L.castShadow=true;Object.assign(L.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:320})
 L.shadow.mapSize.set(1024,1024);L.shadow.bias=-.0006;L.shadow.normalBias=.06
 this.scene.add(L,L.target,this.sky);this.scene.background=C(MOOD.day.fog)
 this.rails=terrain(this.scene,street.w);this.items=dress(street.w)
 this.x=street.cart.x;this.z=street.cart.z
 }
 resize(){this.aspect=innerWidth/innerHeight;this.renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<=960?1:1.35));this.renderer.setSize(innerWidth,innerHeight)}
 load(model:string){
 let pending=this.loading.get(model);if(pending)return pending
 pending=this.loader.loadAsync('./models/'+this.files[model]).then(({scene})=>{
 scene.updateMatrixWorld(true)
 const geos:THREE.BufferGeometry[]=[]
 scene.traverse(o=>{if(o instanceof THREE.Mesh){o.material=propMat;o.castShadow=o.receiveShadow=true
 if(model==='howrah_bridge'&&o.name==='near'){const im=new THREE.InstancedMesh(o.geometry.clone().applyMatrix4(o.matrixWorld),propMat,1);im.frustumCulled=false;im.count=0;this.batches.set('near',im);this.scene.add(im)}
 else if(model!=='cart')geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld))}})
 if(geos.length){const g=geos.length===1?geos[0]:mergeGeometries(geos)
 const name=this.files[model]
 const detail=/^(people|buildings|vehicles|street)\//.test(name)?levels(g,name.startsWith('people'),name.startsWith('buildings')):[g]
 const meshes=detail.map((geo,i)=>{
 const im=new THREE.InstancedMesh(geo,propMat,160);im.frustumCulled=false;im.count=0;im.castShadow=i===0;im.receiveShadow=i!==2;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
 this.batches.set(i?model+'-'+i:model,im);this.scene.add(im);return im})
 this.tiers.set(model,meshes)}
 return scene})
 this.loading.set(model,pending);return pending}
 hardware(){
 const part=(name:string,geo:THREE.BufferGeometry,color:string)=>{
 const colors=new Float32Array(geo.getAttribute('position').count*3),t=C(color)
 for(let i=0;i<colors.length;i+=3)t.toArray(colors,i)
 geo.setAttribute('color',new THREE.BufferAttribute(colors,3))
 const im=new THREE.InstancedMesh(geo,propMat,8);im.frustumCulled=false;im.castShadow=im.receiveShadow=true;im.count=0;this.scene.add(im);this.batches.set(name,im)}
 part('icebox',new THREE.BoxGeometry(.86,.7,.65),'#5FA9CC')
 part('lid',new THREE.BoxGeometry(.9,.09,.7),'#F3EEDF')
 part('speaker',new THREE.BoxGeometry(.24,.36,.18),'#343F45')
 part('light',new THREE.BoxGeometry(.7,.12,.18),'#F3EEDF')
 part('tyre',new THREE.CylinderGeometry(.38,.38,.2,12).rotateZ(Math.PI/2),'#343F45')
 part('hub',new THREE.CylinderGeometry(.24,.24,.22,12).rotateZ(Math.PI/2),'#AFB8B6')
 part('ball',new THREE.IcosahedronGeometry(.17),'#F3EEDF')
 part('clip',new THREE.BoxGeometry(.25,.35,.04),'#D3C9AB')
 }
 fittings(){
 const st=this.street,o=st.run.own,cart=this.cart
 if(o.includes('wheels'))for(const a of [-.78,.78]){this.local('tyre',a,0,0,.38);this.local('hub',a,0,0,.38)}
 if(!st.open)return
 if(o.includes('icebox')){this.local('icebox',-1.6,.2,0,.36);this.local('lid',-1.6,.2,0,.73)}
 if(o.includes('lamp'))this.socket('light','lamp')
 if(o.includes('qr'))this.local('speaker',.82,.32,0,1.72)
 if(o.includes('stools'))for(let i=0;i<4;i++)this.local('stool',st.state.fx.stacked?-2:2.8+i*.85,1,0,st.state.fx.stacked?i*.38:0)
 cart.getObjectByName('tawa')!.scale.set(o.includes('tawa')?1.3:1,1,o.includes('tawa')?1.25:1)
 cart.getObjectByName('wok')!.visible=o.includes('burner')
 if(o.includes('tarp')&&!st.wet)this.local('lid',0,-.8,0,2.3,1.6)
 }
 async init(){this.hardware();
 const kit:{name:string;file:string}[]=await (await fetch('./models/manifest.json')).json()
 for(const m of kit)this.files[m.name]=m.file
 this.recenter()
 const names=new Set(['cart','vendor','vendor_woman','price_board','water_jar','gas_cylinder','student_boy','shopper','tram'])
 for(const p of [...this.street.people,...this.street.vehicles])names.add(p.model)
 for(const p of this.near)if(dist(p,this.street.cart)<38)names.add(p.model)
 await Promise.all([...names].map(n=>this.load(n)))
 this.cart=await this.load('cart');this.vendor=await this.load('vendor');this.woman=await this.load('vendor_woman');this.scene.add(this.cart,this.vendor,this.woman)
 const chalk=new THREE.Group()
 for(let j=0;j<4;j++){const bar=new THREE.Mesh(new THREE.PlaneGeometry(j%2?2.7:3.8,.14).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xf3eedf}));bar.rotation.y=j*Math.PI/2;bar.position.set(Math.sin(bar.rotation.y)*1.85,.035,Math.cos(bar.rotation.y)*1.3);chalk.add(bar)}
 for(const p of this.street.w.city.pitches){const o=chalk.clone();o.position.set(p.x,0,p.z);o.rotation.y=p.face*rad;this.chalk.push(o);this.scene.add(o)}
 }
 chalk:THREE.Group[]=[]
 recenter(){
 const {cart:c,w,open}=this.street;this.cx=c.x;this.cz=c.z
 this.near=this.items.filter(q=>dist(q,c)<80);this.lamps=this.near.filter(q=>q.model==='trident_lamp').sort((a,b)=>dist(a,c)-dist(b,c)).map(q=>[q.x,q.z,8.5,.9])
 let best=-Infinity
 const W=this.size*this.aspect,H=this.size*Math.sqrt(3)
 for(let x=-10;x<=10;x+=2)for(let z=-10;z<=10;z+=2){
 if(Math.hypot(x,z)>(open?4:T.leanM)||Math.abs(x-z)>W*.46)continue
 let score=0;for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){const u=i*W*.064,v=j*H*.064
 if(w.open(c.x+x+v+u,c.z+z+v-u))score++}
 score-=.04*(x*x+z*z)
 if(score>best){best=score;this.ox=x;this.oz=z}}
 }
 add(model:string,x:number,z:number,yaw=0,s=1,sy=s,y=0){
 const lod=this.tiers.get(model),d=(x-this.x)**2+(z-this.z)**2,phone=innerWidth<=960;const im=lod&&lod.length===3?lod[d>(phone?32:43)**2?2:d>(phone?14:23)**2?1:0]:this.batches.get(model);if(!im){void this.load(model);return}
 if(im.count>=im.instanceMatrix.count)return
 dummy.position.set(x,y,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(s,sy,s);dummy.updateMatrix()
 im.setMatrixAt(im.count++,dummy.matrix)}
 local(model:string,a:number,b:number,yaw=0,y=0,s=1){const {position:p,rotation:r}=this.cart
 this.add(model,p.x+Math.cos(r.y)*a+Math.sin(r.y)*b,p.z-Math.sin(r.y)*a+Math.cos(r.y)*b,r.y+yaw,s,s,y)}
 socket(model:string,name:string,yaw=0,dz=0){const p=this.cart.getObjectByName(name)!.position;this.local(model,p.x,p.z+dz,yaw,p.y)}
 project(x:number,z:number,y:number){point.set(x,y,z).project(this.cam);point.x=(point.x+1)*innerWidth/2;point.y=(1-point.y)*innerHeight/2;return point}
 visible(x:number,z:number,pad=3){const dx=x-this.x,dz=z-this.z;return Math.abs(dx-dz)<this.size*this.aspect*.708+pad*1.42&&Math.abs(dx+dz)<this.size*1.225+pad*1.42}
 body(p:Body,t:number){if(this.visible(p.x,p.z,Math.max(2,p.length)))this.add(p.model,p.px+(p.x-p.px)*t,p.pz+(p.z-p.pz)*t,p.pyaw+angle(p.yaw-p.pyaw)*t)}
 event(){
 const st=this.street
 const f=st.state.fx
 if(st.rival){this.local('rival_cart',6,0);this.local('rival',6,-1)}
 if(st.roundEnabled&&(f.warning||f.inspection)){
 this.line.visible=true;this.line.rotation.y=this.cart.rotation.y;this.line.position.set(0,.055,edge(st)-1.2).applyAxisAngle(THREE.Object3D.DEFAULT_UP,this.cart.rotation.y).add(this.cart.position)
 this.local('clerk',-2-f.warning*.62,2,Math.PI/2);this.local('clip',-1.6-f.warning*.62,2.2,Math.PI/2,1.1)}
 if(st.helper)this.socket('helper','helper',.5)
 if(!st.big)return
 const job=st.run.plan.type
 if(job==='match_night'){const x=Math.sin(st.time)*4;this.local('ball',x,7,0,.2+.35*Math.abs(Math.sin(st.time*4)));this.local('football_fan',x-1,7,Math.PI/2);this.local('football_fan',x+1,7,-Math.PI/2)}
 if(st.festival){this.local('pandal',-12,8,.8);this.local('dhaki',-7,4);this.local('dhaki',-6,4)}
 if(st.festival||job==='wedding'){this.local('string_lights',-6,2);this.local('string_lights',5,4);if(!st.festival)this.local('flower_stall',-8,1)}
 if(job==='book_fair')for(let i=-2;i<=2;i++)if(i)this.local('book_stall',i*4,1)
 if(job==='film_crew'){this.local('trident_lamp',-5,2);this.local('trident_lamp',6,1);this.local('bamboo_barrier',5,4)}
 if(job==='market_dawn')for(let i=0;i<5;i++)this.local('sacks',4+i,1)
 if(job==='office_lunch')this.local('tiffin',2,0)
 if(job==='late_taxis')this.local('yellow_taxi',7,-5,Math.PI/2)
 let n=0;const c=st.cart
 for(let i=0;i<700&&n<100;i++){
 const x=c.x+(hash(i,1,11)-.5)*42,z=c.z+(hash(i,2,11)-.5)*38
 if(!this.visible(x,z,0)||Math.hypot(x-c.x,z-c.z)<4||st.w.toKerb(x,z)>-2.8||!st.w.open(x,z))continue
 this.add(job==='match_night'&&i%2?'football_fan':st.people[i%st.people.length]?.model||'shopper',x,z,Math.atan2(c.x-x,c.z-z)+Math.sin(st.time+i)*.14);n++
 }}
 draw(t:number,dt:number){
 const st=this.street,c=st.cart,r=this.renderer,cam=this.cam
 const k=st.opts.reduced?1:1-Math.exp(-dt/T.easeSeconds)
 this.size+=((st.open?st.big?T.bigViewM:T.stallViewM:T.pushViewM)-this.size)*k
 if(Math.hypot(c.x-this.cx,c.z-this.cz)>3||st.sinceOpen<dt*1.1)this.recenter()
 if(Math.hypot(c.x-this.x,c.z-this.z)>20){this.x=c.x;this.z=c.z}
 this.x+=(c.x+this.ox-this.x)*k;this.z+=(c.z+this.oz-this.z)*k
 cam.top=this.size/2;cam.bottom=-cam.top;cam.right=cam.top*this.aspect;cam.left=-cam.right;cam.updateProjectionMatrix()
 cam.position.set(this.x+86,86,this.z+86);cam.lookAt(this.x,0,this.z);cam.updateMatrixWorld()
 for(const im of this.batches.values())im.count=0
 for(const a of this.near)if(this.visible(a.x,a.z,a.model==='howrah_bridge'?50:10)){
 this.add(a.model,a.x,a.z,a.yaw,a.s,a.sy)
 if(a.model==='howrah_bridge'&&dist(a,c)>26&&this.batches.has('near'))this.add('near',a.x,a.z,a.yaw)
 if(a.model==='trident_lamp'){
 const n=hash(a.x,a.z)
 if(n<.26)this.add('cat',a.x+.4,a.z,st.time*.08)
 if(n>.65)this.add('crow',a.x+Math.sin(st.time+n),a.z+1,st.time,.95,.95,Math.max(0,Math.sin(st.time*3)*.15))
 }}
 if(c.x<0)for(let z=Math.floor((c.z-50)/27)*27;z<c.z+50;z+=27){
 for(let x=Math.round(c.x)-52;x<c.x+52;x+=4){const Z=z+6*Math.sin(st.time*.15+x);if(st.w.kindAt(x,Z)===3&&st.w.kindAt(x+7,Z)===3){this.add('river_boat',x+3,Z,.2,1,1,-1.05);break}}}
 if(!st.festival)for(const b of st.vehicles){this.body(b,t);if(b.model.startsWith('hand_'))this.add('puller',b.x+Math.sin(b.yaw)*1.5,b.z+Math.cos(b.yaw)*1.5,b.yaw)}
 for(const p of st.people){this.body(p,t);if(st.wet&&this.visible(p.x,p.z)&&hash(p.lane,2)<.65)this.add('umbrella_black',p.x,p.z,p.yaw,1,1,2.05)}
 for(let i=0;i<this.chalk.length;i++)this.chalk[i].visible=!st.open&&dist(st.w.city.pitches[i],c)<T.chalkRangeM
 this.line.visible=false;this.steam.count=0;const cart=this.cart,ry=c.pyaw+angle(c.yaw-c.pyaw)*t
 cart.position.set(c.px+(c.x-c.px)*t,.06*Math.sin(st.kerb*Math.PI/T.kerbSeconds),c.pz+(c.z-c.pz)*t);cart.rotation.y=ry
 for(const o of cart.children[0].children)if(o instanceof THREE.Mesh)o.visible=o.name==='base'||(st.open?o.name!=='packed'&&o.name!=='tarp'&&(o.name!=='lights'||st.night):o.name==='packed')
 if(st.open&&st.active&&st.wet&&st.run.own.includes('tarp')){cart.getObjectByName('tarp')!.visible=true;cart.getObjectByName('canopy')!.visible=false}
 if(st.gusting)for(const [name,im] of this.batches)if(name==='rain_tree'||name==='banyan'){for(let i=0;i<im.count;i++){im.getMatrixAt(i,dummy.matrix);dummy.matrix.elements[4]+=.18*Math.sin(st.time*5);im.setMatrixAt(i,dummy.matrix)}}
 this.woman.visible=this.vendor.visible=false;const v=st.active&&st.run.who==='vendor_woman'?this.woman:this.vendor;cart.visible=v.visible=!st.active||!st.state.ride;if(!cart.visible)this.add('cycle_van',c.x,c.z,ry);v.position.copy(cart.getObjectByName(st.open?'vendor':'handles')!.position);if(!st.open)v.position.z-=.25;v.position.applyAxisAngle(THREE.Object3D.DEFAULT_UP,ry).add(cart.position);v.rotation.y=ry
 const swing=st.opts.reduced?0:Math.sin(st.time*8)
 v.getObjectByName('arm_r')!.rotation.x=st.open?-.75-.2*swing:-1.15;v.getObjectByName('arm_l')!.rotation.x=st.open?-.45:-1.15
 v.getObjectByName('leg_l')!.rotation.x=st.open?0:swing*.13*c.speed;v.getObjectByName('leg_r')!.rotation.x=-v.getObjectByName('leg_l')!.rotation.x
 if(st.active)this.fittings();if(st.open){if(st.night||st.active&&st.state.queue.some(o=>o.regular==='sen'))this.local('street_dog',-.1,-.1);this.socket('gas_cylinder','gas');this.local('price_board',1.75,.75,-.15);this.local('water_jar',1.4,.1)
 if(st.active){this.event()
 for(const o of st.state.queue)this.socket(o.who,'queue_'+o.spot,Math.PI,Math.max(0,1.5-o.wait)*2)
 for(let i=0;i<st.state.eaters.length;i++)this.local(st.state.eaters[i].who,-2.7-(i>>1),1+i%2,Math.PI*.7)
 let slot=0;for(const it of st.k.items){this.socket(it.dish==='roll'?it.step?'egg_paratha':'paratha':it.dish==='chow'?'wok_noodles':'bhaji_pan','slot_'+(slot++%6))}
 if(st.k.pot)this.socket('bhaji_pan','slot_'+(slot%6))
 if(slot||st.k.pot){for(let i=0;i<12;i++){const f=(st.time*.55+i/12)%1;dummy.position.copy(cart.getObjectByName('smoke')!.position).applyAxisAngle(THREE.Object3D.DEFAULT_UP,ry).add(cart.position);dummy.position.y+=f*2;dummy.position.x+=Math.sin(i*47+st.time)*f*.5;dummy.quaternion.copy(cam.quaternion);dummy.scale.setScalar(Math.sin(f*Math.PI));dummy.updateMatrix();this.steam.setMatrixAt(this.steam.count++,dummy.matrix)}
 this.steam.instanceMatrix.needsUpdate=true}}
 else for(let i=0;i<4;i++)this.socket(i%2?'student_boy':'shopper','queue_'+i,Math.PI)}
 for(const im of this.batches.values()){im.visible=im.count>0;if(im.visible)im.instanceMatrix.needsUpdate=true}
 const M=MOOD[st.light],L=this.sun,x=Math.round(this.x*14)/14,z=Math.round(this.z*14)/14
 const mix=Math.min(1,dt/6)
 const blend=(target:THREE.Color,h:string)=>target.lerp(this.tint.set(h),mix)
 blend(this.sky.color,M.sky);blend(this.sky.groundColor,M.ground);blend(L.color,M.sun)
 this.sky.intensity+=(M.hemiI-this.sky.intensity)*mix;L.intensity+=(M.sunI-L.intensity)*mix
 L.position.set(x+M.dir[0]*120,M.dir[1]*120,z+M.dir[2]*120);L.target.position.set(x,0,z)
 U.uTime.value=st.time;U.uFocus.value.set(x,0,z)
 if(st.fog)U.uFog.value.set(44,84);else U.uFog.value.set(this.size*1.5,this.size*2.6)
 U.uFogC.value.set(M.fog);U.uNight.value=st.dark?0:M.night;U.uTint.value.fromArray(M.tint)
 if(st.dark)U.uTint.value.set(.42,.55,.68)
 G.uWet.value=+st.wet;G.uFlood.value=+st.flood;this.rails.visible=!st.flood
 this.rain.visible=st.wet&&!st.opts.reduced;this.rain.position.set(x,-(st.time*14%14),z)
 setLamps(st.night&&!st.dark?this.lamps:[])
 if(st.open&&st.active&&(st.dark||st.night))U.uLamps.value[0].set(c.x,c.z,st.run.own.includes('lamp')?11:st.dark?3:7,1)
 r.render(this.scene,cam)
 }
}
