import * as T from 'three'
import {asset} from './config/assets'
// Dash and rear camera are separate from the UV for the outer shell.
export function cockpit(parent:T.Object3D){
 function pane(tex:T.Texture,x:number,y:number,z:number,w:number,h:number){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false}))
  mesh.position.set(x,y,z);mesh.rotation.y=Math.PI/2;parent.add(mesh);return mesh
 }
 function lcd(w:number,h:number){
  const c=document.createElement('canvas');c.width=w;c.height=h
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const ctx=c.getContext('2d')!;return {tex,ctx}
 }
 const a=lcd(768,320),b=lcd(1024,550)
 pane(a.tex,-.736,1.162,.435,.28,.116)
 pane(b.tex,-.736,1.135,-.041,.411,.222)
 const rear=new T.WebGLRenderTarget(448,132,{depthBuffer:true})
 rear.texture.colorSpace=T.SRGBColorSpace;rear.texture.repeat.x=-1;rear.texture.offset.x=1
 const screen=pane(rear.texture,-.505,1.493,0,.232,.067)
 const camera=new T.PerspectiveCamera(21,448/132,.04,255)
 const roadTrip=new Image();roadTrip.crossOrigin='anonymous'
 let kph=-1,dist=-1,place='',plate='',lastTime='',prevView='',tick=0
 function display(k:number,m:number,name:string,scene:string,hdr:string){
  if(k!==kph){
   kph=k;const c=a.ctx;c.fillStyle='#091626';c.fillRect(0,0,768,320)
   c.lineCap='round';c.lineWidth=13
   for(const [col,d] of [['#1d394b',1],['#91e1ff',k/100]] as const){
    c.beginPath();c.strokeStyle=col;c.arc(170,165,116,.69*Math.PI,(.69+1.62*d)*Math.PI);c.stroke()
   }
   c.textAlign='center';c.fillStyle='#fff';c.font='600 116px Arial';c.fillText(String(k),390,212)
   c.font='26px Arial';c.fillStyle='#c3dfea';c.fillText('km/h',390,261)
   c.strokeStyle='#91a9ba';c.lineWidth=4
   for(const dir of [-1,1]){c.beginPath();c.moveTo(170+dir*35,75);c.lineTo(170+dir*111,298);c.stroke()}
   c.fillStyle='#d7e5ec';c.beginPath();c.roundRect(139,165,62,107,21);c.fill()
   c.fillStyle='#365970';c.fillRect(145,189,50,31);c.fillRect(145,241,50,16)
   c.fillStyle='#a9efcd';c.font='600 67px Arial';c.fillText(k?'D':'P',624,171)
   c.font='600 26px Arial';c.fillText('HYBRID',624,222);a.tex.needsUpdate=true
  }
  const time=new Date().toLocaleTimeString('zh-CN',{hour12:false,hour:'2-digit',minute:'2-digit'}),km=Math.floor(m/10)
  if(km===dist&&name===plate&&scene===place&&time===lastTime)return
  dist=km;plate=name;lastTime=time
  if(place!==scene){place=scene;roadTrip.onload=()=>paint();roadTrip.src=asset('hdr/'+hdr+'.webp')}
  paint()
 }
 function paint(){
  const c=b.ctx;c.fillStyle='#0d2030';c.fillRect(0,0,1024,550)
  if(roadTrip.naturalWidth)c.drawImage(roadTrip,116,0,350,110,0,0,1024,456)
  const g=c.createLinearGradient(0,0,0,490)
  g.addColorStop(0,'#0715269c');g.addColorStop(.29,'#0b213124');g.addColorStop(.96,'#08182c')
  c.fillStyle=g;c.fillRect(0,0,1024,550)
  c.textAlign='left';c.fillStyle='white';c.font='600 36px Arial';c.fillText(lastTime,44,65)
  c.font='29px Arial';c.fillText('HUAJING   /   S',745,63)
  c.font='600 70px "Microsoft YaHei", sans-serif';c.fillText(plate,45,330,650)
  c.font='34px "Microsoft YaHei", sans-serif';c.fillStyle='#d1efff';c.fillText(place+'   ·   '+(dist/100).toFixed(2)+' km',48,399)
  c.fillStyle='#ffffff40';c.fillRect(45,447,926,2)
  c.font='32px Arial';c.fillStyle='#cde8f6';c.fillText('22.0°',48,512);c.fillText('AUTO',450,512);c.fillText('22.0°',875,512)
  b.tex.needsUpdate=true
 }
 return {display,mirror(renderer:T.WebGLRenderer,scene:T.Scene,car:T.Group,view:string){
  if(view!=='driver'||renderer.xr.isPresenting){prevView='';return}
  if(prevView===view&&tick++%4!==0)return
  prevView=view;camera.position.set(2.69,1.43,0).applyMatrix4(car.matrixWorld)
  camera.rotation.set(-.09,-Math.PI/2+car.rotation.y,0,'YXZ')
  const restore=renderer.getRenderTarget()
  screen.visible=false;renderer.setRenderTarget(rear);renderer.render(scene,camera);renderer.setRenderTarget(restore);screen.visible=true
 },dispose(){roadTrip.onload=null;rear.dispose();a.tex.dispose();b.tex.dispose()}}
}
