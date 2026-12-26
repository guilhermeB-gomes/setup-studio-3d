// Representative models and editable planning estimates, not live retail offers.
export const gear={
 desk:{label:'Mesa',icon:'▰',items:[['Mesa retangular 160 cm','Estrutura metálica · tampo em madeira',650,'#34303e'],['Mesa industrial em L','Área lateral para trabalho e acessórios',950,'#815c42'],['Mesa minimalista branca','Tampo claro e estrutura independente',550,'#e2e0d8']]},
 chair:{label:'Cadeira',icon:'♙',items:[['Cadeira gamer reclinável','Encosto alto, apoio de braços e base giratória',899,'#323640'],['Cadeira ergonômica','Encosto em tela, suporte lombar e assento escuro',1199,'#222b30'],['Cadeira gamer clara','Estofado cinza-claro e acabamento contrastante',799,'#d4d6db']]},
 monitors:{label:'Monitores',icon:'▣',items:[['Monitor Full HD 24″','1920 × 1080 · 144 Hz (perfil ilustrativo)',799,'#1d2028'],['Monitor QHD 27″','2560 × 1440 · 165 Hz (perfil ilustrativo)',1399,'#252936'],['Monitor ultrawide 34″','3440 × 1440 · tela panorâmica',1899,'#343b49']]},
 keyboard:{label:'Teclado',icon:'⌨',items:[['Mecânico TKL','Layout compacto · iluminação RGB',239,'#272936'],['Mecânico 60%','Mais espaço para o mouse',199,'#e1e1df'],['Teclado full-size','Teclado numérico e teclas de função',349,'#303943']]},
 mouse:{label:'Mouse',icon:'◔',items:[['Mouse gamer RGB','Sensor óptico · com fio',119,'#272936'],['Mouse leve sem fio','Formato compacto e acabamento branco',249,'#dcdde3'],['Mouse ergonômico','Formato maior para conforto',159,'#384340']]},
 headset:{label:'Headset',icon:'♫',items:[['Headset gamer','Arco ajustável e microfone',189,'#272936'],['Headset branco','Conchas claras · design fechado',229,'#d8dce4'],['Headset wireless','Conchas grandes · sem cabo',399,'#42495d']]},
 pad:{label:'Mousepad',icon:'▱',items:[['Mousepad XL','Superfície de tecido',79,'#090b12'],['Mousepad RGB','Contorno iluminado',129,'#292333'],['Mousepad compacto','Superfície de tecido cinza',49,'#454951']]},
 decor:{label:'Decoração',icon:'✿',items:[['Prateleiras e plantas','Livros, pôster e luzes decorativas',250,'#547956'],['Estilo minimalista','Menos acessórios e luzes',120,'#607867'],['Estilo neon','Luzes decorativas e prateleiras',390,'#7b5f9e']]}
};
export const hardwarePrices={case:[350,270,650],board:[720,950,200,1150],cpu:[650,1250,100,1900],gpu:[950,2800,1800,500],ram:[300,550,110,1080],drive:[360,125,300],psu:[360,220,650],cooler:[140,400,60],fans:[120,90,45]};
export const currency=v=>Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export const validColor=(v,f)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:f;
export const validIndex=(v,items)=>Number.isInteger(v)&&v>=0&&v<items.length?v:0;
export const safePrice=(v,f)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100000?v:f;
export function encode(data){return btoa(Array.from(new TextEncoder().encode(JSON.stringify(data)),b=>String.fromCharCode(b)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
export function decode(text){if(text.length>30000)throw Error('Configuração grande demais');return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))))}
