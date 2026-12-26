import * as T from './vendor/three.module.min.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {createHardware} from './hardware.js';
import {gear,currency,validColor,validIndex,safePrice,encode,decode} from './studio.js';
const $=id=>document.getElementById(id), v=$('viewport');
// Software fallback for browsers without WebGL. Uses the same Three.js scene, camera and controls.
class SoftwareRenderer {
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d');this.shadowMap={};this.software=true;this.last=0;}
 setPixelRatio(){}
 setSize(w,h){this.domElement.width=w;this.domElement.height=h;}
 render(scene,camera,force=false){
  if(!force&&performance.now()-this.last<85)return;this.last=performance.now();
  const c=this.ctx,w=this.domElement.width,h=this.domElement.height;if(!w||!h)return;
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const faces=[], v=new T.Vector3(), matrix=new T.Matrix4(), nm=new T.Matrix3(), normal=new T.Vector3(), light=new T.Vector3(.55,.85,.65).normalize();
  const brightness=scene===hardware?.scene?1.10:(state.night?.75:1.04);
  scene.traverseVisible(o=>{
   if(!o.isMesh||!o.geometry.attributes.position)return;
   const g=o.geometry, mat=o.material;if(Array.isArray(mat))return;
   const pos=g.attributes.position, norms=g.attributes.normal, uv=g.attributes.uv, ids=g.index;
   matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(o.matrixWorld);nm.getNormalMatrix(o.matrixWorld);
   const points=new Array(pos.count);
   for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(matrix);points[i]=[(v.x+1)*w/2,(1-v.y)*h/2,v.z];}
   const count=ids?ids.count:pos.count;const base=mat.color||new T.Color(0xffffff);
   const emissive=mat.emissiveIntensity||0;
   for(let i=0;i<count;i+=3){
    const a=ids?ids.getX(i):i,b=ids?ids.getX(i+1):i+1,d=ids?ids.getX(i+2):i+2;
    const p=points[a],q=points[b],r=points[d];
    if(p[2]>1||q[2]>1||r[2]>1||p[2]<-1||q[2]<-1||r[2]<-1)continue;
    const area=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);if(area>=0&&mat.side!==T.DoubleSide)continue;if(Math.abs(area)<.06)continue;
    let shade=.8;if(norms){normal.fromBufferAttribute(norms,a).applyMatrix3(nm).normalize();shade=.48+Math.max(0,normal.dot(light))*.58;}
    const color=base.clone().multiplyScalar(shade*brightness+Math.min(emissive,.7));const alpha=mat.transparent?mat.opacity:1;
    const tex=mat.map?.image && uv?[mat.map.image,[uv.getX(a),1-uv.getY(a)],[uv.getX(b),1-uv.getY(b)],[uv.getX(d),1-uv.getY(d)]]:null;
    faces.push({p,q,r,z:(p[2]+q[2]+r[2])/3,color:'#'+color.getHexString(T.SRGBColorSpace),alpha,tex});
   }
  });
  faces.sort((a,b)=>b.z-a.z);c.clearRect(0,0,w,h);
  for(const f of faces){
   const {p,q,r}=f;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.lineTo(r[0],r[1]);c.closePath();c.globalAlpha=f.alpha;c.fillStyle=f.color;c.fill();
   if(f.tex){const [img,u,v,t]=f.tex, W=img.width,H=img.height;const x=u[0]*W,y=u[1]*H,x2=v[0]*W,y2=v[1]*H,x3=t[0]*W,y3=t[1]*H;const den=(x2-x)*(y3-y)-(x3-x)*(y2-y);if(Math.abs(den)>1e-6){const a=((q[0]-p[0])*(y3-y)-(r[0]-p[0])*(y2-y))/den,b=((q[1]-p[1])*(y3-y)-(r[1]-p[1])*(y2-y))/den,d=((r[0]-p[0])*(x2-x)-(q[0]-p[0])*(x3-x))/den,e=((r[1]-p[1])*(x2-x)-(q[1]-p[1])*(x3-x))/den;c.save();c.clip();c.transform(a,b,d,e,p[0]-a*x-d*y,p[1]-b*x-e*y);c.drawImage(img,0,0);c.restore();}}
   else if(f.alpha===1){c.strokeStyle=f.color;c.lineWidth=.6;c.stroke();}
  }
  c.globalAlpha=1;
  if(selectedBox?.visible||hardware?.selection.visible){const bounds=hardware?.state.active?new T.Box3().setFromBufferAttribute(hardware.selection.geometry.attributes.position):new T.Box3().setFromObject(objects[state.selected]);const corners=[];for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){v.set(x,y,z).project(camera);corners.push([(v.x+1)*w/2,(1-v.y)*h/2]);}c.strokeStyle='#c2a5ff';c.lineWidth=1.5;c.beginPath();for(let i=0;i<8;i++)for(const b of [1,2,4])if(!(i&b)){c.moveTo(...corners[i]);c.lineTo(...corners[i|b]);}c.stroke();}
 }
}
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});}catch(e){renderer=new SoftwareRenderer();}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;v.prepend(renderer.domElement);
const scene=new T.Scene(), cam=new T.PerspectiveCamera(39,1,.1,100);
const controls=new OrbitControls(cam,renderer.domElement);controls.enableDamping=true;controls.minDistance=4;controls.maxDistance=17;controls.maxPolarAngle=Math.PI*.48;controls.target.set(0,1.4,0);cam.position.set(8,6.4,9);controls.update();
const ambient=new T.HemisphereLight(0xc3d8ff,0x473451,2);scene.add(ambient);
const key=new T.DirectionalLight(0xffe3ce,3.1);key.position.set(5,8,5);key.castShadow=true;key.shadow.mapSize.set(1536,1536);Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:25});key.shadow.bias=-.0006;scene.add(key);
const fill=new T.DirectionalLight(0x879cff,1.2);fill.position.set(-4,4,-4);scene.add(fill);
const rgb=new T.PointLight(0xa267ff,15,8,2);rgb.position.set(0,1.75,-2);scene.add(rgb);
const m=(color,roughness=.62,metalness=.05)=>new T.MeshStandardMaterial({color,roughness,metalness});
const dark=m(0x1d2028),metal=m(0x252936,.33,.7),black=m(0x090b12),white=m(0xe6e1d9),wood=m(0x916347,.72),wall=m(0x44495b),floor=m(0x656272),chairMat=m(0x323640),deskMat=m(0x34303e),caseMat=m(0x252936),periphMat=m(0x272936),plantMat=m(0x547956),rgbMat=new T.MeshStandardMaterial({color:0xa267ff,emissive:0xa267ff,emissiveIntensity:2.2,roughness:.3});
const glass=new T.MeshPhysicalMaterial({color:0x8495bc,transparent:true,opacity:.22,roughness:.16,metalness:.2,side:T.DoubleSide,depthWrite:false});
function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
function mesh(parent,geo,mat,x=0,y=0,z=0){const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
const box=(p,w,h,d,x,y,z,mat)=>mesh(p,new T.BoxGeometry(w,h,d,...(renderer.software?[Math.max(1,Math.ceil(w/.24)),Math.max(1,Math.ceil(h/.24)),Math.max(1,Math.ceil(d/.24))]:[])),mat,x,y,z);
const cyl=(p,r1,r2,h,x,y,z,mat,seg=24)=>mesh(p,new T.CylinderGeometry(r1,r2,h,seg),mat,x,y,z);
const sphere=(p,r,x,y,z,mat)=>mesh(p,new T.SphereGeometry(r,12,8),mat,x,y,z);
function ring(p,r,t,x,y,z,mat){return mesh(p,new T.TorusGeometry(r,t,8,32),mat,x,y,z)}
function texture(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
const screenTex=texture(640,360,(c,w,h)=>{let g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#1b2653');g.addColorStop(.5,'#6934aa');g.addColorStop(1,'#17182d');c.fillStyle=g;c.fillRect(0,0,w,h);for(let i=0;i<9;i++){c.strokeStyle='rgba(168,141,255,.36)';c.lineWidth=2;c.beginPath();c.moveTo(-40,280+i*15);c.lineTo(240+i*18,58);c.lineTo(380+i*12,220);c.lineTo(690,30+i*16);c.stroke()}c.fillStyle='#e1d7ff';c.font='bold 28px system-ui';c.fillText('STUDIO',36,54);c.font='14px system-ui';c.fillText('FOCUS MODE',38,76);c.fillStyle='#b2b4d4';c.font='12px system-ui';c.fillText('22:48',570,336);});
const screenMat=new T.MeshStandardMaterial({map:screenTex,emissiveMap:screenTex,emissive:0xffffff,emissiveIntensity:.8,roughness:.7});
const poster=m(0x222633);poster.map=texture(256,320,(c,w,h)=>{c.fillStyle='#191d2a';c.fillRect(0,0,w,h);c.fillStyle='#b196ee';c.font='bold 24px sans-serif';c.fillText('STAY',22,42);c.fillText('CURIOUS.',22,70);for(let i=0;i<7;i++){c.strokeStyle=i%2?'#d7c5ff':'#6f58b0';c.lineWidth=3;c.strokeRect(28+i*13,111+i*13,200-i*26,174-i*22)}});
const room=group(scene);
box(room,6.6,.22,5.7,0,-.13,0,dark);box(room,6.48,.08,5.57,0,.02,0,floor);
for(let i=-6;i<=6;i++)box(room,.014,.008,5.55,i*.5,.066,0,metal);
for(let i=-5;i<6;i++)for(let j=-5;j<6;j++)if((i+j)%2===0)box(room,.49,.006,.012,i*.5+.25,.069,j*.5,metal);
const backWall=box(room,6.58,3.65,.14,0,1.82,-2.83,wall),sideWall=box(room,.14,3.65,5.7,-3.3,1.82,0,wall);
box(room,6.5,.12,.1,0,.13,-2.73,white);box(room,.1,.12,5.5,-3.2,.13,0,white);
box(room,6.4,.035,.03,0,3.44,-2.74,rgbMat);box(room,.03,.035,5.48,-3.22,3.44,0,rgbMat);
const rug=m(0x302a43);box(room,3.9,.025,2.65,.15,.085,.75,rug);
for(let k=0;k<2;k++){box(room,3.72,.006,.02,.15,.101,-.43+k*2.35,rgbMat)}
// Window on side wall, frames and tinted view
const sky=m(0x435c90,.25);box(room,.025,1.48,2.05,-3.216,2.18,.6,sky);
for(let a of [-1,1]){box(room,.065,.065,2.14,-3.16,2.18+a*.76,.6,dark);box(room,.065,1.55,.065,-3.16,2.18,.6+a*1.05,dark)}
box(room,.065,1.5,.045,-3.16,2.18,.6,dark);box(room,.07,.045,2.05,-3.16,2.18,.6,dark);
const objects={}, names={desk:'Mesa',chair:'Cadeira',monitors:'Monitores',pc:'Gabinete',peripherals:'Periféricos',decor:'Decoração'};
const icons={desk:'▰',chair:'♙',monitors:'▣',pc:'▥',peripherals:'⌨',decor:'✿'};
const mats={desk:deskMat,chair:chairMat,monitors:dark,pc:caseMat,peripherals:periphMat,decor:plantMat};
function obj(name,parent,x,y,z){let g=group(parent,x,y,z);g.userData.object=name;objects[name]=g;return g;}
const desk=obj('desk',scene,.12,0,-1.47);
const deskWing=group(desk,1.52,0,.92);box(deskWing,.78,.13,1.15,0,1.27,0,deskMat);for(const x of [-.3,.3])box(deskWing,.08,1.2,.08,x,.64,.45,metal);deskWing.visible=false;
box(desk,3.85,.13,1.47,0,1.27,0,deskMat);box(desk,3.78,.035,1.4,0,1.35,0,deskMat);box(desk,3.75,.025,.025,0,1.19,-.71,rgbMat);
for(let x of [-1.66,1.66]){for(let z of [-.49,.49])box(desk,.095,1.19,.095,x,.64,z,metal);box(desk,.17,.09,1.24,x,.1,0,metal);box(desk,.09,.1,1.03,x,1.13,0,metal)}
box(desk,3.38,.08,.1,0,.45,-.52,metal);
const monitorGroup=obj('monitors',desk,-.25,1.38,-.29);
function monitor(x,angle){const g=group(monitorGroup,x,0,0);g.rotation.y=angle;box(g,1.46,.86,.075,0,.71,0,dark);box(g,1.38,.78,.012,0,.71,.043,screenMat);box(g,1.4,.025,.014,0,.29,.049,rgbMat);box(g,.09,.32,.09,0,.18,-.03,metal);box(g,.57,.04,.32,0,.025,.025,black);}
monitor(-.75,.12);monitor(.75,-.13);
// glass sided gaming tower with internal components and animated fans
const pc=obj('pc',desk,1.53,1.38,-.05);
box(pc,.61,.065,.76,0,.035,0,caseMat);box(pc,.61,.065,.76,0,1.02,0,caseMat);box(pc,.065,1,.76,-.28,.52,0,caseMat);box(pc,.56,.94,.065,0,.52,-.35,caseMat);box(pc,.55,.88,.045,0,.52,.37,glass);box(pc,.045,.9,.67,.29,.52,0,glass);
for(let x of [-.28,.28])for(let y of [.08,.99])box(pc,.035,.04,.73,x,y,0,caseMat);
for(let z of [-.36,.36])box(pc,.035,.93,.035,.28,.52,z,caseMat);
const miniBoard=box(pc,.03,.64,.55,-.23,.58,0,m(0x394c47));const miniGpu=box(pc,.35,.12,.55,.01,.37,0,m(0x353b49));const miniGpuLed=box(pc,.34,.022,.53,.02,.445,0,rgbMat);
const miniRams=[];for(let i=0;i<4;i++)miniRams.push(box(pc,.04,.35,.045,-.15,.67,-.10+i*.07,rgbMat));
const fans=[];const miniFans=[];
function fan(p,x,y,z,r){const base=group(p,x,y,z);ring(base,r,.018,0,0,0,rgbMat);const spin=group(base);cyl(spin,r*.25,r*.25,.035,0,0,0,black).rotation.x=Math.PI/2;for(let j=0;j<7;j++){const blade=group(spin);blade.rotation.z=j*Math.PI*2/7;const b=box(blade,r*.31,r*.73,.012,0,r*.49,0,metal);b.rotation.z=.36;}fans.push(spin);}
for(let i=0;i<3;i++){fan(pc,0,.22+i*.31,.395,.115);miniFans.push(pc.children.at(-1));}fan(pc,.02,.77,-.30,.15);
box(pc,.3,.025,.3,0,1.067,0,black);box(pc,.09,.018,.045,.18,1.067,.28,rgbMat);
// keyboard, mouse, pad, headset
const peripherals=obj('peripherals',desk,-.29,1.38,.4);const padMat=m(0x090b12);const pad=group(peripherals,.12,.01,0);box(pad,2.42,.025,.59,0,0,0,padMat);const padLED=group(pad);for(const z of [-.29,.29])box(padLED,2.42,.012,.018,0,.015,z,rgbMat);for(const x of [-1.2,1.2])box(padLED,.018,.012,.59,x,.015,0,rgbMat);padLED.visible=false;
const kb=group(peripherals,-.15,.038,0);box(kb,1.14,.065,.38,0,.023,0,periphMat);box(kb,1.13,.02,.37,0,.06,0,rgbMat);
for(let i=0;i<5;i++)for(let j=0;j<15;j++){if(i===4&&j>3&&j<10)continue;box(kb,.062,.04,.055,-.51+j*.073,.077,-.144+i*.071,periphMat)}box(kb,.43,.04,.052,-.035,.077,.14,periphMat);
const mouseMat=m(0x272936),mouseGroup=group(peripherals,.75,.07,.01);const mouse=sphere(mouseGroup,.16,0,0,0,mouseMat);mouse.scale.set(.62,.43,1.0);box(mouseGroup,.014,.035,.12,0,.035,.01,rgbMat);
const headsetMat=m(0x272936);const headset=group(desk,-1.57,1.38,-.35);cyl(headset,.17,.17,.045,0,.025,0,black);box(headset,.055,.5,.055,0,.26,0,metal);const band=mesh(headset,new T.TorusGeometry(.185,.027,8,25,Math.PI),dark,0,.48,0);for(let x of [-.18,.18])box(headset,.10,.23,.17,x,.38,0,headsetMat);
// gaming chair with armrests, base and accent trim
const chair=obj('chair',scene,-.27,0,.85);
cyl(chair,.12,.12,.39,0,.43,0,metal);cyl(chair,.19,.19,.08,0,.25,0,black);
for(let j=0;j<5;j++){const leg=group(chair,0,.18,0);leg.rotation.y=j*Math.PI*2/5;box(leg,.10,.09,.65,0,0,.25,metal);for(let a of [-.05,.05]){const w=cyl(leg,.073,.073,.04,a,-.095,.55,black);w.rotation.z=Math.PI/2}}
box(chair,.94,.17,.86,0,.72,0,chairMat);box(chair,.88,.055,.78,0,.825,0,m(0x171923));
for(let x of [-.42,.42]){const side=box(chair,.12,.15,.85,x,.85,0,chairMat);side.rotation.z=x>0?.09:-.09;box(chair,.07,.30,.08,x*1.25,.98,0,metal);box(chair,.20,.09,.51,x*1.25,1.15,-.02,black)}
const back=group(chair,0,.84,.37);back.rotation.x=.13;box(back,.78,1.13,.15,0,.54,0,chairMat);box(back,.62,.86,.08,0,.49,-.095,black);box(back,.63,.29,.16,0,1.09,.015,chairMat);box(back,.41,.16,.065,0,.99,-.10,black);
for(let x of [-.34,.34]){const wing=box(back,.13,.88,.18,x,.53,-.06,chairMat);wing.rotation.z=x>0?.12:-.12;box(back,.028,.89,.028,x*.86,.52,-.166,rgbMat)}
box(back,.5,.17,.12,0,.17,-.15,chairMat);
// Shelf, posters, plants and books
const decor=obj('decor',scene,0,0,0);
box(decor,1.79,.075,.30,-1.53,2.62,-2.58,wood);for(let x of [-2.18,-.87])box(decor,.06,.22,.06,x,2.49,-2.60,dark);
for(let i=0;i<5;i++)box(decor,.105,.27+(i%3)*.08,.19,-2.15+i*.12,2.8+(i%3)*.04,-2.55,[white,m(0x7968ae),m(0xa56769)][i%3]);
function plant(p,x,y,z,s){let g=group(p,x,y,z);g.scale.setScalar(s);cyl(g,.2,.15,.30,0,.15,0,m(0xb8a69a));cyl(g,.18,.18,.03,0,.3,0,wood);for(let i=0;i<8;i++){let angle=i*2.4;const leaf=sphere(g,.15,Math.sin(angle)*.14,.43+(i%3)*.09,Math.cos(angle)*.14,plantMat);leaf.scale.set(.55,1.6,.5);leaf.rotation.z=Math.sin(angle)*.55;leaf.rotation.x=Math.cos(angle)*.55;}}
plant(decor,-.90,2.67,-2.57,.63);plant(decor,-2.74,.07,1.78,1.45);
box(decor,.83,1.05,.035,1.65,2.63,-2.72,dark);box(decor,.73,.95,.015,1.65,2.63,-2.69,poster);
for(let i=0;i<5;i++){const hex=mesh(decor,new T.CylinderGeometry(.19,.19,.055,6),rgbMat,.05+i*.31,2.9+(i%2)*.24,-2.69);hex.rotation.x=Math.PI/2;}
// small storage and console
box(room,.64,.65,.68,2.68,.39,-1.7,deskMat);for(let i=0;i<3;i++){box(room,.58,.18,.04,2.68,.18+i*.21,-1.34,dark);box(room,.22,.025,.045,2.68,.18+i*.21,-1.30,metal);}
const state={tab:'equipment',selected:'desk',mode:'orbit',night:true,rgb:'#a267ff',brightness:2.2,effect:'static',intensity:1.0,monitors:2};
const initial=Object.fromEntries(Object.entries(objects).map(([k,g])=>[k,{p:g.position.clone(),r:g.rotation.y}]));const initialColors=new Map([...new Set(Object.values(mats))].map(a=>[a,a.color.clone()]));const ray=new T.Raycaster(), mouse2=new T.Vector2(), plane=new T.Plane(new T.Vector3(0,1,0),0);let dragging=null,offset=new T.Vector3();
const selectedBox=new T.BoxHelper(desk,0xbba2ff);selectedBox.visible=false;scene.add(selectedBox);
function choose(name){state.selected=name;selectedBox.setFromObject(objects[name]);selectedBox.visible=state.mode==='move';renderPanel();}
function coords(e){const r=renderer.domElement.getBoundingClientRect();mouse2.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mouse2,cam);}
function bound(g){const k=g.userData.object;let x=3,z=2.3;if(k==='desk'){x=1.05;z=1.8;}else if(k==='chair'){x=2.55;z=2.1;}else if(k==='decor'){x=.35;z=.3;}else{x=1.5;z=.55;}g.position.x=T.MathUtils.clamp(g.position.x,-x,x);g.position.z=T.MathUtils.clamp(g.position.z,-z,z);}
renderer.domElement.addEventListener('pointerdown',e=>{if(hardware?.state.active||state.mode!=='move')return;coords(e);let hits=ray.intersectObjects(Object.values(objects),true);let g;for(const h of hits){let p=h.object;while(p&&!p.userData.object)p=p.parent;if(p){g=p;break;}}if(!g)return;choose(g.userData.object);const world=g.getWorldPosition(new T.Vector3());plane.constant=-world.y;let pt=new T.Vector3();if(ray.ray.intersectPlane(plane,pt)){offset.copy(world).sub(pt);dragging=g;renderer.domElement.setPointerCapture(e.pointerId);}});
renderer.domElement.addEventListener('pointermove',e=>{if(!dragging)return;coords(e);const pt=new T.Vector3();if(ray.ray.intersectPlane(plane,pt)){pt.add(offset);dragging.parent.worldToLocal(pt);dragging.position.x=pt.x;dragging.position.z=pt.z;bound(dragging);selectedBox.update();}});
function stopDrag(){dragging=null; if(!hardware?.state.active&&state.mode==='move')renderPanel();}
renderer.domElement.addEventListener('pointerup',stopDrag);renderer.domElement.addEventListener('pointercancel',stopDrag);
function mode(m){if(m==='move')cancelFocus();if(hardware?.state.active){hardware.toggleDrag(m==='move');controls.autoRotate=false;$('spin').classList.remove('active');$('orbit').classList.toggle('active',m==='orbit');$('move').classList.toggle('active',m==='move');$('tip').textContent=m==='move'?'Arraste peças para remover ou encaixar':'Arraste para girar · Toque em uma peça para selecionar';return;}state.mode=m;controls.enabled=m==='orbit';controls.autoRotate=false;$('spin').classList.remove('active');$('orbit').classList.toggle('active',m==='orbit');$('move').classList.toggle('active',m==='move');selectedBox.visible=m==='move';selectedBox.setFromObject(objects[state.selected]);$('tip').textContent=m==='orbit'?'Arraste para girar · Role ou use pinça para zoom':'Arraste um objeto para mover';}
function cameraReset(){cancelFocus();$('focusCard').hidden=true;if(hardware?.state.active){hardware.focusCamera();return;}controls.minDistance=4;controls.maxDistance=17;cam.position.set(8,6.4,9);controls.target.set(0,1.4,0);controls.update();}
function zoom(f){const d=cam.position.clone().sub(controls.target);d.setLength(T.MathUtils.clamp(d.length()*f,controls.minDistance,controls.maxDistance));cam.position.copy(controls.target).add(d);controls.update();}
function lighting(night){state.night=night;ambient.intensity=night?1.05:2.5;key.intensity=night?1.8:4.0;fill.intensity=night?1.4:1.0;rgb.intensity=(night?17:7)*state.intensity;sky.color.set(night?0x435c90:0xadcfe8);$('day').classList.toggle('active',!night);$('night').classList.toggle('active',night);}
function setRgb(hex){state.rgb=hex;rgb.color.set(hex);rgbMat.color.set(hex);rgbMat.emissive.set(hex);}
function swatches(colors,current,kind){return '<div class="swatches">'+colors.map(c=>'<button class="swatch '+(c.toLowerCase()===current.toLowerCase()?'current':'')+'" style="background:'+c+'" data-color="'+c+'" aria-label="Cor '+c+'"></button>').join('')+'<input class="color-input" aria-label="Cor personalizada" type="color" value="'+current+'" data-custom="'+kind+'"></div>';}
const gearTargets={desk,chair,monitors:monitorGroup,keyboard:kb,mouse:mouseGroup,headset,pad,decor,pc};
for(const [key,g] of Object.entries(gearTargets))g.userData.gear=key;
const gearState={selected:'desk',models:Object.fromEntries(Object.keys(gear).map(k=>[k,0])),prices:{}};
let cameraTween=null;
function cancelFocus(){cameraTween=null;}
function focus(g,label,desc,room=true){
 controls.autoRotate=false;$('spin').classList.remove('active');controls.enabled=true;
 const b=new T.Box3().setFromObject(g),center=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3()),radius=Math.max(size.x,size.y,size.z);
 const d=Math.max(room?.85:1.8,radius*(room?1.65:1.55)),direction=room?new T.Vector3(.75,.54,1.25):new T.Vector3(.43,.30,1.3);
 const target=center.clone(),position=center.clone().add(direction.normalize().multiplyScalar(d));
 controls.minDistance=room?.65:.8;controls.maxDistance=24;
 cameraTween={start:performance.now(),from:cam.position.clone(),to:position,t0:controls.target.clone(),t1:target};
 const card=$('focusCard');card.hidden=false;card.replaceChildren();const a=document.createElement('div'),strong=document.createElement('strong'),small=document.createElement('span'),close=document.createElement('button');
 strong.textContent=label;small.textContent=desc;a.append(strong,small);close.textContent='Visão geral';close.onclick=cameraReset;card.append(a,close);
}
function tickFocus(){if(!cameraTween)return;const f=Math.min(1,(performance.now()-cameraTween.start)/620),t=f*f*(3-2*f);cam.position.lerpVectors(cameraTween.from,cameraTween.to,t);controls.target.lerpVectors(cameraTween.t0,cameraTween.t1,t);if(f===1)cameraTween=null;}
controls.addEventListener('start',cancelFocus);
function gearItem(k){return gear[k].items[gearState.models[k]];}
function gearPrice(k){return safePrice(gearState.prices[k+':'+gearState.models[k]],gearItem(k)[2]);}
function gearCost(k){return gearPrice(k)*(k==='monitors'?state.monitors:1);}
function roomCost(){return Object.keys(gear).reduce((a,k)=>a+gearCost(k),0);}
function updateTotal(){if(!hardwareReady)return;$('roomTotal').textContent='Setup estimado: '+currency(roomCost()+hardware.cost());}
function applyGear(k,changeColor=true){
 const i=gearState.models[k],p=gearItem(k);if(k==='desk'){deskWing.visible=i===1;if(changeColor)deskMat.color.set(p[3]);}
 if(k==='chair'){chair.scale.set(i===1?.88:1,i===1?.92:1,1);if(changeColor)chairMat.color.set(p[3]);}
 if(k==='monitors'){monitorGroup.scale.set(i===2?1.18:i===1?1.05:1,i===2?.83:i===1?1.08:1,1);if(changeColor)dark.color.set(p[3]);if(i===2)setMonitorCount(1);}
 if(k==='keyboard'){kb.scale.set(i===1?.72:i===2?1.16:1,1,1);if(changeColor)periphMat.color.set(p[3]);}
 if(k==='mouse'){mouseGroup.scale.setScalar(i===1?.83:i===2?1.15:1);if(changeColor)mouseMat.color.set(p[3]);}
 if(k==='headset'){headset.scale.setScalar(i===2?1.15:1);if(changeColor)headsetMat.color.set(p[3]);}
 if(k==='pad'){pad.scale.set(i===2?.58:1,1,i===2?.78:1);padLED.visible=i===1;if(changeColor)padMat.color.set(p[3]);}
 if(k==='decor'){decor.children.forEach((g,j)=>{g.visible=i!==1||j<9;});if(changeColor)plantMat.color.set(p[3]);}
}
function setMonitorCount(n){state.monitors=n;monitorGroup.children[1].visible=n===2;monitorGroup.children[0].position.x=n===1?0:-.75;monitorGroup.children[0].rotation.y=n===1?0:.12;}
function chooseGear(k,animate=true){if(!gearTargets[k])return;gearState.selected=k;state.tab='equipment';$('tabs').querySelectorAll('button').forEach(a=>a.classList.toggle('active',a.dataset.tab==='equipment'));renderPanel();if(animate){mode('orbit');if(k==='pc')focus(pc,'Gabinete','Abra o PC Builder para explorar os componentes.');else focus(gearTargets[k],gear[k].label,gearItem(k)[0]);}if(animate&&!document.body.classList.contains('cinema')&&window.innerWidth>800){const detail=document.querySelector('.gear-detail');const aside=document.querySelector('aside');if(detail&&aside)aside.scrollTop=detail.offsetTop-aside.offsetTop-16;}}
function renderEquipment(){
 const k=gearState.selected,item=k==='pc'?null:gearItem(k);
 $('panel').innerHTML='<div class="total-line"><span>Orçamento completo</span><strong>'+currency(roomCost()+hardware.cost())+'</strong></div><div class="equipment-list">'+[...Object.keys(gear),'pc'].map(n=>'<button data-gear="'+n+'" class="'+(k===n?'active':'')+'"><span class="gear-icon">'+(gear[n]?.icon||'▥')+'</span><span><b>'+(gear[n]?.label||'Computador')+'</b><small>'+(n==='pc'?'Componentes internos':gearItem(n)[0])+'</small></span><em>'+currency(n==='pc'?hardware.cost():gearCost(n))+'</em></button>').join('')+'</div><div class="section gear-detail">'+(k==='pc'?'<h3>Computador</h3><p>Abra o gabinete, remova e troque as peças.</p><button id="gearPC" class="primary wide">Abrir PC Builder</button>':'<h3>'+gear[k].label+'</h3><h2>'+item[0]+'</h2><p>'+item[1]+'</p><label class="price-field">Preço '+(k==='monitors'?'por unidade ':'')+'(R$)<input id="gearPrice" type="number" min="0" max="100000" step="1" value="'+gearPrice(k)+'"></label><div class="hw-choice">'+gear[k].items.map((p,i)=>'<button data-variant="'+i+'" class="'+(i===gearState.models[k]?'active':'')+'"><span>'+p[0]+'<small>'+currency(safePrice(gearState.prices[k+':'+i],p[2]))+'</small></span>'+(i===gearState.models[k]?'✓':'')+'</button>').join('')+'</div>'+(k==='monitors'?'<div class="segmented" style="margin-top:9px"><button data-qty="1" class="'+(state.monitors===1?'active':'')+'">1 monitor</button><button data-qty="2" class="'+(state.monitors===2?'active':'')+'">2 monitores</button></div>':'')+'<button id="focusGear" class="wide">Focar na cena</button>')+'</div><p class="hw-note">Preços ilustrativos e editáveis. Não são ofertas de lojas.</p>';
 $('panel').querySelectorAll('[data-gear]').forEach(b=>b.onclick=()=>chooseGear(b.dataset.gear));
 $('panel').querySelectorAll('[data-variant]').forEach(b=>b.onclick=()=>{gearState.models[k]=Number(b.dataset.variant);applyGear(k);chooseGear(k);updateTotal();});
 $('panel').querySelectorAll('[data-qty]').forEach(b=>b.onclick=()=>{setMonitorCount(+b.dataset.qty);renderPanel();updateTotal();});
 if($('gearPC'))$('gearPC').onclick=()=>switchView(true);
 if($('gearPrice'))$('gearPrice').onchange=e=>{gearState.prices[k+':'+gearState.models[k]]=safePrice(Number(e.target.value),gearPrice(k));renderPanel();updateTotal();};
 if($('focusGear'))$('focusGear').onclick=()=>focus(gearTargets[k],gear[k].label,gearItem(k)[0]);
 const back=document.createElement('button');back.className='wide';back.textContent='Ver todos os equipamentos';back.onclick=()=>{document.querySelector('.equipment-list').scrollIntoView({block:'start',behavior:'smooth'});};document.querySelector('.gear-detail').append(back);
}
const palette=['#34303e','#f0ede6','#926341','#587d70','#a15b67','#4f68a4'];
function renderPanel(){let panel=$('panel'),k=state.selected,mat=mats[k],cur='#'+mat.color.getHexString();if(state.tab==='furniture'){panel.innerHTML='<div class="section"><h3>Escolher objeto</h3><div class="object-grid">'+Object.keys(names).map(n=>'<button data-object="'+n+'" class="'+(n===k?'active':'')+'"><span class="symbol">'+icons[n]+'</span>'+names[n]+'</button>').join('')+'</div></div><div class="section"><div class="label"><b>Cor · '+names[k]+'</b></div>'+swatches(palette,cur,'object')+'</div>'+(k==='pc'?'<div class="section"><button class="primary wide" id="openHardware">Abrir PC Builder</button></div>':'')+(k==='monitors'?'<div class="section"><h3>Quantidade</h3><div class="segmented"><button data-count="1" class="'+(state.monitors===1?'active':'')+'">1 monitor</button><button data-count="2" class="'+(state.monitors===2?'active':'')+'">2 monitores</button></div></div>':'')+'<div class="section"><h3>Posição do objeto</h3><div class="nudge"><span></span><button data-nudge="0,-1" aria-label="Mover para trás">↑</button><span></span><button data-nudge="-1,0" aria-label="Mover à esquerda">←</button><button data-center="true" title="Restaurar posição">⌂</button><button data-nudge="1,0" aria-label="Mover à direita">→</button><button data-rotate="-1" aria-label="Girar esquerda">↶</button><button data-nudge="0,1" aria-label="Mover para frente">↓</button><button data-rotate="1" aria-label="Girar direita">↷</button></div><p style="font-size:13px;margin-top:10px">Use os controles ou o modo Mover na cena.</p></div>';}
else if(state.tab==='equipment'){renderEquipment();return;}
else if(state.tab==='light'){panel.innerHTML='<div class="section"><h3>Paleta RGB</h3>'+swatches(['#a267ff','#4eaaff','#00e5bb','#ff537d','#ff952e','#f4f0ff'],state.rgb,'rgb')+'</div><div class="section"><div class="label"><b>Intensidade</b><span id="lightValue">'+Math.round(state.intensity*100)+'%</span></div><input class="slider" id="intensity" type="range" min="0" max="1.5" step=".05" value="'+state.intensity+'"></div><div class="section"><h3>Efeito</h3><div class="segmented">'+[['static','Fixo'],['pulse','Pulso'],['rainbow','Rainbow']].map(([a,b])=>'<button data-effect="'+a+'" class="'+(state.effect===a?'active':'')+'">'+b+'</button>').join('')+'</div></div>';}
else{panel.innerHTML='<div class="section"><h3>Paredes</h3>'+swatches(['#44495b','#bcb8b4','#222835','#685379','#52675c'],'#'+wall.color.getHexString(),'wall')+'</div><div class="section"><h3>Piso</h3>'+swatches(['#656272','#937151','#bebcb9','#38363d','#66564d'],'#'+floor.color.getHexString(),'floor')+'</div><div class="section"><h3>Tapete</h3>'+swatches(['#302a43','#625966','#b1a88c','#243746','#66364b'],'#'+rug.color.getHexString(),'rug')+'</div>';}
if($('openHardware'))$('openHardware').onclick=()=>switchView(true);
panel.querySelectorAll('[data-object]').forEach(b=>b.onclick=()=>choose(b.dataset.object));
panel.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{const kind=b.parentElement.querySelector('[data-custom]').dataset.custom;changeColor(kind,b.dataset.color);renderPanel();});
panel.querySelectorAll('[data-custom]').forEach(b=>{b.oninput=()=>changeColor(b.dataset.custom,b.value);b.onchange=renderPanel;});
panel.querySelectorAll('[data-nudge]').forEach(b=>b.onclick=()=>{const [x,z]=b.dataset.nudge.split(',').map(Number);const g=objects[k];g.position.x+=x*.12;g.position.z+=z*.12;bound(g);selectedBox.update();});
panel.querySelectorAll('[data-rotate]').forEach(b=>b.onclick=()=>{objects[k].rotation.y+=Number(b.dataset.rotate)*Math.PI/12;selectedBox.update();});
panel.querySelectorAll('[data-center]').forEach(b=>b.onclick=()=>{objects[k].position.copy(initial[k].p);objects[k].rotation.y=initial[k].r;selectedBox.update();});
panel.querySelectorAll('[data-effect]').forEach(b=>b.onclick=()=>{state.effect=b.dataset.effect;renderPanel();});
panel.querySelectorAll('[data-count]').forEach(b=>b.onclick=()=>{state.monitors=Number(b.dataset.count);monitorGroup.children[1].visible=state.monitors===2;monitorGroup.children[0].position.x=state.monitors===1?0:-.75;monitorGroup.children[0].rotation.y=state.monitors===1?0:.12;renderPanel();updateTotal();});
if($('intensity'))$('intensity').oninput=e=>{state.intensity=Number(e.target.value);$('lightValue').textContent=Math.round(state.intensity*100)+'%';};
}
function changeColor(kind,c){if(kind==='rgb')setRgb(c);else if(kind==='object')mats[state.selected].color.set(c);else ({wall,floor,rug})[kind].color.set(c);}
$('tabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{state.tab=b.dataset.tab;$('tabs').querySelectorAll('button').forEach(a=>a.classList.toggle('active',a===b));renderPanel();});
$('orbit').onclick=()=>mode('orbit');$('move').onclick=()=>mode('move');$('zoomIn').onclick=()=>zoom(.82);$('zoomOut').onclick=()=>zoom(1.22);$('home').onclick=cameraReset;$('day').onclick=()=>lighting(false);$('night').onclick=()=>lighting(true);$('spin').onclick=()=>{if(state.mode!=='orbit'||hardware?.state.drag)mode('orbit');controls.autoRotate=!controls.autoRotate;controls.autoRotateSpeed=.8;$('spin').classList.toggle('active',controls.autoRotate);};
let toastTimer;function toast(s){$('toast').textContent=s;$('toast').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.display='none',2600);}
$('save').onclick=()=>{const vis=selectedBox.visible;selectedBox.visible=false;const hv=hardware?.selection.visible; if(hardware)hardware.selection.visible=false;renderer.render(hardware?.state.active?hardware.scene:scene,cam,true);if(hardware)hardware.selection.visible=hv;renderer.domElement.toBlob(blob=>{if(!blob){toast('Não foi possível exportar.');return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=hardware?.state.active?'meu-pc-3d.png':'meu-setup-3d.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);toast('Imagem exportada!');});selectedBox.visible=vis;};
$('reset').onclick=()=>{if(hardware?.state.active){hardware.reset();hardware.focusCamera();toast('Montagem restaurada.');return;}for(const [k,g] of Object.entries(objects)){g.position.copy(initial[k].p);g.rotation.y=initial[k].r;}for(const [mat,col] of initialColors)mat.color.copy(col);wall.color.set(0x44495b);floor.color.set(0x656272);rug.color.set(0x302a43);state.intensity=1;state.effect='static';state.monitors=2;monitorGroup.children[1].visible=true;monitorGroup.children[0].position.x=-.75;monitorGroup.children[0].rotation.y=.12;setRgb('#a267ff');lighting(true);cameraReset();mode('orbit');renderPanel();toast('Setup restaurado.');};
new ResizeObserver(()=>{const w=v.clientWidth,h=v.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<1.15?Math.min(60,39*1.15/(w/h)):39;cam.updateProjectionMatrix();}).observe(v);
let roomCamera=null;
let hardwareReady=false;
const hardware=createHardware({renderer,cam,controls,panel:$('panel'),toast,onFocus:(g,label,desc)=>focus(g,label,desc,false),onBudget:updateTotal,onRoomChange:(hw,cat)=>{
 const c=cat.gpu[hw.config.gpu];pc.userData.gpu=c.name;pc.userData.power=hw.power;
 // The miniature receives the selected hardware's GPU finish and memory lighting.
 miniGpu.material.color.set(c.color);miniGpu.scale.z=c.length/2.55;miniGpu.visible=miniGpuLed.visible=!hw.removed.gpu;miniBoard.visible=!hw.removed.board;miniBoard.material.color.set(cat.board[hw.config.board].color);miniRams.forEach((r,i)=>r.visible=!hw.removed.ram&&i<cat.ram[hw.config.ram].count);miniFans.forEach((r,i)=>r.visible=!hw.removed.fans&&i<cat.fans[hw.config.fans].count);
}});
hardwareReady=true;
function switchView(hw){
 cancelFocus();$('focusCard').hidden=true;
 if(hw===hardware.state.active)return;
 if(hw){roomCamera={pos:cam.position.clone(),target:controls.target.clone()};selectedBox.visible=false;controls.autoRotate=false;hardware.activate();}
 else{hardware.deactivate();controls.minDistance=4;controls.maxDistance=17;if(roomCamera){cam.position.copy(roomCamera.pos);controls.target.copy(roomCamera.target);controls.update();}else cameraReset();renderPanel();}
 $('roomMode').classList.toggle('active',!hw);$('hardwareMode').classList.toggle('active',hw);$('sceneTitle').textContent=hw?'Montagem do PC':'Meu setup';
 $('dayNight').hidden=hw;$('tabs').hidden=hw;$('roomPanelTitle').hidden=hw;
 mode('orbit');document.querySelector('aside').scrollTop=0;$('move').title=hw?'Arrastar componentes':'Mover objeto';
}
$('roomMode').onclick=()=>switchView(false);$('hardwareMode').onclick=()=>switchView(true);
renderer.domElement.addEventListener('dblclick',e=>{if(hardware.state.active)return;coords(e);if(ray.intersectObject(pc,true).length)switchView(true);});
let roomPress=null;
renderer.domElement.addEventListener('pointerdown',e=>{if(!hardware.state.active&&state.mode==='orbit')roomPress=[e.clientX,e.clientY];});
renderer.domElement.addEventListener('pointerup',e=>{if(!roomPress)return;const p=roomPress;roomPress=null;if(hardware.state.active||state.mode!=='orbit'||Math.hypot(p[0]-e.clientX,p[1]-e.clientY)>5)return;coords(e);for(const hit of ray.intersectObjects(Object.values(gearTargets),true)){let g=hit.object;let visible=true;for(let p=g;p;p=p.parent)if(!p.visible){visible=false;break;}if(!visible)continue;while(g&&!g.userData.gear)g=g.parent;if(g?.userData.gear){chooseGear(g.userData.gear);break;}}});
function snapshot(){return {version:3,gear:{models:{...gearState.models},prices:{...gearState.prices}},room:{night:state.night,rgb:state.rgb,intensity:state.intensity,effect:state.effect,monitors:state.monitors,colors:Object.fromEntries(Object.entries({...mats,wall,floor,rug,mouse:mouseMat,headset:headsetMat,pad:padMat}).map(([k,m])=>[k,'#'+m.color.getHexString()])),positions:Object.fromEntries(Object.entries(objects).map(([k,g])=>[k,[g.position.x,g.position.y,g.position.z,g.rotation.y]]))},hardware:hardware.exportData()};}
function applyProject(data){if(!data||data.version!==3||!data.room||!data.gear||!data.hardware)throw Error('Arquivo de projeto inválido');const r=data.room;
 for(const k of Object.keys(gear)){gearState.models[k]=validIndex(data.gear.models?.[k],gear[k].items);applyGear(k,false);}gearState.prices={};for(const k of Object.keys(gear))for(let i=0;i<gear[k].items.length;i++){const p=data.gear.prices?.[k+':'+i];if(typeof p==='number'&&p>=0&&p<=100000)gearState.prices[k+':'+i]=p;}
 for(const [k,m] of Object.entries({...mats,wall,floor,rug,mouse:mouseMat,headset:headsetMat,pad:padMat}))m.color.set(validColor(r.colors?.[k],'#'+m.color.getHexString()));
 for(const [k,g] of Object.entries(objects)){const a=r.positions?.[k];if(Array.isArray(a)&&a.length===4&&a.every(Number.isFinite)){g.position.set(a[0],initial[k].p.y,a[2]);g.rotation.y=T.MathUtils.euclideanModulo(a[3],Math.PI*2);bound(g);}}
 state.intensity=typeof r.intensity==='number'?T.MathUtils.clamp(r.intensity,0,1.5):1;state.effect=['static','pulse','rainbow'].includes(r.effect)?r.effect:'static';setRgb(validColor(r.rgb,'#a267ff'));lighting(r.night!==false);setMonitorCount(r.monitors===1?1:2);hardware.load(data.hardware);updateTotal();if(!hardware.state.active)renderPanel();cameraReset();}
function projectDialog(){const items=Object.keys(gear).map(k=>({label:gear[k].label,name:gearItem(k)[0]+(k==='monitors'?' × '+state.monitors:''),price:gearCost(k)}));$('projectBody').innerHTML='<div class="project-total"><span>Orçamento estimado</span><strong>'+currency(roomCost()+hardware.cost())+'</strong><p>PC '+currency(hardware.cost())+' · ambiente '+currency(roomCost())+'</p></div><div class="project-actions"><button id="saveProject" class="primary">Salvar no navegador</button><button id="copyProject">Copiar link</button><button id="exportProject">Exportar JSON</button><button id="loadProject">Importar JSON</button></div><p class="hw-note">O link contém a configuração, mas o acesso ao site continua restrito. Para outras pessoas, você pode enviar o arquivo JSON. Valores estimados, editáveis.</p><details><summary>Lista de equipamentos</summary><div class="budget-list">'+[...items,...hardware.details()].map(x=>'<div><span><b>'+x.label+'</b><small>'+x.name+'</small></span><strong>'+currency(x.price)+'</strong></div>').join('')+'</div></details><details><summary>Compatibilidade do PC</summary><p>'+ (hardware.issues().length?hardware.issues().join(' · '):'Compatibilidade básica OK')+'</p></details>';
 $('saveProject').onclick=()=>{try{localStorage.setItem('setup-studio-v3',JSON.stringify(snapshot()));$('saveProject').textContent='Projeto salvo ✓';toast('Projeto salvo neste navegador.');}catch{toast('Não foi possível salvar. Exporte o JSON.');}};
 $('copyProject').onclick=async()=>{const url=location.origin+location.pathname+'#setup='+encode(snapshot());let wrap=$('shareField');if(!wrap){wrap=document.createElement('div');wrap.id='shareField';wrap.innerHTML='<label for="shareLink">Link do projeto</label><input id="shareLink" readonly><p id="shareStatus" role="status"></p>';$('projectBody').querySelector('.project-actions').after(wrap);}const input=$('shareLink');input.value=url;input.focus();input.select();try{await navigator.clipboard.writeText(url);$('shareStatus').textContent='Link copiado!';}catch{$('shareStatus').textContent='O link está selecionado. Copie-o manualmente.';}};
 $('exportProject').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='meu-setup-v3.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);toast('Projeto exportado.');};
 $('loadProject').onclick=()=>$('importFile').click();$('projectDialog').showModal();}
 $('project').onclick=projectDialog;$('closeProject').onclick=()=>$('projectDialog').close();
 $('importFile').onchange=async e=>{try{const file=e.target.files[0];if(!file||file.size>100000)throw Error('Arquivo inválido');applyProject(JSON.parse(await file.text()));$('projectDialog').close();toast('Projeto carregado!');}catch{toast('Não foi possível carregar este projeto.');}e.target.value='';};
 $('cinema').onclick=()=>{document.body.classList.toggle('cinema');$('cinema').classList.toggle('active',document.body.classList.contains('cinema'));};
 $('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(v.requestFullscreen)await v.requestFullscreen();else document.body.classList.toggle('cinema');}catch{document.body.classList.toggle('cinema');}};
 const originalReset=$('reset').onclick;$('reset').onclick=()=>{if(!hardware.state.active){gearState.models=Object.fromEntries(Object.keys(gear).map(k=>[k,0]));gearState.prices={};Object.keys(gear).forEach(k=>applyGear(k));gearState.selected='desk';}originalReset();updateTotal();};
 lighting(true);try{const hash=location.hash;if(hash.startsWith('#setup='))applyProject(decode(hash.slice(7)));else {const saved=localStorage.getItem('setup-studio-v3');if(saved)applyProject(JSON.parse(saved));}}catch{toast('Não foi possível abrir o projeto salvo.');}
 window.addEventListener('hashchange',()=>{if(!location.hash.startsWith('#setup='))return;try{applyProject(decode(location.hash.slice(7)));if($('projectDialog').open)$('projectDialog').close();toast('Configuração do link carregada.');}catch{toast('Link de projeto inválido.');}});renderPanel();updateTotal();$('loading').remove();const clock=new T.Clock();function frame(){const t=clock.getElapsedTime();requestAnimationFrame(frame);fans.forEach((f,i)=>{if(hardware.state.power)f.rotation.z=t*(3.5+i*.23);});const color=new T.Color(state.rgb);if(state.effect==='rainbow')color.setHSL((t*.09)%1,.85,.55);rgb.color.copy(color);rgbMat.color.copy(color);rgbMat.emissive.copy(color);const pulse=state.effect==='pulse'?.55+.45*Math.sin(t*2.5):1;rgbMat.emissiveIntensity=2.2*state.intensity*pulse;rgb.intensity=(state.night?17:7)*state.intensity*pulse;tickFocus();controls.update();hardware.update(t);backWall.visible=cam.position.z>-2.7;sideWall.visible=cam.position.x>-3.2;renderer.render(hardware.state.active?hardware.scene:scene,cam);}frame();
