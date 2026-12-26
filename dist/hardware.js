import * as T from './vendor/three.module.min.js';
import {hardwarePrices,currency,safePrice,validColor} from './studio.js';

const catalog = {
 case: [{name:'Mid Tower vidro',format:['ATX','mATX'],maxGPU:3.6,color:0x202838},{name:'Compact Mini',format:['mATX'],maxGPU:2.5,color:0xe7e9ef},{name:'Full Tower Airflow',format:['ATX','mATX'],maxGPU:4.1,color:0x353840}],
 board: [{name:'B550 · AMD',socket:'AM4',ram:'DDR4',format:'ATX',color:0x263e43, watts:35},{name:'B760 · Intel',socket:'LGA1700',ram:'DDR5',format:'ATX',color:0x252a3e,watts:40},{name:'H61 · Intel',socket:'LGA1155',ram:'DDR3',format:'mATX',color:0x3b684d,watts:30},{name:'B650 · AMD',socket:'AM5',ram:'DDR5',format:'mATX',color:0x51475d,watts:40}],
 cpu: [{name:'Ryzen 5 · AM4',socket:'AM4',watts:65,color:0xb7b5ba},{name:'Core i5 · LGA1700',socket:'LGA1700',watts:125,color:0xb6c5db},{name:'Core i3 · 2ª geração',socket:'LGA1155',watts:65,color:0xbabdc9},{name:'Ryzen 7 · AM5',socket:'AM5',watts:105,color:0xe0b790}],
 gpu: [{name:'RTX 2060 Super',watts:175,length:2.55,fans:2,color:0x3a454e},{name:'RTX série 40 · 3 fans',watts:280,length:3.3,fans:3,color:0x35333e},{name:'Radeon RX · 2 fans',watts:220,length:2.75,fans:2,color:0x8a3246},{name:'GPU compacta',watts:100,length:1.95,fans:1,color:0x526d79}],
 ram: [{name:'16 GB DDR4 · 2×8',type:'DDR4',count:2,color:0x262d3f,watts:8},{name:'32 GB DDR5 · 2×16',type:'DDR5',count:2,color:0xe1e0e1,watts:10},{name:'8 GB DDR3 · 1×8',type:'DDR3',count:1,color:0x507c56,watts:5},{name:'64 GB DDR5 · 4×16',type:'DDR5',count:4,color:0x413359,watts:18}],
 drive: [{name:'SSD NVMe 1 TB',type:'NVMe',watts:7,color:0x315d50},{name:'SSD SATA 240 GB',type:'SATA',watts:4,color:0x656b78},{name:'HD SATA 2 TB',type:'SATA',watts:9,color:0x9ca4ae}],
 psu: [{name:'650 W · modular',capacity:650,color:0x272d3a},{name:'450 W · básica',capacity:450,color:0x7d8290},{name:'850 W · modular',capacity:850,color:0xe4e7ec}],
 cooler: [{name:'Air cooler torre',type:'air',watts:5,color:0x939aaa},{name:'Water cooler 240 mm',type:'water',watts:12,color:0x232c3f},{name:'Air cooler compacto',type:'stock',watts:4,color:0x657481}],
 fans: [{name:'3× ventoinhas RGB',count:3,watts:9,color:0xa267ff},{name:'2× ventoinhas RGB',count:2,watts:6,color:0x50c8eb},{name:'1× ventoinha silenciosa',count:1,watts:3,color:0xe4e5e8}]
};
const labels={case:'Gabinete',board:'Placa-mãe',cpu:'Processador',gpu:'Placa de vídeo',ram:'Memória RAM',drive:'Armazenamento',psu:'Fonte',cooler:'Refrigeração',fans:'Ventoinhas'};
const icons={case:'▥',board:'▦',cpu:'▣',gpu:'▰',ram:'▤',drive:'▧',psu:'⚡',cooler:'❄',fans:'✺'};
const keys=Object.keys(catalog);
const defaults=Object.fromEntries(keys.map(k=>[k,0]));
const personal={case:0,board:2,cpu:2,gpu:0,ram:2,drive:1,psu:0,cooler:2,fans:1};
const slots={
 case:[0,0,0],board:[-.15,2.7,-.54],cpu:[-.60,3.03,-.35],gpu:[-.1,1.65,.21],ram:[.53,3.0,-.34],drive:[.5,2.1,-.35],psu:[-.55,.64,-.08],cooler:[-.60,3.03,.02],fans:[1.64,2.57,.25]
};
const exploded={case:[0,0,-1.6],board:[-2.8,1.0,-.25],cpu:[-2.25,3.15,1.7],gpu:[-.5,-.8,2.8],ram:[2.1,2.5,1.2],drive:[2.2,-1.0,1.5],psu:[-2.6,-.4,.8],cooler:[-.4,2.5,3],fans:[2.5,1,0]};
function readSaved(){try{const x=JSON.parse(localStorage.getItem('setup-studio-hardware-v2')||'null');if(x&&keys.every(k=>Number.isInteger(x.config?.[k])&&catalog[k][x.config[k]]))return x;}catch{}return null;}

