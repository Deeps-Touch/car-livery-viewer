import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {GroundedSkybox} from 'three/addons/objects/GroundedSkybox.js'
import {asset,assets,views,liveries,type Livery,type Mode} from './config/assets'
import {scenes,type ScenePreset} from './config/scenes'

type Notify=(msg:string)=>void
const V=T.Vector3, clamp=T.MathUtils.clamp
function canvasMap(w:number,h:number,fn:(c:CanvasRenderingContext2D)=>void){
 const e=document.createElement('canvas');e.width=w;e.height=h;fn(e.getContext('2d')!)
 const t=new T.CanvasTexture(e);t.colorSpace=T.SRGBColorSpace;return t
}
function contact(){
 const map=canvasMap(1024,512,c=>{
  for(const [x,y,w,h,b,a] of [[512,256,794,291,56,.55],[512,256,731,232,19,.48],[512,256,634,245,32,.42]]){
   c.filter='blur('+b+'px)';c.fillStyle='rgba(11,14,19,'+a+')';c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,77);c.fill()
  }
  for(const x of [251,746])for(const y of [118,394]){
   c.filter='blur(7px)';c.fillStyle='rgba(5,7,11,0.93)';c.beginPath();c.ellipse(x,y,57,24,0,0,Math.PI*2);c.fill()
  }
 })
 const shadow=new T.Mesh(new T.PlaneGeometry(6.4,3.2),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.009;return shadow
}
function track(){
 const map=canvasMap(1024,1024,c=>{
  c.fillStyle='#363a43';c.fillRect(0,0,1024,1024)
  for(let i=0;i<105000;i++){c.fillStyle=i%2?'#ffffff10':'#00000018';c.fillRect(Math.random()*1024,Math.random()*1024,1.4,1.4)}
  for(const x of [332,690]){c.fillStyle='#dedad1';c.fillRect(x,0,4,1024)}
  for(const x of [422,601])for(let i=0;i<4;i++)c.fillRect(x,256*i,4,104)
  for(const x of [296,705])for(let i=0;i<16;i++){c.fillStyle=i%2?'#b63639':'#eeeeee';c.fillRect(x,64*i,18,64)}
 });map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(1,6);map.anisotropy=8
 const road=new T.Mesh(new T.PlaneGeometry(36,216),new T.MeshStandardMaterial({map,roughness:.73,metalness:.11}))
 road.rotation.order='YXZ';road.rotation.x=-Math.PI/2;road.rotation.y=Math.PI/2;road.position.y=.004;road.visible=false;return road
}
export function createViewer(el:HTMLDivElement,notify:Notify,onError:Notify,speed:(n:number)=>void){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.xr.enabled=true
 const canvas=renderer.domElement;canvas.setAttribute('aria-label','华境 S 三维交互视窗');canvas.tabIndex=0;el.append(canvas)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.018,260),rig=new T.Group(),vehicle=new T.Group()
 scene.add(rig,vehicle);rig.add(camera)
 const controls=new OrbitControls(camera,canvas)
 controls.enableDamping=true;controls.dampingFactor=.099;controls.minDistance=1.6;controls.maxDistance=22;controls.maxPolarAngle=Math.PI*.493;controls.zoomSpeed=.79
 const fill=new T.HemisphereLight(0xfffaf7,0xadb8cb,.81),key=new T.DirectionalLight(),rim=new T.DirectionalLight()
 key.position.set(-3,5,2.8);rim.position.set(1.5,3,-4);scene.add(fill,key,rim)
 const bg=canvasMap(8,1024,c=>{const g=c.createLinearGradient(0,0,0,1024)
 for(const [p,col] of [[0,'#f7f8fa'],[.41,'#e6e9ec'],[.58,'#d5dade'],[.76,'#edf0f2'],[1,'#f7f8f9']] as const)g.addColorStop(p,col)
 c.fillStyle=g;c.fillRect(0,0,8,1024)})
 scene.background=bg
 const shadow=contact(),road=track();scene.add(shadow,road)
 let sky:GroundedSkybox|undefined,env:T.DataTexture|undefined,dead=false,envID=0,paintID=0
 let mode:Mode='orbit',view='front',auto=false,model:T.Group|undefined,down=false,turn=0,velocity=0,spin=0,travel=0,compression=0,springSpeed=0,custom=1,spinLight=0
 let preset=scenes[0],current=liveries[0],tint=current.baseColor
 let yaw=0,pitch=0,driveZ=0,manual=0,last=0,frame=0,dirty=12
 let targetEye:T.Vector3|undefined,targetAt=new V(),lastSpeed=-1
 const pressed=new Set<string>(),maps=new Map<string,Promise<T.Texture>>(),paints=new Set<T.MeshPhysicalMaterial>(),byName:Record<string,T.Object3D>={}
 const awake=()=>{dirty=15};controls.addEventListener('change',awake);controls.addEventListener('start',()=>{targetEye=undefined})
 const resize=()=>{
  const {clientWidth:w,clientHeight:h}=el;if(!w||!h)return
  renderer.setPixelRatio(Math.min(devicePixelRatio,w<720?1.55:1.9));renderer.setSize(w,h,false);camera.aspect=w/h
  camera.fov=mode==='walk'?66:view==='driver'?73:T.MathUtils.radToDeg(2*Math.atan(Math.max(.182,.329/camera.aspect)))
  camera.updateProjectionMatrix();awake()
 }
 const ro=new ResizeObserver(resize);ro.observe(el)
 const adjust=()=>{renderer.toneMappingExposure=preset.exposure*custom;scene.environmentRotation.y=preset.yaw+spinLight;if(sky)sky.rotation.y=preset.yaw+spinLight;awake()}
 async function environment(p:ScenePreset){
  const req=++envID;if(model)notify('正在载入'+p.name+'光照')
  try{
   const hd=await new HDRLoader().loadAsync(asset('hdr/'+p.hdr+'.hdr'))
   if(req!==envID||dead){hd.dispose();return}
   hd.mapping=T.EquirectangularReflectionMapping
   if(sky){scene.remove(sky);sky.geometry.dispose();(sky.material as T.Material).dispose();sky=undefined}
   if(env)env.dispose();env=hd;scene.environment=hd;scene.environmentIntensity=p.env
   preset=p;scene.background=bg
   if(p.id!=='studio'){
    const height=p.id==='neon'?4.1:8.6
    sky=new GroundedSkybox(hd,height,85,96);sky.position.y=height-.013;sky.renderOrder=-2
    const m=sky.material as T.MeshBasicMaterial;m.color.setScalar(p.sky)
    if(p.id==='dusk')m.color.multiply(new T.Color(1,.72,.56))
    if(p.id==='midnight')m.color.multiply(new T.Color(.32,.55,1))
    scene.add(sky)
   }
   key.color.set(p.key);key.intensity=p.power;rim.color.set(p.rim);rim.intensity=p.power*1.24;fill.intensity=p.id==='midnight'?.31:p.id==='neon'?.48:.62
   adjust();notify('')
  }catch{if(req===envID)onError('环境贴图未能加载，已保留可用布光。')}
 }
 function texture(file:string){
  if(!maps.has(file))maps.set(file,new T.TextureLoader().loadAsync(file.startsWith("blob:")?file:asset(file)).then(t=>{t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(dead)t.dispose();return t}).catch(e=>{maps.delete(file);throw e}))
  return maps.get(file)!
 }
 async function livery(l:Livery,color=l.baseColor){
  current=l;tint=color;const req=++paintID
  try{
   const map=l.map?await texture(l.map):null
   if(req!==paintID||dead)return
   for(const m of paints){m.color.set(color);m.map=map;m.metalness=l.metalness??.19;m.roughness=l.roughness??.245;m.needsUpdate=true}
   awake()
  }catch{onError('贴图加载失败，请检查资源地址或重试。')}
 }
 function go(id:string,instant=false){
  view=id;const p=views.find(v=>v.id===id)||views[0];auto=false;controls.autoRotate=false;controls.enabled=id!=='driver'&&mode!=='walk'
  if(id==='driver'||mode==='walk'){
   targetEye=undefined;camera.position.fromArray(id==='driver'?p.eye:[-3.95,1.59,3.12]);yaw=id==='driver'?-.084:-2.473;pitch=id==='driver'?-.242:-.16
  }else{
   targetEye=new V().fromArray(p.eye);targetAt.fromArray(p.at)
   if(instant||camera.position.length()<2||camera.position.distanceTo(controls.target)<1.7){camera.position.copy(targetEye);controls.target.copy(targetAt);targetEye=undefined;controls.update()}
  }
  resize()
 }
 function setMode(m:Mode){
  pressed.clear();mode=m;road.visible=m==='ride';vehicle.position.set(0,0,0);vehicle.rotation.y=0;driveZ=0;shadow.position.z=0;shadow.rotation.z=0
  velocity=0;compression=0;springSpeed=0;manual=0;go(m==='ride'?'driver':'front',true);awake()
 }
 function keydown(e:KeyboardEvent){
  if(!el.offsetHeight||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLTextAreaElement||e.metaKey||e.altKey||e.ctrlKey)return
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space'].includes(e.code)&&mode!=='orbit'){e.preventDefault();pressed.add(e.code)}
 }
 function keyup(e:KeyboardEvent){pressed.delete(e.code)}
 const clear=()=>{pressed.clear();down=false}
 function begin(e:PointerEvent){if(!controls.enabled){down=true;canvas.setPointerCapture(e.pointerId)}}
 function drag(e:PointerEvent){if(down&&!controls.enabled){yaw-=e.movementX*.0042;pitch=clamp(pitch-e.movementY*.0042,-1.28,1.22);awake()}}
 function end(){down=false}
 window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',clear)
 canvas.addEventListener('pointerdown',begin);canvas.addEventListener('pointermove',drag);canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end)
 const val=(a:string,b:string)=>Number(pressed.has(a)||pressed.has(b))
 function update(time:number){
  const dt=Math.min(.05,(time-last)/1000)||.016;last=time
  if(dead||(!renderer.xr.isPresenting&&(!el.offsetHeight||document.hidden)))return
  const steer=val('KeyA','ArrowLeft')-val('KeyD','ArrowRight'),forward=val('KeyW','ArrowUp')-val('KeyS','ArrowDown')
  if(targetEye){
   const t=1-Math.exp(-dt*7.7)
   const from=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target)),to=new T.Spherical().setFromVector3(targetEye.clone().sub(targetAt))
   from.theta+=Math.atan2(Math.sin(to.theta-from.theta),Math.cos(to.theta-from.theta))*t
   from.phi+=(to.phi-from.phi)*t;from.radius+=(to.radius-from.radius)*t
   controls.target.lerp(targetAt,t);camera.position.setFromSpherical(from).add(controls.target)
   if(camera.position.distanceTo(targetEye)<.004){camera.position.copy(targetEye);controls.target.copy(targetAt);targetEye=undefined}
   awake()
  }
  if(controls.enabled)controls.update()
  if(mode==='walk'){
   const a=yaw,dx=-Math.cos(a)*forward+Math.sin(a)*steer,dz=Math.sin(a)*forward+Math.cos(a)*steer
   const x=clamp(camera.position.x+dx*dt*2.55,-14,14),z=clamp(camera.position.z+dz*dt*2.55,-14,14)
   if(Math.abs(x)>2.82||Math.abs(z)>1.22){camera.position.x=x;camera.position.z=z}
  }
  if(!controls.enabled&&!renderer.xr.isPresenting){
   camera.rotation.order='YXZ';camera.rotation.set(pitch,Math.PI/2+yaw,0,'YXZ')
  }
  if(mode==='ride'){
   velocity=clamp(velocity+dt*(forward*(forward>0?5.2:8.4)-.08*velocity-(pressed.has('Space')?Math.sign(velocity)*16:0)),0,26)
   const accel=forward>0?5:forward<0?-7:-.4;travel+=velocity*dt;spin+=velocity*dt/.38595
   turn+=(steer*.32-turn)*(1-Math.exp(-8*dt));driveZ=clamp(driveZ+turn*velocity*dt,-3.53,3.53)
   vehicle.position.z=shadow.position.z=driveZ;vehicle.rotation.y=turn*.32;shadow.rotation.z=turn*.32
   road.material.map!.offset.y=travel/36
   const impulse=.008*Math.sin(travel*1.4)+.033*Math.exp(-Math.pow((travel%18-9)/.68,2))
   springSpeed+=dt*(125*(impulse-compression)-15*springSpeed);compression+=springSpeed*dt
   const chassis=byName.Chassis_Sprung
   if(chassis){chassis.position.y=compression;chassis.rotation.x=-turn*velocity*.004;chassis.rotation.z=velocity>0?-accel*.0018:0}
   if(view==='driver'&&!renderer.xr.isPresenting){camera.position.z=.433+driveZ;camera.position.y=1.364+compression;camera.rotation.y+=turn*.32}
   const kph=Math.round(velocity*3.6);if(kph!==lastSpeed){lastSpeed=kph;speed(kph)}
  }else{
   turn+=(manual*.49-turn)*(1-Math.exp(-10*dt));const ch=byName.Chassis_Sprung
   if(ch){ch.position.y=ch.rotation.x=ch.rotation.z=0}
  }
  for(const id of ['FL','FR','RL','RR']){
   if(byName['Wheel_'+id])byName['Wheel_'+id].rotation.z=spin
   if(id[0]==='F'&&byName['Steer_'+id])byName['Steer_'+id].rotation.y=turn
  }
  if(byName.SteeringWheel)byName.SteeringWheel.rotation.x=-turn*5.9
  if(!(dirty>0||auto||mode!=='orbit'||Math.abs(manual*.49-turn)>.001||renderer.xr.isPresenting))return
  dirty--;frame++;renderer.render(scene,camera)
 }
 go('front',true);environment(scenes[0])
 const loader=new GLTFLoader()
 loader.load(asset(assets.model),async g=>{
  if(dead)return
  model=g.scene;const physical=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.24,metalness:.2,clearcoat:1,clearcoatRoughness:.109,side:T.DoubleSide})
  model.traverse(o=>{
   byName[o.name]=o
   if(!(o instanceof T.Mesh))return
   const m=o.material as T.MeshStandardMaterial
   if(assets.materialNames.includes(m.name)||assets.meshPattern.test(o.name)||assets.meshNames.includes(o.name)){o.material=physical;paints.add(physical)}
   else if(/glass|Windscreen/i.test(m.name)){m.transparent=true;m.depthWrite=false;m.side=T.DoubleSide;m.opacity=m.name==='Windscreen'?.46:.8;m.roughness=.145;o.renderOrder=3}
   else if(/Obsidian|Optical housing/.test(m.name)){m.roughness=.285;m.envMapIntensity=.32}else if(m.name==='Daylight LED'||m.name==='Ruby LED'){m.emissiveIntensity=1.65}
  })
  await livery(current,tint);vehicle.add(model);awake();notify('')
  if(!paints.size)onError('模型已加载，但配置中未匹配到车漆。')
  const pending=liveries.filter(l=>l.map&&l.id!=='Grid'&&l.id!==current.id)
  if(navigator.hardwareConcurrency>=6&&innerWidth>720)for(const l of pending){if(dead)break;await texture(l.map!).catch(()=>null)}
 },e=>notify(e.total?'模型加载中  '+Math.min(99,Math.round(e.loaded/e.total*100))+'%':'正在载入华境 S'),()=>onError('车辆加载失败，请检查网络或模型文件。'))
 renderer.setAnimationLoop(update)
 let activeURL=''
 return {environment,livery,go,setMode,
  preview:async(file:File)=>{
   if(activeURL){const old=activeURL;maps.get(old)?.then(t=>t.dispose()).catch(()=>null);maps.delete(old);URL.revokeObjectURL(old)}
   activeURL=URL.createObjectURL(file);await livery({...liveries[0],id:'Custom',map:activeURL})
  },
  rotate:(v:boolean)=>{controls.autoRotate=auto=v;controls.autoRotateSpeed=1.22;awake()},
  setLight:(n:number,r:number)=>{custom=n;spinLight=r;adjust()},
  steer:(v:number)=>{manual=v;awake()},
  hold:(k:string,on:boolean)=>{if(on)pressed.add(k);else pressed.delete(k)},
  save:()=>{renderer.render(scene,camera);canvas.toBlob(blob=>{if(!blob)return;const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='HuajingS-'+current.id+'-'+preset.id+'-'+view+'.png';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)})},
  vr:async()=>{
   if(!navigator.xr||!await navigator.xr.isSessionSupported('immersive-vr'))throw Error('当前浏览器没有检测到 WebXR 头显。')
   const session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']})
   controls.enabled=false;rig.position.set(-3.45,0,3.32);rig.rotation.y=-.76
   session.addEventListener('end',()=>{rig.position.set(0,0,0);rig.rotation.y=0;setMode('orbit')})
   await renderer.xr.setSession(session)
  },
  destroy:()=>{if(activeURL)URL.revokeObjectURL(activeURL);dead=true;ro.disconnect();renderer.setAnimationLoop(null);controls.dispose()
   window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',clear)
   scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}});maps.forEach(t=>t.then(m=>m.dispose()).catch(()=>null));bg.dispose();env?.dispose();renderer.dispose();canvas.remove()}
 }
}
export type Viewer=ReturnType<typeof createViewer>