export function createHardware({renderer,cam,controls,panel,toast,onRoomChange,onFocus,onBudget}){
 const scene=new T.Scene(), parts={}, fanRotators=[];
 const metal=new T.MeshStandardMaterial({color:0x586477,metalness:.6,roughness:.43});
 const dark=new T.MeshStandardMaterial({color:0x111722,roughness:.65});
 const black=new T.MeshStandardMaterial({color:0x080c15,roughness:.54});
 const gold=new T.MeshStandardMaterial({color:0xc9a15c,metalness:.65,roughness:.4});
 const light=new T.MeshStandardMaterial({color:0xb7c2d1,metalness:.48,roughness:.45});
 const material=(c,roughness=.55)=>new T.MeshStandardMaterial({color:c,roughness,metalness:.18});
 const led=new T.MeshStandardMaterial({color:0xa267ff,emissive:0xa267ff,emissiveIntensity:1.6});
 const glass=new T.MeshPhysicalMaterial({color:0x9eb4cc,opacity:.16,transparent:true,depthWrite:false,roughness:.13,side:T.DoubleSide});
 const state={config:{...defaults},removed:{},selected:'gpu',open:true,exploded:false,power:true,drag:false,rgb:'#a267ff',active:false,prices:{}};
 const saved=readSaved();if(saved){state.config={...saved.config};state.removed=saved.removed||{};state.prices=saved.prices||{};state.rgb=/^#[0-9a-f]{6}$/i.test(saved.rgb)?saved.rgb:state.rgb;}
 const statusLight=new T.PointLight(0xa267ff,12,10);statusLight.position.set(1,3,2);scene.add(statusLight);
 scene.add(new T.HemisphereLight(0xe7ecff,0x574666,2.5));const key=new T.DirectionalLight(0xfff3e2,3.8);key.position.set(4,7,8);scene.add(key);
 const rim=new T.DirectionalLight(0x9a8aff,2.6);rim.position.set(-5,4,-4);scene.add(rim);
 const root=new T.Group();scene.add(root);
 const floor=material(0x24273a);const base=new T.Mesh(new T.CylinderGeometry(3.2,3.25,.13,48),floor);base.position.y=-.23;scene.add(base);
 const ring=new T.Mesh(new T.TorusGeometry(3.1,.018,8,48),led);ring.rotation.x=Math.PI/2;ring.position.y=-.15;scene.add(ring);
 const selection=new T.BoxHelper(new T.Group(),0xc4acff);selection.visible=false;scene.add(selection);
 let door,grab=null;
 const mbox=(g,w,h,d,x,y,z,mat)=>{const seg=renderer.software?[Math.max(1,Math.ceil(w/.36)),Math.max(1,Math.ceil(h/.36)),Math.max(1,Math.ceil(d/.36))]:[];const o=new T.Mesh(new T.BoxGeometry(w,h,d,...seg),mat);o.position.set(x,y,z);g.add(o);return o;};
 const cyl=(g,r,h,x,y,z,mat,rot=Math.PI/2)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,h,24),mat);o.position.set(x,y,z);o.rotation.x=rot;g.add(o);return o;};
 function group(g,x=0,y=0,z=0){const yG=new T.Group();yG.position.set(x,y,z);g.add(yG);return yG;}
 function fan(g,r,x,y,z,rgb=true){
  const fg=group(g,x,y,z);const torus=new T.Mesh(new T.TorusGeometry(r,.035,8,32),rgb?led:metal);fg.add(torus);
  const rotor=group(fg);cyl(rotor,r*.23,.065,0,0,.035,metal);for(let i=0;i<7;i++){const blade=group(rotor);blade.rotation.z=i*Math.PI*2/7;mbox(blade,r*.34,r*.69,.055,0,r*.49,0,dark).rotation.z=.42;}fanRotators.push(rotor);
 }
 function build(k){
  const p=group(root,...slots[k]);p.userData.part=k;parts[k]=p;const c=catalog[k][state.config[k]], mat=material(c.color);
  if(k==='case'){
   // removable glass door and steel frame, open side towards camera
   const w=c.name.includes('Compact')?3.85:c.name.includes('Full')?4.7:4.3;
   const h=c.name.includes('Compact')?4.45:c.name.includes('Full')?5.3:4.85;
   mbox(p,w,.15,1.8,0,.12,0,mat);mbox(p,w,.15,1.8,0,h,0,mat);mbox(p,w,h-.15,.10,0,h/2,-.84,mat);
   mbox(p,.13,h,1.8,-w/2,h/2,0,mat);for(const x of [-w/2,w/2])for(const z of [-.83,.83])mbox(p,.10,h,.10,x,h/2,z,mat);
   for(let i=0;i<20;i++)mbox(p,.11,.06,.68,w/2,h-.3-i*.19,-.15,metal);
   mbox(p,.6,.045,.35,w/2-.45,h+.09,.2,dark);mbox(p,.1,.05,.12,w/2-.3,h+.1,.2,led);
   door=group(p,-w/2,0,.88);const d=group(door,w/2,h/2,0);mbox(d,w-.14,h-.18,.045,0,0,0,glass);
   for(const x of [-w/2+.08,w/2-.08])mbox(d,.08,h-.1,.09,x,0,0,mat);for(const y of [-h/2+.08,h/2-.08])mbox(d,w-.1,.08,.09,0,y,0,mat);mbox(d,.07,.45,.09,w/2-.19,0,.07,metal);
  } else if(k==='board'){
   let w=c.format==='mATX'?2.25:2.65,h=c.format==='mATX'?2.20:2.75;
   mbox(p,w,h,.11,0,0,0,mat);mbox(p,.72,.72,.07,-.45,.33,.09,metal);mbox(p,.55,.55,.075,-.45,.33,.13,black);
   for(let i=0;i<4;i++){mbox(p,.085,1.42,.075,.46+i*.15,.31,.10,black);mbox(p,.025,1.42,.02,.46+i*.15,.31,.15,gold);}
   for(let i=0;i<3;i++){mbox(p,1.65,.10,.09,-.22,-.40-i*.30,.09,black);mbox(p,1.6,.022,.02,-.22,-.40-i*.30,.145,gold);}
   for(let i=0;i<12;i++){mbox(p,.12,.12,.08,-1.0+(i%4)*.24,.89-Math.floor(i/4)*.19,.09,metal);}
   for(let i=0;i<18;i++){const x=-w/2+.13+(i%6)*.13;const y=-h/2+.16+Math.floor(i/6)*.13;mbox(p,.08,.09,.065,x,y,.09,gold);}
   for(let i=0;i<12;i++){const x=-w/2+.12+i*.10;mbox(p,.025,.42+(i%4)*.17,.008,x,.36,.06,gold);}
   for(let i=0;i<4;i++)mbox(p,.38,.32,.21,-w/2+.19,.8-i*.38,.12,light);
   mbox(p,.50,.44,.18,.68,-.73,.16,dark);for(let i=0;i<6;i++)mbox(p,.44,.035,.21,.68,-.90+i*.06,.21,metal);
  } else if(k==='cpu'){
   mbox(p,.63,.63,.07,0,0,0,material(0x34594b));mbox(p,.55,.55,.09,0,0,.05,mat);
   for(let i=0;i<8;i++)for(let j=0;j<8;j++)mbox(p,.023,.023,.02,-.26+i*.074,-.26+j*.074,-.047,gold);
   mbox(p,.35,.025,.01,0,.09,.10,dark);mbox(p,.22,.025,.01,0,.03,.10,dark);
  }else if(k==='gpu'){
   const w=c.length;mbox(p,w,.43,.59,0,0,0,mat);mbox(p,w-.08,.07,.51,0,.25,0,metal);mbox(p,w-.08,.035,.02,0,.16,.305,led);
   mbox(p,w-.16,.08,.05,0,-.25,-.06,gold);mbox(p,.085,.60,.69,-w/2,.04,0,light);
   for(let i=0;i<c.fans;i++)fan(p,Math.min(.215,w/(c.fans*2.7)),-w/2+(i+.5)*w/c.fans,0,.327,true);
   for(let i=0;i<18;i++)mbox(p,.025,.11,.41,-w/2+.11+i*(w-.22)/17,.28,0,metal);
  }else if(k==='ram'){
   for(let i=0;i<c.count;i++){let x=(i-(c.count-1)/2)*.15;mbox(p,.105,1.32,.18,x,0,0,mat);mbox(p,.11,1.28,.045,x,.01,.10,led);mbox(p,.02,1.18,.025,x,-.01,-.10,gold);for(let j=0;j<6;j++)mbox(p,.03,.14,.03,x,.46-j*.17,.12,dark);}
  }else if(k==='drive'){
   if(c.type==='NVMe'){mbox(p,.76,.20,.06,0,0,0,mat);for(let i=0;i<3;i++)mbox(p,.15,.15,.055,-.20+i*.20,0,.05,dark);mbox(p,.07,.20,.025,.36,0,-.02,gold);}
   else{mbox(p,.87,.58,.16,0,0,0,mat);mbox(p,.61,.36,.012,0,0,.085,light);mbox(p,.24,.055,.07,-.19,-.28,0,gold);if(c.name.startsWith('HD'))cyl(p,.20,.02,0,0,.10,metal);}
  }else if(k==='psu'){
   mbox(p,1.53,.72,1.25,0,0,0,mat);mbox(p,1.4,.61,.04,0,0,.65,dark);fan(p,.27,0,0,.68,false);
   for(let i=0;i<7;i++)mbox(p,.023,.60,.04,-.3+i*.10,0,.72,metal);for(let i=0;i<4;i++)mbox(p,.18,.12,.065,-.58+i*.22,-.2,-.66,black);
  }else if(k==='cooler'){
   if(c.type==='water'){cyl(p,.41,.24,0,0,.07,mat);cyl(p,.32,.025,0,0,.21,led);mbox(p,.82,.25,.17,0,.65,.2,dark);for(const x of [-.25,.25]){const tube=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(x,0,.15),new T.Vector3(x*1.7,.5,.5),new T.Vector3(x,.9,.1)]),18,.06,8),dark);p.add(tube);}}
   else {let w=c.type==='stock'?.67:.76;for(let i=0;i<10;i++)mbox(p,w,.045,.55,0,-.31+i*.068,.12,mat);fan(p,w*.43,0,0,.44,c.type!=='stock');}
  }else if(k==='fans'){
   for(let i=0;i<c.count;i++){const y=(i-(c.count-1)/2)*1.05;mbox(p,.94,.94,.14,0,y,-.1,dark);fan(p,.41,0,y,.01,true);for(const x of [-.39,.39])for(const yy of [-.39,.39])cyl(p,.037,.04,x,y+yy,.04,metal);}
  }
  return p;
 }
 function rebuild(){for(const p of Object.values(parts)){root.remove(p);p.traverse(o=>{if(o.isMesh)o.geometry.dispose();});}fanRotators.length=0;for(const k of keys)build(k);updateTransforms(true);onRoomChange?.(state,catalog);}
 const spec=k=>catalog[k][state.config[k]];
 function issues(){let a=[];if(spec('cpu').socket!==spec('board').socket)a.push('Soquete do processador incompatível com a placa-mãe.');if(spec('ram').type!==spec('board').ram)a.push('Tipo de memória incompatível com a placa-mãe.');if(!spec('case').format.includes(spec('board').format))a.push('Formato da placa-mãe não cabe no gabinete.');if(spec('gpu').length>spec('case').maxGPU)a.push('Placa de vídeo excede o espaço do gabinete.');if(spec('drive').type==='NVMe'&&spec('board').socket==='LGA1155')a.push('Placa H61 genérica sem suporte NVMe nativo.');if(watts()>spec('psu').capacity)a.push('Potência estimada excede a capacidade da fonte.');const missing=keys.filter(k=>state.removed[k]&&k!=='fans');if(missing.length)a.push('Peças não instaladas: '+missing.map(k=>labels[k]).join(', ')+'.');return a;}
 function watts(){return keys.reduce((sum,k)=>sum+(state.removed[k]?0:spec(k).watts||0),0)+25;}
 function price(k){return safePrice(state.prices[k+':'+state.config[k]],hardwarePrices[k][state.config[k]]);}
 function description(k){const c=spec(k);switch(k){case 'cpu':return 'Soquete '+c.socket+' · '+c.watts+' W (consumo ilustrativo)';case 'board':return c.socket+' · '+c.ram+' · '+c.format;case 'gpu':return Math.round(c.length*10)+' cm · '+c.fans+' ventoinha(s) · '+c.watts+' W';case 'ram':return c.type+' · '+c.count+' módulo(s)';case 'case':return c.format.join(' / ')+' · GPU até '+Math.round(c.maxGPU*10)+' cm';case 'psu':return c.capacity+' W de capacidade nominal';case 'drive':return 'Interface '+c.type;case 'cooler':return 'Perfil de refrigeração '+({air:'a ar',water:'líquida',stock:'compacta'}[c.type]);default:return c.count+' ventoinha(s)';}}
 function cost(){return keys.reduce((n,k)=>n+(state.removed[k]?0:price(k)),0);}
 function persist(){try{localStorage.setItem('setup-studio-hardware-v2',JSON.stringify({config:state.config,removed:state.removed,rgb:state.rgb,prices:state.prices}));}catch{}onBudget?.();}
 function updateTransforms(immediate=false){for(const k of keys){const p=parts[k],target=new T.Vector3(...slots[k]);if(state.exploded||state.removed[k])target.add(new T.Vector3(...exploded[k]));if(grab?.k===k)continue;if(immediate)p.position.copy(target);else p.position.lerp(target,.16);p.visible=true;}if(door){door.visible=!state.exploded;door.rotation.y=T.MathUtils.lerp(door.rotation.y,state.open?-1.52:0,immediate?1:.17);}}
 function update(t){if(state.power&&issues().length)state.power=false;updateTransforms();led.color.set(state.power?state.rgb:0x3f4552);led.emissive.set(state.rgb);led.emissiveIntensity=state.power?1.8:0;statusLight.color.set(state.rgb);statusLight.intensity=state.power?15:0;for(const f of fanRotators)if(state.power)f.rotation.z=t*4.4;selection.visible=state.selected!=='case'&&state.active;const p=parts[state.selected];if(p)selection.setFromObject(p);}
 function focusCamera(){controls.target.set(0,2.35,0);cam.position.set(6.4,4.9,10.5);controls.minDistance=2;controls.maxDistance=24;controls.update();}
 function select(k){state.selected=k;renderPanel();if(state.active){onFocus?.(parts[k],labels[k],spec(k).name);if(innerWidth>800){const aside=panel.closest('aside'),opt=panel.querySelector('.hw-options');if(aside&&opt)aside.scrollTop=opt.offsetTop-aside.offsetTop-16;}}}
 function renderPanel(){
  const k=state.selected,c=spec(k),problems=issues(),power=state.power;const pct=Math.min(100,Math.round(watts()/spec('psu').capacity*100));
  panel.innerHTML=`<div class="hardware-head"><div class="hw-kicker">CONFIGURADOR DO PC</div><h2>Seu computador</h2><p>Escolha uma peça ou toque nela no modelo.</p><div class="total-line"><span>Valor do PC</span><strong id="hwCost">${currency(cost())}</strong></div></div>
  <div class="hw-actions"><button id="hwDoor" class="${state.open?'active':''}">${state.open?'◫ Fechar vidro':'◫ Abrir vidro'}</button><button id="hwExplode" class="${state.exploded?'active':''}">${state.exploded?'◈ Montar':'◈ Explodir'}</button><button id="hwPower" class="${power?'powered':''}" ${!power&&(problems.length||state.exploded)?'disabled':''}>⏻ ${power?'Ligado':'Desligado'}</button></div>
  <div class="hw-meter"><div><span>Consumo simulado</span><b>${watts()} W / ${spec('psu').capacity} W</b></div><div class="meter-track"><i style="width:${pct}%;background:${problems.length?'#e8a265':'#9bf2b8'}"></i></div><p class="${problems.length?'warning':'compatible'}">${problems.length?'⚠ '+problems.length+' ponto(s) para revisar':'✓ Compatibilidade básica OK'}</p>${problems.length?'<ul>'+problems.map(i=>'<li>'+i+'</li>').join('')+'</ul>':''}</div>
  <div class="hw-parts">${keys.map(n=>`<button data-part="${n}" class="${n===k?'active':''}"><span class="part-icon">${icons[n]}</span><span><b>${labels[n]}</b><small>${spec(n).name}</small></span>${state.removed[n]?'<em>FORA</em>':''}</button>`).join('')}</div>
  <div class="section hw-options"><h3>${labels[k]}</h3><h2 class="part-name">${c.name}</h2><p class="part-spec">${description(k)}</p><label class="price-field">Preço estimado (R$)<input id="partPrice" type="number" min="0" max="100000" step="1" value="${price(k)}"></label><div class="hw-choice">${catalog[k].map((p,i)=>`<button data-model="${i}" class="${state.config[k]===i?'active':''}"><span>${p.name}<small>${currency(safePrice(state.prices[k+':'+i],hardwarePrices[k][i]))}</small></span>${state.config[k]===i?'<b>✓</b>':''}</button>`).join('')}</div>
  ${k!=='case'?'<button class="wide" id="hwInstall">'+(state.removed[k]?'Instalar peça':'Remover peça')+'</button>':''}
  <button id="hwAll" class="wide">Ver todas as peças</button><div class="label hw-rgb"><b>Cor RGB</b><input type="color" id="hwColor" aria-label="Cor RGB do PC" value="${state.rgb}"></div></div>
  <button class="wide" id="hwPreset">Carregar preset inspirado no seu PC</button><button class="wide" id="hwDefault">Restaurar montagem padrão</button><p class="hw-note">Catálogo e potência ilustrativos. A compatibilidade é uma simulação simplificada, não uma validação para compra.</p>`;
  panel.querySelector('#partPrice').onchange=e=>{state.prices[k+':'+state.config[k]]=safePrice(Number(e.target.value),price(k));persist();renderPanel();};
  panel.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>select(b.dataset.part));panel.querySelectorAll('[data-model]').forEach(b=>b.onclick=()=>{state.config[k]=+b.dataset.model;state.removed[k]=false;rebuild();if(issues().length)state.power=false;persist();select(k);});
  panel.querySelector('#hwAll').onclick=()=>panel.querySelector('.hw-parts').scrollIntoView({block:'start',behavior:'smooth'});
  panel.querySelector('#hwDoor').onclick=()=>{state.open=!state.open;if(!state.open)state.exploded=false;renderPanel();};
  panel.querySelector('#hwExplode').onclick=()=>{state.exploded=!state.exploded;state.open=state.exploded||state.open;if(state.exploded){state.power=false;controls.target.set(0,2.7,0);cam.position.set(9,6.5,14.5);}else focusCamera();controls.update();renderPanel();};
  panel.querySelector('#hwPower').onclick=()=>{if(state.power){state.power=false;}else if(!issues().length&&!state.exploded){state.power=true;}else if(state.exploded){toast('Monte o PC antes de ligar.');}renderPanel();onRoomChange?.(state,catalog);};
  if(panel.querySelector('#hwInstall'))panel.querySelector('#hwInstall').onclick=()=>{state.exploded=false;state.removed[k]=!state.removed[k];state.open=true;if(state.removed[k])state.power=false;persist();renderPanel();onRoomChange?.(state,catalog);};
  panel.querySelector('#hwColor').oninput=e=>{state.rgb=e.target.value;persist();onRoomChange?.(state,catalog);};
  panel.querySelector('#hwPreset').onclick=()=>{state.config={...personal};state.removed={};state.power=true;state.exploded=false;rebuild();persist();renderPanel();toast('Preset inspirado no seu PC carregado.');};
  panel.querySelector('#hwDefault').onclick=()=>{state.config={...defaults};state.removed={};state.prices={};state.power=true;state.open=true;state.exploded=false;state.rgb='#a267ff';rebuild();persist();renderPanel();};
 }
 const ray=new T.Raycaster(),cursor=new T.Vector2(),plane=new T.Plane(),tmp=new T.Vector3(),offset=new T.Vector3();
 function pointer(e){let r=renderer.domElement.getBoundingClientRect();cursor.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(cursor,cam);}
 function partHit(){for(const h of ray.intersectObjects(Object.values(parts),true)){let p=h.object;while(p&&!p.userData.part)p=p.parent;if(p&&p.userData.part!=='case')return p.userData.part;}return null;}
 let clickStart=null;
 function down(e){if(!state.active)return;if(!state.drag){clickStart={x:e.clientX,y:e.clientY};return;}pointer(e);const k=partHit();if(!k)return;state.selected=k;state.open=true;state.power=false;state.exploded=false;state.removed[k]=true;const p=parts[k];plane.setFromNormalAndCoplanarPoint(cam.getWorldDirection(new T.Vector3()),p.position);if(ray.ray.intersectPlane(plane,tmp)){offset.copy(p.position).sub(tmp);grab={k};renderer.domElement.setPointerCapture(e.pointerId);renderPanel();}}
 function move(e){if(!grab)return;pointer(e);if(ray.ray.intersectPlane(plane,tmp))parts[grab.k].position.copy(tmp).add(offset);}
 function up(e){if(!grab){if(state.active&&!state.drag&&clickStart&&e&&Math.hypot(e.clientX-clickStart.x,e.clientY-clickStart.y)<6){pointer(e);const k=partHit();if(k)select(k);}clickStart=null;return;}const k=grab.k;const near=parts[k].position.distanceTo(new T.Vector3(...slots[k]))<1.35;state.removed[k]=!near;grab=null;persist();renderPanel();onRoomChange?.(state,catalog);toast(near?labels[k]+' encaixada.':labels[k]+' removida.');}
 renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',up);
 renderer.domElement.addEventListener('dblclick',e=>{if(!state.active)return;pointer(e);const k=partHit();if(k)select(k);});
 function activate(){state.active=true;state.drag=false;controls.enabled=true;focusCamera();renderPanel();}
 function deactivate(){state.active=false;state.drag=false;grab=null;controls.enabled=true;selection.visible=false;}
 function toggleDrag(s){state.drag=s;controls.enabled=!s;}
 rebuild();if(issues().length)state.power=false;
 function load(data){if(!data||typeof data!=='object')return;for(const k of keys){if(Number.isInteger(data.config?.[k])&&catalog[k][data.config[k]])state.config[k]=data.config[k];}state.removed=Object.fromEntries(keys.filter(k=>k!=='case'&&data.removed?.[k]===true).map(k=>[k,true]));state.prices={};for(const k of keys)for(let i=0;i<catalog[k].length;i++){const p=data.prices?.[k+':'+i];if(typeof p==='number'&&p>=0&&p<=100000)state.prices[k+':'+i]=p;}state.rgb=validColor(data.rgb,state.rgb);state.exploded=false;state.open=true;state.power=false;rebuild();state.power=!issues().length;persist();if(state.active)renderPanel();}
 return {scene,state,selection,activate,cost,issues,spec,select,load,exportData:()=>({config:{...state.config},removed:{...state.removed},rgb:state.rgb,prices:{...state.prices}}),details:()=>keys.filter(k=>!state.removed[k]).map(k=>({label:labels[k],name:spec(k).name,price:price(k)})),onFocus,deactivate,focusCamera,update,renderPanel,toggleDrag,reset(){state.config={...defaults};state.removed={};state.prices={};state.rgb='#a267ff';state.power=true;state.exploded=false;state.open=true;rebuild();persist();renderPanel();},setColor(c){state.rgb=c;persist();}};
}
