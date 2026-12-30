{
// ---------- Utilidades
const $ = s => document.querySelector(s);
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone = x => x==null ? x : JSON.parse(JSON.stringify(x));
const num = v => { const n=parseFloat(String(v??'').replace(',','.')); return Number.isFinite(n)?n:null; };
const nf = (n,d=0) => Number(n).toLocaleString('es-MX',{minimumFractionDigits:d,maximumFractionDigits:d});
const n1 = n => nf(Math.round(n*10)/10, Math.round(n*10)%10?1:0);
const DIAS=['L','M','M','J','V','S','D'], DIASL=['lunes','martes','miércoles','jueves','viernes','sábado','domingo'];
const fecha = (d,o={weekday:'long',day:'numeric',month:'long'}) => fromIso(d).toLocaleDateString('es-MX',o);
const corta = d => fecha(d,{day:'numeric',month:'short'}).replace('.','');
const signo = (n,u='') => (n>0?'+':n<0?'−':'')+n1(Math.abs(n))+u;
const hoy = () => iso(new Date());
const I = {
  men:'<path d="M6 12h12"/>',
  ck:'<path d="M5 12.500l4.500 4.500L19 7.500"/>', izq:'<path d="M15 5l-7 7 7 7"/>', der:'<path d="M9 5l7 7-7 7"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>',
  hoy:'<rect x="4" y="5" width="16" height="15" rx="2.500"/><path d="M8 3v4m8-4v4M8.500 13.500l2.500 2.500 4.500-5"/>',
  ent:'<path d="M2 12h20M6 7v10M9.500 5v14M14.500 5v14M18 7v10"/>', com:'<path d="M7 3v7a2.500 2.500 0 0 1-5 0V3m2.500 0v18M17 21v-7m0 0c-2.500 0-3-2-3-5s1-6 3-6 3 3 3 6-.5 5-3 5z"/>',
  pro:'<path d="M4 4v16h16M8 9l4 5 3-2.500 5 5"/>', coa:'<path d="M4 5h16v11H10l-4 4v-4H4z"/>', pau:'<path d="M9 6v12M15 6v12"/>', pla:'<path d="M8 5.500v13l10-6.500z"/>'
};
const ic = (k,c='') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const media = matchMedia('(prefers-reduced-motion:reduce)');

// ---------- Estado de pantalla (no son los datos de la persona)
const VISTAS=[['hoy','Hoy','hoy'],['entreno','Entreno','ent'],['comida','Comida','com'],['progreso','Progreso','pro'],['coach','Coach','coa']];
let ui = {v:'hoy', d:null, paso:0, draft:null, err:'', metric:'w', rango:90, fz:null, sid:null, abre:null, chat:'', dlg:null, timer:null, lista:false, sub:'pesas', modo:null, fil:'todo'};
let solAnt = {};
let P = null, sample = null, pidiendo = null, cargando = false, nota = '';
const D = () => ui.d || hoy();
const dias = () => Store.dias();
const T = (d=D()) => targets(P,d);
const unidad = () => P.lu;
const guardaP = q => { P=q; Store.set('perfil','p',q); };

// ---------- Ayudas de entrenamiento y cardio
const conPeso = e => e.w!=='seg'&&!(e.w==='pc'&&!e.inc);
const esfuerzo = (e,rir) => e.x?'a máxima velocidad':e.m?'con paso firme':e.w==='seg'?'':rir+' en reserva';
const rxTxt = (x,e,n) => [n+' series de '+x.lo+' a '+x.hi+' '+({s:'segundos',m:'metros',reps:'reps'}[medida(e)]),esfuerzo(e,x.rir)].filter(Boolean).join(', ');
const transcurrido = s => { const f=s.fin&&s.done?s.fin:Date.now(); return Math.max(0,Math.round((f-s.ini-(s.par||0)-(s.pd?f-s.pd:0))/1000)); };
const duracion = s => s.dur||(s.fin?transcurrido(s):0);
const reloj = x => { const h=Math.floor(x/3600), m=Math.floor(x/60)%60, q=pad(Math.floor(x%60)); return h?h+':'+pad(m)+':'+q:m+':'+q; };
const enEj = s => transcurrido(s)-(s.cal||0)-sum(Object.values(s.ex),x=>x.d||0);
// minutos hechos y planeados por día de la semana de d
function metaSem(d) {
  const lun=addDays(d,-((fromIso(d).getDay()+6)%7)), ds=dias(); let plan=0, hechas=0;
  const l=[...Array(7)].map((_,i)=>{ const x=addDays(lun,i), z=ds[x]||{}, tr=x>=P.start&&isTrain(P,x), cx=x>=P.start?cardio(x):null, hs=!!(z.ses&&z.ses.done), hc=(z.car||[]).length>0; plan+=(tr?1:0)+(cx?1:0); hechas+=(hs?1:0)+(hc?1:0);
    return {x,plan:(tr?P.mins:0)+(cx?cx.min:0),min:(hs?Math.round(duracion(z.ses)/60)||P.mins:0)+sum(z.car||[],c=>c.min||0)}; });
  return {l,plan,hechas,pct:plan?Math.min(100,Math.round(hechas/plan*100)):0};
}
const serieTxt = (z,e,u,de) => { const w=de?conv(z.w,de,u):z.w, r=z.r+(medida(e)==='reps'?'':' '+medida(e)); return conPeso(e)&&w?nf(w,w%1?1:0)+' '+u+' × '+r:r; };
const cardio = d => cardioDe(P,d);
const carHoy = (d=D()) => Store.dia(d).car||[];

// ---------- Tareas del día
function comidas(d=D()) {
  const m=Store.dia(d).meals||{};
  return dayMenu(P,d,m).map(x=>{ const s=m[x.key]||{}; return {...x,e:s.e||0,otro:s.o||null,...(s.e===1&&s.k!=null?{k:s.k,p:s.p,c:s.c,f:s.f}:{})}; });
}
function consumido(d=D()) {
  const t={k:0,p:0,c:0,f:0}; comidas(d).filter(x=>x.e===1).forEach(x=>{for(const k in t)t[k]+=x[k]||0;});
  (Store.dia(d).extra||[]).forEach(x=>{for(const k in t)t[k]+=x[k]||0;}); return t;
}
const sesN = s => s.id==='Z'?s.n||SES.Z.n:SES[s.id].n;
const sesHoy = (d=D()) => Store.dia(d).ses||null;
const tocaEnt = (d=D()) => isTrain(P,d)||!!sesHoy(d);
const sidHoy = (d=D()) => sesHoy(d)?sesHoy(d).id : ui.sid||nextSession(P,dias(),d);
function tareas(d=D()) {
  const x=Store.dia(d), t=T(d), l=[];
  l.push({id:'peso',n:'Pesarte',c:'whi',h:6.5,alto:52,ok:x.w>0,s:x.w>0?n1(x.w)+' kg'+(x.bf?', '+n1(x.bf)+'% grasa':''):'En ayunas, después del baño'});
  comidas(d).forEach((m,i)=>l.push({id:'m-'+m.key,m,n:m.label,c:'yel',h:m.hour,alto:78-i*2,ok:m.e===1||m.e===2,s:m.e===2?'La saltaste':m.otro||(m.none?'Comida libre: '+Math.round(m.k)+' kcal':m.r.n)}));
  if (tocaEnt(d)) { const s=sesHoy(d), q=session(P,sidHoy(d),d); l.push({id:'ent',n:'Entreno',c:'red',h:{am:7,md:13,pm:19}[P.hora],alto:100,ok:!!(s&&s.done),s:s&&s.done?sesN(s)+', terminado':(s?sesN(s):q.n)+(s?', en curso':', '+q.l.length+' ejercicios')}); }
  const cx=cardio(d), cl=x.car||[]; if (cx||cl.length) l.push({id:'car',n:'Cardio',c:'ste',h:tocaEnt(d)?{am:7.5,md:13.5,pm:19.5}[P.hora]:{am:7,md:13,pm:18}[P.hora],alto:88,ok:cl.length>0,s:cl.length?cl.map(z=>modoN(z)+' '+z.min+' min').join(', '):cx.n+', '+cx.min+' min'+(cx.post?' después de las pesas':'')});
  l.push({id:'pasos',n:'Pasos',c:'gre',h:21,alto:62,ok:(x.steps||0)>=t.pasos,s:x.steps?nf(x.steps)+' de '+nf(t.pasos):'Meta de '+nf(t.pasos)});
  return l.sort((a,b)=>a.h-b.h);
}
const modoN = z => z.t==='cir'?'Circuito':(MODOS.find(m=>m.id===z.m)||{n:'Cardio'}).n;

// ---------- Hoy
const navDia = max => { const d=D(); return `<div class="top"><button class="ic" id="d-ant" data-a="dia" data-n="-1" aria-label="Día anterior" ${d<=P.start?'disabled style="opacity:.35"':''}>${ic('izq')}</button><span>${d===hoy()?'Hoy, ':''}${fecha(d)}</span><button class="ic" id="d-sig" data-a="dia" data-n="1" aria-label="Día siguiente" ${d>=addDays(hoy(),max)?'disabled style="opacity:.35"':''}>${ic('der')}</button></div>`; };
const CHEV = ic('der');
function vHoy() {
  const d=D(), l=tareas(d), t=T(d), c=consumido(d), faltan=l.filter(x=>!x.ok), h=d===hoy()?new Date().getHours()+new Date().getMinutes()/60:0, s=sesHoy(d), viva=s&&!s.done;
  const sig=viva?l.find(x=>x.id==='ent'):faltan.find(x=>x.h>=h-3)||faltan[0], ent=tocaEnt(d), cx=cardio(d), et=etapa(P,d), listas=l.length-faltan.length, ms=metaSem(d), mx=Math.max(1,...ms.l.map(x=>Math.max(x.min,x.plan)));
  let k='';
  if (!sig) k=`<p>Todo listo</p><h2>Cumpliste el día completo</h2><p>Dormir 7 horas o más también cuida tu músculo.</p>`;
  else {
    const z=viva?[sesN(s),'',`<button class="b" id="s-1" data-a="empezar">Continuar</button>`]:{peso:['Pésate antes de desayunar','Anota también grasa y músculo si tu báscula los da.',`<button class="b" id="s-1" data-a="dlg" data-n="peso">Registrar peso</button>`],
      pasos:['Cierra tus pasos',sig.s+'. Una caminata de 20 minutos suma unos 2,000.',`<button class="b" id="s-1" data-a="dlg" data-n="pasos">Registrar pasos</button>`],
      car:[cx?cx.n:'Cardio',cx?(cx.m?cx.m.n+'. ':'')+cx.txt:'',`<button class="b" id="s-1" data-a="vercardio">Ver cardio</button>`],
      ent:[ent?SES[sidHoy(d)].n:'',`${et.n}, ${et.desc?'semana de descarga':'semana '+(et.w+1)+' de '+et.sem}. `+durTxt(d),`<button class="b" id="s-1" data-a="empezar">Empezar rutina</button><button class="b t" id="s-2" data-a="verpesas">Ver ejercicios</button>`]}[sig.id]
      ||[sig.m.none?sig.n:sig.m.r.n,sig.n+' de '+Math.round(sig.m.k)+' kcal con '+Math.round(sig.m.p)+' g de proteína.',`<button class="b" id="s-1" data-a="comi" data-k="${sig.m.key}">Ya lo comí</button>${sig.m.none?'':`<button class="b t" id="s-2" data-a="dlg" data-n="receta" data-x="${sig.m.key}">Ver receta</button>`}<button class="b t" id="s-3" data-a="saltarc" data-k="${sig.m.key}">Saltar</button>`];
    k=`<p>${viva?`Rutina en curso, <span class="num" data-live="ses">${reloj(transcurrido(s))}</span>`:d===hoy()?'Lo que sigue':'Quedó pendiente'}</p><h2>${esc(z[0])}</h2>${z[1]?`<p style="margin-top:6px">${esc(z[1])}</p>`:''}<div class="fila no">${z[2]}</div>`;
  }
  return `<div class="hero"><div class="w"><div class="sal"><h1>${d===hoy()?'Hola'+(P.nombre?', '+esc(P.nombre):''):cap(DIASL[(fromIso(d).getDay()+6)%7])}</h1><button class="ava" id="ava" data-a="ajustes" aria-label="Ajustes">${esc((P.nombre||'').slice(0,1).toUpperCase())}</button></div>${navDia(0)}</div></div>
  <div class="w"><div class="tiles"><div>
    <button class="tile alto" id="ti-dia" data-a="ira" data-x="tudia"><span class="tt">Tu día${CHEV}</span><span class="cen">${listas} de ${l.length} listos</span><i class="sol" data-sol="dia" data-p="${listas/l.length}"></i></button>
    <button class="tile" id="ti-kcal" data-a="ver" data-v="comida"><span class="tt">Calorías${CHEV}</span><span class="v num">${nf(c.k)} <small>de ${nf(t.k)}</small></span></button></div><div>
    ${vAgua(d)}
    <button class="tile alto" id="ti-sem" data-a="ver" data-v="entreno"><span class="tt">Meta semanal${CHEV}</span><span class="abajo"><span><span class="v num">${ms.pct}%</span><br><small class="m">${ms.hechas} de ${ms.plan} sesiones</small></span><span class="mini" aria-hidden="true">${ms.l.map(x=>`<i class="${x.min?'':'no'}" style="height:${Math.max(7,(x.min||x.plan)/mx*38)}px"></i>`).join('')}</span></span></button></div></div>
  <div class="sig">${k}</div>
  ${avisos(d)}
  <section class="azul" id="tudia" aria-label="Lista del día"><div class="h"><h2>Tu día</h2><button class="b t" id="add-ex" data-a="dlg" data-n="otra">Agregar comida</button></div><ul class="lista">${l.map(x=>`<li class="${x.ok?'ya':''}"><button class="ck" id="c-${x.id}" data-a="tarea" data-id="${x.id}" aria-pressed="${x.ok}" aria-label="${esc(x.n)}"><i>${ic('ck')}</i></button><button class="x" id="x-${x.id}" data-a="disco" data-id="${x.id}"><small>${esc(x.n)}</small><b>${esc(x.s)}</b></button></li>`).join('')}</ul></section></div>`;
}
// ---------- Agua: metas de bebidas al día de las National Academies (EUA), redondeadas
const metaBase = () => P.sex==='h'?3000:2250;
const metaAgua = () => P.agua||metaBase();
const lts = ml => nf(ml/1000,ml%1000?(ml%100?2:1):0);
const vAgua = d => { const v=Store.dia(d).agua||0, m=metaAgua(); return `<div class="tile agua" id="agua" role="group" aria-label="Agua"><i class="nivel" data-sol="agua" data-p="${Math.min(1,v/m)}"></i><button class="x" id="ag-v" data-a="dlg" data-n="agua"><span class="tt">${v>=m?'Agua lista':'Agua'}${CHEV}</span><span class="v num">${lts(v)} <small>de ${lts(m)} L</small></span></button><div class="bs"><button class="ic" id="ag-m" data-a="agua" data-n="-250" aria-label="Quitar 250 ml" ${v?'':'disabled'}>${ic('men')}</button><button class="b g" id="ag-1" data-a="agua" data-n="250">+250 ml</button></div></div>`; };
const durTxt = d => { const q=session(P,sidHoy(d),d); return q.l.length+' ejercicios, unos '+q.min+' minutos con calentamiento.'; };
const energia = (c,t) => `<div class="pan num">${[['k','Calorías',''],['p','Proteína',' g'],['c','Carbos',' g'],['f','Grasa',' g']].map(([k,n,u])=>`<div><small class="m">${n}</small><b>${nf(c[k])}</b><small class="m">de ${nf(t[k])}${u}</small><div class="pista"><i style="width:${Math.min(100,c[k]/t[k]*100)}%"></i></div></div>`).join('')}</div>`;
function avisos(d) {
  if (d!==hoy()) return ''; let o='';
  if (medDue(dias(),d)) o+=`<section><div class="av"><h3>${medDays(dias()).length?'Toca tomar medidas':'Toma tus medidas iniciales'}</h3><p>Con una cinta, cada dos semanas. Muestran lo que la báscula esconde.</p><div class="fila no"><button class="b" id="av-med" data-a="dlg" data-n="medidas">Anotar medidas</button></div></div></section>`;
  if (reviewDue(P,d)) { const r=review(P,dias(),d); o+=`<section><div class="av"><h3>Tu revisión semanal está lista</h3><p>${esc(r.tit)}.</p><div class="fila no"><button class="b" id="av-rev" data-a="dlg" data-n="revision">Ver revisión</button></div></div></section>`; }
  const z=periodo(0), z1=periodo(1), av=(id,k,t,p)=>`<section><div class="av"><h3>${t}</h3><p>${p}</p><div class="fila no"><button class="b" id="${id}" data-a="irsuper" data-k="${k}">Ver lista del súper</button></div></div></section>`, got=k=>Object.keys(gotDe(k)), dos=got(z.b.d).some(x=>x.endsWith(':2'));
  if (z.corte&&d>=addDays(z.corte,-1)&&d<=addDays(z.corte,1)&&!dos) o+=av('av-dos',0,'Toca la segunda compra','Lo fresco para el resto de tu quincena, desde el '+corta(z.corte)+'.');
  if (z.n<=2&&!got(z1.b.d).length) o+=av('av-sup',1,'Toca hacer el súper','Tu siguiente quincena empieza el '+corta(z1.b.d)+'.');
  if (tocaResp(d)) o+=`<section><div class="av"><h3>Guarda un respaldo</h3><p>${ultResp()?'El último es del '+corta(ultResp())+'.':'Tus registros viven solo en este teléfono.'} Es un archivo con todo, por si lo pierdes o lo cambias.</p><div class="fila no"><button class="b" id="av-resp" data-a="respalda">Guardar respaldo</button><button class="b t" id="av-luego" data-a="respluego">Más tarde</button></div></div></section>`;
  return o;
}

// arriba de cualquier pantalla mientras el teléfono no deje guardar
const vFalla = () => `<div class="w"><section class="falla" id="falla" role="alert"><h3>Tus cambios no se están guardando</h3><p>Casi siempre es porque el teléfono se quedó sin espacio. Guarda un respaldo antes de cerrar la app, libera espacio y reintenta.</p><div class="fila no"><button class="b" id="fa-resp" data-a="respalda">Guardar respaldo</button><button class="b g" id="fa-re" data-a="reintenta">Reintentar</button></div></section></div>`;

// ---------- Entreno
const segm = () => `<div class="seg2" role="group" aria-label="Pesas o cardio">${[['pesas','Pesas'],['cardio','Cardio']].map(([v,n])=>`<button id="sub-${v}" data-a="sub" data-v="${v}" aria-pressed="${ui.sub===v}">${n}</button>`).join('')}</div>`;
function vEtapas(d) {
  const et=etapa(P,d), n=ETAPAS[(et.i+1)%3];
  return `<section class="azul"><div class="h"><h2>${et.n}</h2><small class="m">semana ${et.w+1} de ${et.sem}</small></div><div class="etapas" role="img" aria-label="Etapa ${et.i+1} de 3, semana ${et.w+1} de ${et.sem}">${ETAPAS.map((e,i)=>`<div style="flex:${e.sem}"><div>${[...Array(e.sem)].map((_,w)=>`<i class="${i<et.i||i===et.i&&w<et.w?'pas':i===et.i&&w===et.w?'act':''}"></i>`).join('')}</div><small class="${i===et.i?'':'m'}">${e.n}</small></div>`).join('')}</div><p style="margin-top:12px">${et.desc?'Semana de descarga: menos series y menos peso. No la brinques; es cuando tu cuerpo aprovecha lo anterior.':et.d}</p><p class="m s" style="margin-top:6px">Sigue ${n.n.toLowerCase()} en ${et.sem-et.w} ${et.sem-et.w>1?'semanas':'semana'}.</p>${mezclaZ(d)}</section>`;
}
// cuántas sesiones de la semana fueron de la etapa y cuántas del entrenador
function mezclaZ(d) {
  const lun=addDays(d,-((fromIso(d).getDay()+6)%7)), l=[...Array(7)].map((_,i)=>(dias()[addDays(lun,i)]||{}).ses).filter(s=>s&&s.done), z=l.filter(s=>s.id==='Z').length, e=l.length-z;
  return z?`<p class="s" style="margin-top:10px">Esta semana: ${e} de tu etapa y ${z} con tu entrenador.${e<2?' Procura al menos dos de tu etapa por semana para que tus pesos sigan subiendo.':''}</p>`:'';
}
function vSemana(d) {
  const lun=addDays(hoy(),-((fromIso(hoy()).getDay()+6)%7)), ds=dias(), lista=SPLIT[P.days.length]; let sh=sesHoy(hoy()), k=lista.indexOf(sh&&sh.id!=='Z'?sh.id:nextSession(P,ds,hoy()));
  const ms=metaSem(d), mx=Math.max(30,...ms.l.map(x=>Math.max(x.min,x.plan)));
  return `<section><div class="h"><h2>Meta semanal</h2><small>${corta(ms.l[0].x)} al ${corta(ms.l[6].x)}</small></div><div class="caps num" role="img" aria-label="Minutos por día: ${ms.l.map((x,i)=>DIASL[i]+' '+x.min).join(', ')}">${ms.l.map((x,i)=>`<div><small>${x.min||''}</small><div class="co">${x.plan?`<i style="height:max(100%*${x.plan/mx},38px)"></i>`:'<i style="height:38px"></i>'}${x.min?`<i class="si" style="height:max(100%*${x.min/mx},38px)"></i>`:''}</div><span class="${x.x===hoy()?'hoy':''}">${cap(DIASL[i].slice(0,3))}</span></div>`).join('')}</div><p class="s m" style="margin-top:12px">Minutos de pesas y cardio. En gris, lo planeado.</p>
  <ul class="lista" style="margin-top:6px">${[...Array(7)].map((_,i)=>{ const x=addDays(lun,i), z=ds[x]||{}, tr=isTrain(P,x), cx=x>=P.start?cardio(x):null, hs=z.ses&&z.ses.done, hc=(z.car||[]).length; let t='';
    if (hs) t=sesN(z.ses); else if (x>=hoy()&&tr) t=SES[lista[k%lista.length]].n; else if (tr&&x>=P.start) t='Sin pesas'; if (x>=hoy()&&(tr||hs)&&!(z.ses&&z.ses.id==='Z')) k++;
    const c=hc?z.car.map(q=>modoN(q)+' '+q.min+' min').join(', '):cx?(x<hoy()?'Sin cardio':cx.n+(cx.m?', '+cx.m.n.toLowerCase():'')+', '+cx.min+' min'):'';
    return `<li class="${hs||hc?'hec':''}"><b class="ds ${x===hoy()?'hoy':''}">${cap(DIASL[i].slice(0,3))}</b><div class="x"><b>${esc(t||(c?cap(c):'Descanso'))}</b>${t&&c?`<small>${esc(c)}</small>`:''}</div>${(hs||hc)&&(hs||!tr)&&(hc||!cx)?`<span class="ok" aria-label="Hecho">${ic('ck')}</span>`:''}</li>`; }).join('')}</ul></section>`;
}
function vRecientes() {
  const ds=dias(), l=Object.keys(ds).sort().reverse().flatMap(d=>[...(ds[d].ses&&ds[d].ses.done?[{d,t:'pesas',n:sesN(ds[d].ses),s:duracion(ds[d].ses)}]:[]),...(ds[d].car||[]).map(c=>({d,t:'cardio',n:modoN(c),s:c.min*60,x:(c.km?nf(c.km,2)+' km a '+ritmoTxt(c):'')}))]), f=l.filter(x=>ui.fil==='todo'||x.t===ui.fil).slice(0,ui.mas?60:4);
  return l.length?`<section class="azul"><div class="h"><h2>Actividad reciente</h2>${l.length>4?`<button class="b t" id="ver-mas" data-a="mas">${ui.mas?'Ver menos':'Ver todo'}</button>`:''}</div><div class="chips">${[['todo','Todo'],['pesas','Pesas'],['cardio','Cardio']].map(([v,n])=>`<button id="fi-${v}" data-a="fil" data-v="${v}" aria-pressed="${ui.fil===v}">${n}</button>`).join('')}</div><ul class="lista" style="margin-top:12px">${f.map(x=>`<li><button class="x" data-a="iradia" data-d="${x.d}"><small>${cap(fecha(x.d))}</small><b>${esc(x.n)}</b><small class="num">${x.s?reloj(x.s).replace(/^(\d+):\d\d$/,'$1 min').replace(/^(\d+):(\d\d):\d\d$/,'$1 h $2 min'):'Sin tiempo'}${x.x?', '+x.x:''}</small></button></li>`).join('')||'<li class="m">Nada por aquí todavía.</li>'}</ul></section>`:'';
}
function vEntreno() {
  if (ui.sub==='cardio') return vCardio();
  const d=D(), s=sesHoy(d), sid=sidHoy(d), q=session(P,sid,d), u=s?s.u:unidad();
  if (s&&s.done) return resumen(d,s);
  const cab=`<div class="hero"><div class="w">${navDia(0)}<h1>${esc(s?sesN(s):SES[sid].n)}</h1><p>${s&&s.id==='Z'?'Marca cada serie o ronda. Donde diga peso, anota el que uses.':s?'Toca la palomita de cada serie. El número gris es tu objetivo: si lo cumpliste, no escribas nada.':durTxt(d)+(isTrain(P,d)?'':' Hoy no tocaban pesas; puedes adelantar esta sesión.')}</p>${s?'':segm()}</div></div>`;
  const calL=s&&s.calL||CALENT[P.place==='c'||P.place==='m'?'c':'x'];
  if (!s) return cab+`<div class="w"><section><button class="b g full" id="zent" style="margin-bottom:14px" data-a="zabre">Hacer la rutina del entrenador</button><div class="tira auto" role="group" aria-label="Elegir sesión">${SPLIT[P.days.length].map(x=>`<button id="sid-${x}" data-a="sid" data-id="${x}" aria-pressed="${x===sid}">${SES[x].n}</button>`).join('')}</div>
    <ul class="lista" style="margin-top:8px">${q.l.map(x=>{const g=suggest(dias(),x,d,u,q.desc);return `<li><button class="x" id="ve-${x.i}" data-a="dlg" data-n="video" data-x="${x.e.id}"><small>${ROLN[x.rol]}</small><b>${esc(x.e.n)}${ic('pla','mini')}</b><small>${rxTxt(x,x.e,x.sets)}${g.w&&conPeso(x.e)?'. Hoy: '+nf(g.w,g.w%1?1:0)+' '+u+(x.e.w==='pc'?' de lastre':''):''}</small></button><button class="b t" id="cam-${x.i}" data-a="dlg" data-n="cambiaej" data-x="${x.i}">Cambiar</button></li>`;}).join('')}</ul><details><summary>Calentamiento, 8 minutos</summary><ul class="cal" style="padding-bottom:12px">${calL.map(x=>`<li>${x}</li>`).join('')}</ul></details>
    <button class="b full" id="emp" style="margin-top:14px" data-a="empezar">Empezar rutina</button></section>${vSemana(d)}${vEtapas(d)}${vRecientes()}</div>`;
  const ks=Object.keys(s.ex).sort((a,b)=>a-b), ab=abierto(s), n=hechos(s), sc=s.cal==null;
  return cab+`<div class="w"><div class="crs ${s.pd?'pz':''}"><div><i class="sol" data-sol="ses" data-p="${n/ks.length}"></i><div class="f1"><div><small class="m">${s.pd?'En pausa':n+' de '+ks.length+' ejercicios'}</small><span class="t num" data-live="ses" role="timer">${reloj(transcurrido(s))}</span></div><button class="ic" id="pz" data-a="pausases" aria-label="${s.pd?'Seguir':'Pausar'}">${ic(s.pd?'pla':'pau')}</button></div><div class="segs" aria-hidden="true">${ks.map(k=>`<i class="${listoEx(s.ex[k])?'si':k===ab?'va':''}"></i>`).join('')}</div></div></div>
    <div class="ej ${ab==='cal'?'ab':sc?'':'fi'}"><div class="ca"><button class="ck" id="fe-cal" data-a="fincal" aria-pressed="${!sc}" aria-label="Calentamiento terminado"><i>${ic('ck')}</i></button><button class="cab" id="ej-cal" data-a="abre" data-k="cal" aria-expanded="${ab==='cal'}"><span><h3>Calentamiento</h3><small>Unos 8 minutos</small></span><small class="num m">${s.cal?reloj(s.cal):''}</small></button></div>${ab==='cal'?`<div class="cu"><ul class="cal">${calL.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><button class="b full" id="tcal" style="margin-top:14px" data-a="fincal">${sc?'Terminé de calentar':'Marcar como pendiente'}</button></div>`:''}</div>
    ${ks.map(k=>tarjeta(s,k,k===ab,d)).join('')}
    <button class="b full y" id="fin" style="margin-top:14px" data-a="dlg" data-n="fin">Terminar rutina</button><button class="b t full" id="desc" data-a="dlg" data-n="descarta">Descartar esta rutina</button></div>`;
}
const abierto = s => { if (ui.abre==='cal'||ui.abre===-1) return ui.abre; if (ui.abre!=null&&s.ex[ui.abre]) return String(ui.abre); if (s.cal==null&&!Object.values(s.ex).some(x=>x.fin||x.s.some(z=>z.ok))) return 'cal'; return Object.keys(s.ex).sort((a,b)=>a-b).find(k=>!listoEx(s.ex[k])); };
// repeticiones objetivo de una serie: lo que hizo la vez pasada, o el mínimo del rango si subió el peso o es nuevo
function meta(x,i,g) { if (x.z) return x.sch?x.sch[Math.min(i,x.sch.length-1)]:x.lo; const l=g.last&&g.last.s, z=l&&(l[i]||l[l.length-1]); if (!z||g.up||g.last.lo!==x.lo) return x.lo; return clamp(z.r+(exById[x.x].w==='seg'?5:i===0?1:0),x.lo,x.hi); }
function vCardio() {
  const d=D(), rx=cardioDe(P,d), t=ui.modo&&ui.modo.t||(rx?rx.t:'z2'), x=cardioRx(P,t,d,ui.modo&&ui.modo.m), l=carHoy(d), T=ui.timer&&ui.timer.de==='cardio'?ui.timer:null, ds=dias();
  return `<div class="hero"><div class="w">${navDia(0)}<h1>${T?'En marcha':l.length?'Cardio hecho':x.n}</h1><p>${T?x.n:l.length?l.map(z=>modoN(z)+', '+z.min+' min').join('. ')+'.':rx?x.min+' minutos'+(x.post?', al terminar las pesas.':'.'):'Hoy no tocaba cardio. Si tienes ganas, que sea suave.'}</p>${T?'':segm()}</div></div><div class="w">
  ${T?`<section class="azul crono ${/Duro|Sprint|Fuerte|Circuito/.test(T.n)?'dur':''}"><i class="sol" id="cr-sol"></i><p id="cr-n">${T.n}</p><b class="num" id="cr-t">0:00</b><p id="cr-s">${sigTxt(T)}</p><div class="fila"><button class="b" id="cr-p" data-a="pausar">${T.pausa?'Seguir':'Pausa'}</button><button class="b g" id="cr-j" data-a="saltar">Siguiente</button><button class="b g" id="cr-f" data-a="paracrono">Terminar</button></div></section>${x.cir?`<section><h2>${esc(x.cir.n)}</h2><ul class="vin">${x.cir.l.map(q=>`<li>${q}</li>`).join('')}</ul></section>`:''}`
  :`<section><h2>${esc(x.txt)}</h2><p style="margin-top:8px">${x.d}</p>${x.cir?`<ul class="vin">${x.cir.l.map(q=>`<li>${q}</li>`).join('')}</ul>`:`<div class="f"><span class="l">¿En qué?</span><div class="chips">${modos(P,t).map(m=>`<button id="mo-${m.id}" data-a="modo" data-t="${t}" data-m="${m.id}" aria-pressed="${m.id===x.m.id}">${m.n}</button>`).join('')}</div></div>`}
    <div class="fila" style="margin-top:20px"><button class="b" id="cr-i" data-a="crono" data-t="${t}" data-m="${x.m?x.m.id:''}">Iniciar reloj</button><button class="b g" id="cr-a" data-a="dlg" data-n="cardio" data-x="${t}|${x.m?x.m.id:''}|${x.min}">Anotar cardio</button></div>
    <p class="s m" style="margin-top:12px">Unas ${x.kcal} kcal. Ya están contadas en tu plan, así que no las sumes a la comida.</p></section>
  <section><h3>Otro tipo de cardio</h3><div class="chips" style="margin-top:10px">${Object.entries(TIPOS).map(([k,v])=>`<button id="ti-${k}" data-a="modo" data-t="${k}" aria-pressed="${k===t}">${v.n}</button>`).join('')}</div></section>`}
  ${l.length?`<section><h2>Hoy</h2><ul class="lista" style="margin-top:6px">${l.map(c=>`<li><div class="x"><b>${esc(modoN(c))}, ${c.min} min</b><small class="num">${TIPOS[c.t].n}${c.km?', '+nf(c.km,2)+' km a '+ritmoTxt(c):''}${c.fc?', '+c.fc+' ppm':''}${c.rpe?', esfuerzo '+c.rpe+' de 10':''}</small></div><button class="b t" id="qc-${c.id}" data-a="quitacar" data-id="${c.id}">Quitar</button></li>`).join('')}</ul></section>`:''}${vSemana(d)}${vRecientes()}</div>`;
}
const ritmoTxt = c => { const rem=c.m==='rem'||c.m==='ski', s=c.min*60/c.km/(rem?2:1); return c.m==='bic'?nf(c.km/c.min*60,1)+' km/h':Math.floor(s/60)+':'+pad(Math.round(s%60))+(rem?' por 500 m':' por km'); };
const sigTxt = T => { const q=T.cola&&T.cola[T.i+1], tot=T.cola?T.cola.filter(x=>x[0]===T.n).length:0, num=T.cola?T.cola.slice(0,T.i+1).filter(x=>x[0]===T.n).length:0; return (tot>1?num+' de '+tot+'. ':'')+(q?'Sigue: '+q[0].toLowerCase()+', '+(q[1]>=60?nf(q[1]/60,q[1]%60?1:0)+' min':q[1]+' s')+'.':'Es lo último.'); };
const listoEx = x => !!x.fin||(!libreZ(x)&&x.s.length>0&&x.s.every(z=>z.ok));
const hechos = s => Object.values(s.ex).filter(listoEx).length;
const libreZ = x => x.f==='amrap'||x.f==='emom'||x.f==='tabata';
function slotDe(s,k) { const x=s.ex[k]; return {i:+k,e:exDe(x),sets:x.s.length,lo:x.lo,hi:x.hi,rest:x.rest,rir:x.rir}; }
const discosHtml = (w,u) => { const q=plates(w,u); if (!q) return ''; const C=u==='kg'?{25:'#d9262f',20:'#1c46c4',15:'#ffc928',10:'#0f8a4c',5:'#f6f7f9',2.5:'#d9262f',1.25:'#aab2c1'}:{45:'#1c46c4',35:'#ffc928',25:'#0f8a4c',10:'#f6f7f9',5:'#1c46c4',2.5:'#0f8a4c'}, H=u==='kg'?{25:58,20:58,15:54,10:48,5:40,2.5:32,1.25:28}:{45:58,35:54,25:48,10:42,5:34,2.5:28};
  return `<div class="discos" role="img" aria-label="Por lado: ${q.out.join(', ')||'solo la barra'}">${q.out.map(p=>`<i style="background:${C[p]};color:${['#ffc928','#f6f7f9','#aab2c1'].includes(C[p])?'#10131c':'#fff'};height:${H[p]}px;width:${p>=10?34:p>=5?28:32}px">${p}</i>`).join('')}</div><small class="m">${q.out.length?'Discos por lado, con barra de '+q.bar+' '+u:'Solo la barra de '+q.bar+' '+u}${q.rest?'. Faltan '+q.rest+' '+u+' por lado que no se arman con discos estándar':''}.</small>`; };
const sug = (s,k,d) => s.ex[k].z?suggestZ(dias(),s.ex[k],d,s.u):suggest(dias(),slotDe(s,k),d,s.u,s.desc);
const rxZ = (x,e,n) => n+(n===1?' serie de ':' series de ')+cantZ(x,medida(e))+(x.pc?', '+x.pc+'%':'')+(x.nota?', '+esc(x.nota):'');
const cirTxt = x => { const n=x.s.filter(z=>z.ok).length, r=n+(n===1?' ronda':' rondas'); return x.f==='amrap'?r+(x.ex?' y '+x.ex+' reps':''):libreZ(x)?(x.fin?'Completo':'Sin terminar'):n+' de '+x.s.length+(x.s.length===1?' ronda':' rondas'); };
// tarjeta de un circuito del entrenador: lista de movimientos, reloj si lo lleva, y rondas
function tarjetaCir(s,k,abierta,d) {
  const x=s.ex[k], n=x.s.filter(z=>z.ok).length, fin=listoEx(x), rel=ui.timer&&ui.timer.de==='circ'&&ui.timer.k===k, sch=x.l.find(o=>o.sch), tt=x.s.filter(z=>z.ok&&z.t).map(z=>reloj(z.t)).join(', ');
  const cab=`<div class="ca"><button class="ck" id="fe-${k}" data-a="finej" data-k="${k}" aria-pressed="${fin}" aria-label="${esc(blqTxt(x))}, terminado"><i>${ic('ck')}</i></button><button class="cab" id="ej-${k}" data-a="abre" data-k="${k}" aria-expanded="${abierta}"><span><h3>${esc(blqTxt(x))}</h3><small>${fin?cirTxt(x):esc(x.l.map(o=>exDe(o).n).join(', '))}</small></span><small class="num m">${fin&&x.d?reloj(x.d):abierta&&!fin?`<span data-live="ej">${reloj(Math.max(0,enEj(s)))}</span>`:''}</small></button></div>`;
  if (!abierta) return `<div class="ej ${fin?'fi':''}">${cab}</div>`;
  return `<div class="ej ab">${cab}<div class="cu"><ul class="lista zl">${x.l.map((o,i)=>{ const e=exDe(o); return `<li><button class="x" id="zv-${k}-${i}" data-a="dlg" data-n="video" data-x="${esc(o.x)}"><b>${esc(cantZ(o,medida(e))+' '+e.n)}${ic('pla','mini')}</b>${o.nota?`<small>${esc(o.nota)}</small>`:''}</button>${conPeso(e)?`<label class="campo"><input id="zw-${k}-${i}" data-z="w" data-k="${k}" data-i="${i}" inputmode="decimal" autocomplete="off" value="${o.w??''}" placeholder="–" aria-label="Peso, ${esc(e.n)}"><span>${s.u}</span></label>`:''}</li>`; }).join('')}</ul>
    ${libreZ(x)&&!fin&&!rel?`<button class="b full" id="zr-${k}" style="margin-top:12px" data-a="zreloj" data-k="${k}">Iniciar reloj</button>`:''}
    ${x.f==='emom'||x.f==='tabata'?'':`<div class="zr"><div><b class="num">${n}</b><small class="m">${x.f==='amrap'?(n===1?'ronda':'rondas'):'de '+x.s.length+(x.s.length===1?' ronda':' rondas')}</small></div>${fin?'':`<button class="b ${libreZ(x)&&!rel?'g':''}" id="zo-${k}" data-a="zronda" data-k="${k}">Ronda hecha</button>`}</div>${sch&&!fin&&sch.sch[n]?`<p class="s">Esta ronda va de ${sch.sch[n]}.</p>`:''}${tt?`<p class="s m num">Tiempo por ronda: ${tt}</p>`:''}`}
    ${x.f==='amrap'&&n?`<label class="campo zx"><span>Más</span><input id="zx-${k}" data-z="ex" data-k="${k}" inputmode="numeric" autocomplete="off" value="${x.ex??''}" placeholder="0" aria-label="Reps extra de la última ronda"><span>reps de la ronda incompleta</span></label>`:''}
    ${n&&x.f!=='emom'&&x.f!=='tabata'?`<button class="b t" id="zm-${k}" data-a="zmenos" data-k="${k}">Quitar ronda</button>`:''}<button class="b ${fin?'':'g'} full" id="te-${k}" style="margin-top:10px" data-a="finej" data-k="${k}">${fin?'Marcar como pendiente':'Terminar bloque'}</button></div></div>`;
}
function tarjeta(s,k,abierta,d) {
  if (s.ex[k].f) return tarjetaCir(s,k,abierta,d);
  const x=s.ex[k], e=exDe(x), u=s.u, um=medida(e), peso=conPeso(e), slot=slotDe(s,k), n=x.s.filter(z=>z.ok).length;
  const fin=listoEx(x), cab=`<div class="ca"><button class="ck" id="fe-${k}" data-a="finej" data-k="${k}" aria-pressed="${fin}" aria-label="${esc(e.n)}, terminado"><i>${ic('ck')}</i></button><button class="cab" id="ej-${k}" data-a="abre" data-k="${k}" aria-expanded="${abierta}"><span><h3>${esc(e.n)}</h3><small>${fin?n+' de '+x.s.length+' series':x.z?rxZ(x,e,x.s.length):rxTxt(x,e,x.s.length)}</small></span><small class="num m">${fin&&x.d?reloj(x.d):abierta&&!fin?`<span data-live="ej">${reloj(Math.max(0,enEj(s)))}</span>`:''}</small></button></div>`;
  if (!abierta) return `<div class="ej ${fin?'fi':''}">${cab}</div>`;
  const g=sug(s,k,d), sigW=(x.s.find(z=>!z.ok)||x.s[x.s.length-1]||{}).w, cal=n===0?warmup(sigW,u,e.w==='bar'):[];
  return `<div class="ej ab">${cab}<div class="cu">${e.q?`<p class="s" style="margin-top:4px">${esc(e.q)}</p>`:''}<button class="b g ver" id="vi-${k}" data-a="dlg" data-n="video" data-x="${esc(e.id)}">${ic('pla')}Ver video</button>
    ${g.last||g.why?`<div class="pista2">${g.last?`<b>Última vez, ${corta(g.last.d)}:</b> <span class="num">${g.last.s.map(z=>serieTxt(z,e,u,g.last.u)).join(', ')}</span><br>`:''}${esc(g.why)}</div>`:''}
    ${cal.length?`<p class="s m" style="margin-top:10px">Calentamiento: ${cal.map(([w,r])=>nf(w,w%1?1:0)+' '+u+' × '+r).join(', ')}.</p>`:''}
    ${e.w==='bar'&&sigW?discosHtml(sigW,u):''}
    ${x.s.map((z,i)=>`<div class="set ${z.ok?'ok':''}"><b class="num">${i+1}</b>${!peso?`<span class="m s">${e.w==='seg'?'Sostén':'Sin peso'}</span>`:`<label class="campo"><input id="w-${k}-${i}" data-s="w" data-k="${k}" data-i="${i}" inputmode="decimal" autocomplete="off" value="${z.w??''}" aria-label="${e.w==='pc'&&!e.z?'Lastre':'Peso'}, serie ${i+1}" placeholder="${e.w==='pc'&&!e.z?'0':'–'}"><span>${u}</span></label>`}<label class="campo"><input id="r-${k}-${i}" data-s="r" data-k="${k}" data-i="${i}" inputmode="numeric" autocomplete="off" value="${z.r??''}" aria-label="${{s:'Segundos',m:'Metros',reps:'Repeticiones',cal:'Calorías'}[um]}, serie ${i+1}" placeholder="${meta(x,i,g)}"><span>${um}</span></label><button class="ck" id="k-${k}-${i}" data-a="serie" data-k="${k}" data-i="${i}" aria-pressed="${!!z.ok}" aria-label="Serie ${i+1} hecha"><i>${ic('ck')}</i></button></div>`).join('')}
    <div class="fila no" style="margin-top:8px"><button class="b t" id="mas-${k}" data-a="masserie" data-k="${k}">Agregar serie</button>${x.s.length>1?`<button class="b t" id="men-${k}" data-a="menosserie" data-k="${k}">Quitar serie</button>`:''}${n===0&&!x.z?`<button class="b t" id="cam-${k}" data-a="dlg" data-n="cambiaej" data-x="${k}">Cambiar ejercicio</button>`:''}</div><button class="b full" id="te-${k}" style="margin-top:10px" data-a="finej" data-k="${k}">${fin?'Marcar como pendiente':'Terminar ejercicio'}</button></div></div>`;
}
function records(s,d) {
  const o=[]; for (const k in s.ex) { const x=s.ex[k], e=exDe(x); if (e.m||x.um||['pc','seg'].includes(e.w)) continue; const b=Math.max(0,...x.s.filter(z=>z.ok&&z.w>0&&z.r>0).map(z=>e1(conv(z.w,s.u,'kg'),z.r))); if (!b) continue;
    const a=Math.max(0,...history(dias(),x.x,d).flatMap(h=>h.s.filter(z=>z.w>0).map(z=>e1(conv(z.w,h.u,'kg'),z.r)))); if (a&&b>a*1.001) o.push(e.n); } return o;
}
function resumen(d,s) {
  const xs=Object.values(s.ex), vol=sum(xs.filter(x=>!x.f&&medida(exDe(x))==='reps'),x=>sum(x.s.filter(z=>z.ok),z=>(z.w||0)*(z.r||0)))+sum(xs.filter(x=>x.f),x=>sum(x.s.filter(z=>z.ok),(z,i)=>sum(x.l.filter(o=>o.w&&medida(exDe(o))==='reps'),o=>o.w*(o.sch?o.sch[i]||0:o.lo||0)))), ser=sum(xs.filter(x=>!x.f),x=>x.s.filter(z=>z.ok).length), ron=sum(xs.filter(x=>x.f),x=>x.s.filter(z=>z.ok).length), seg=duracion(s), r=records(s,d);
  return `<div class="hero"><div class="w">${navDia(0)}<h1>Rutina terminada</h1><p>${esc(sesN(s))}. ${r.length?'Mejor marca en '+esc(r.join(', '))+'.':s.id==='Z'?'Cuenta como tus pesas de hoy.':'En déficit, mantener tu fuerza ya es ganar.'}</p>${segm()}</div></div><div class="w"><section><div class="cifras num"><div><b>${seg?reloj(seg):'–'}</b><small class="m">de rutina</small></div>${ser||!ron?`<div><b>${ser}</b><small class="m">series</small></div>`:''}${ron?`<div><b>${ron}</b><small class="m">rondas</small></div>`:''}<div><b>${nf(vol)}</b><small class="m">${s.u} movidos</small></div></div></section>
  <section><ul class="lista">${Object.keys(s.ex).sort((a,b)=>a-b).map(k=>{const x=s.ex[k],z=x.s.filter(z=>z.ok),e=exDe(x);return `<li><div class="x"><b>${esc(e.n)}</b><small class="num">${x.f?cirTxt(x)+'. '+esc(x.l.map(o=>cantZ(o,medida(exDe(o)))+' '+exDe(o).n+(o.w?', '+nf(o.w,o.w%1?1:0)+' '+s.u:'')).join('; ')):z.length?z.map(q=>serieTxt(q,e,s.u)).join(', '):'Sin series'}</small></div>${x.d?`<small class="num m">${reloj(x.d)}</small>`:''}</li>`;}).join('')}</ul>
  <p class="m s" style="margin-top:8px">Sigue: ${SES[nextSession(P,dias(),addDays(d,1))].n}.</p><button class="b g full" id="reab" style="margin-top:12px" data-a="reabrir">Corregir esta rutina</button></section>${vSemana(d)}${vEtapas(d)}${vRecientes()}</div>`;
}

// ---------- Comida
function vComida() {
  const d=D(), t=T(d), l=comidas(d), c=consumido(d), extra=Store.dia(d).extra||[];
  if (ui.lista) return vLista();
  const ini=addDays(hoy(),-1);
  return `<div class="hero"><div class="w"><h1>${nf(t.k)} kcal</h1><p>${t.mant?'Mantenimiento, sin déficit.':'Unas '+nf(t.tdee-t.k)+' menos de las que gastas.'} ${t.p} g de proteína, ${t.f} g de grasa, ${t.c} g de carbohidratos.</p></div></div>
  <div class="w"><section><div class="tira" role="group" aria-label="Elegir día">${[...Array(Math.max(7,diffDays(ini,menuQ(P,hoy()).fin)+1))].map((_,i)=>addDays(ini,i)).filter(x=>x>=P.start).map(x=>`<button id="dc-${x}" data-a="iradia" data-d="${x}" aria-pressed="${x===d}"><small>${x===hoy()?'hoy':DIASL[(fromIso(x).getDay()+6)%7].slice(0,3)}</small>${fromIso(x).getDate()}</button>`).join('')}</div>
  ${queMenu(d)?`<p class="s m" id="qmenu" style="margin-top:10px">${queMenu(d)}</p>`:''}<div style="margin-top:14px">${energia(c,t)}</div></section>
  ${l.map(m=>`<section><div class="h" style="margin-bottom:4px"><h3>${m.label}</h3><small class="m num">${Math.round(m.k)} kcal, ${Math.round(m.p)} g proteína</small></div>
    ${m.otro?`<p>${esc(m.otro)}</p>`:m.e===2?'<p class="m">Saltada.</p>':m.none?`<p>Con lo que excluiste no tengo recetas aquí. Come algo de unas ${Math.round(m.k)} kcal con ${Math.round(m.p)} g de proteína.</p>`:`<p style="font-size:18px;font-weight:500">${esc(m.r.n)}</p><ul class="ing num">${m.items.map(([i,g])=>`<li><span>${cap(FOODS[i].n)}</span><span>${qty(i,g)}</span></li>`).join('')}</ul>`}
    <div class="fila no" style="margin-top:12px"><button class="b ${m.e===1?'g':''}" id="co-${m.key}" data-a="${m.e?'nocomi':'comi'}" data-k="${m.key}">${m.e===1?'Comido, deshacer':m.e===2?'Recuperar':'Ya lo comí'}</button>${m.e?'':`${m.none?'':`<button class="b t" id="cb-${m.key}" data-a="dlg" data-n="receta" data-x="${m.key}">Receta y cambios</button>`}<button class="b t" id="ot-${m.key}" data-a="dlg" data-n="otra" data-x="${m.key}">Comí otra cosa</button>`}</div></section>`).join('')}
  <section><div class="h"><h2>Extras</h2><button class="b t" id="mas-ex" data-a="dlg" data-n="otra">Agregar</button></div>${extra.length?`<ul class="lista">${extra.map((x,i)=>`<li><div class="x"><b>${esc(x.n)}</b><small class="num">${Math.round(x.k)} kcal, ${Math.round(x.p)} g proteína</small></div><button class="b t" id="qx-${i}" data-a="quitaex" data-i="${i}">Quitar</button></li>`).join('')}</ul>`:'<p class="m">Antojos, bebidas y todo lo que no esté en el plan. Anotarlo sirve más que hacerlo perfecto.</p>'}</section>
  <section><button class="b full" id="ver-l" data-a="lista">Lista del súper para 15 días</button><button class="b g full" id="pdf-m" style="margin-top:8px" data-a="pdf">Imprimir menú en PDF</button><p class="s m" style="margin-top:10px">Los pesos son del alimento ya cocido, salvo avena, soya y polvos. Valores aproximados. Apunta a ${t.fib} g de fibra al día.</p></section></div>`;
}
const cap = s => s[0].toUpperCase()+s.slice(1);
// guarda la quincena de hoy y la que sigue en cuanto hacen falta
const asegura = () => { const q=fijaQuin(P,hoy()); if (q!==P.quin) guardaP({...P,quin:q}); };
// lo cambiado en un día cuenta; lo que ya se comió, no
const picksDe = d => Object.fromEntries(Object.entries(Store.dia(d).meals||{}).filter(([,x])=>!x.e));
// k: 0 la quincena en curso, desde hoy; 1 la que sigue. Cuando quedan 2 días o menos, se ofrece la siguiente
function periodo(k) {
  const m=menuQ(P,hoy()), sig=P.quin.b[m.j+1], quedan=diffDays(hoy(),m.fin)+1; if (k==null) k=ui.lq??(quedan<=2?1:0);
  const b=k?sig:m.b, ini=k?sig.d:hoy(), fin=k?addDays(sig.d,DIAQ-1):m.fin, n=diffDays(ini,fin)+1; return {k,b,ini,fin,n,corte:corteQ(b.d,fin),rango:'del '+corta(ini)+' al '+corta(fin)};
}
const listaDe = z => groceries(P,z.ini,z.n,picksDe,z.corte);
const seccL = g => [...g.a,...(g.b.length?[['Segunda compra, '+corta(g.dos),g.b,':2']]:[])];
const gotDe = d => { const s=Store.get('perfil','sup'); return s&&s.q&&s.q[d]||{}; };
const queMenu = d => { const m=menuQ(P,d); if (!m) return ''; const o=[...Array(diffDays(m.b.d,m.fin)+1)].map((_,i)=>addDays(m.b.d,i)).filter(x=>x>d&&menuQ(P,x).k===m.k); return `Menú ${m.k+1} de tu quincena.${o.length?' Se repite el '+o.map(corta).join(' y el ')+'.':''}`; };
function vLista() {
  const z=periodo(), g=listaDe(z), got=gotDe(z.b.d), z0=periodo(0), z1=periodo(1);
  return `<div class="hero"><div class="w"><h1>Lista del súper</h1><p>${cap(z.rango)}. Son ${z.n} días. Si cambias una comida, la lista se actualiza.</p></div></div><div class="w"><section><div class="chips" role="group" aria-label="Quincena">${[[z0,'Esta quincena'],[z1,'La que sigue']].map(([q,n])=>`<button id="lq-${q.k}" data-a="lq" data-k="${q.k}" aria-pressed="${q.k===z.k}">${n}<small>${corta(q.ini)} al ${corta(q.fin)}</small></button>`).join('')}</div><button class="b t" id="lq-f" data-a="dlg" data-n="quin">Cambiar el día del súper</button><p class="s m" style="margin-top:6px">Congela en porciones la carne y el pescado que no uses en 2 días, y las tortillas y el pan de la segunda semana.${g.b.length?' Lo fresco va en dos compras para que no se eche a perder.':''}</p></section>${seccL(g).map(([a,l,s2=''])=>`<section><h2>${a}</h2><ul class="lista" style="margin-top:6px">${l.map(x=>`<li class="${got[x.id+s2]?'ya':''}"><button class="ck" id="su-${x.id+s2}" data-a="super" data-id="${x.id+s2}" aria-pressed="${!!got[x.id+s2]}" aria-label="${esc(x.n)}"><i>${ic('ck')}</i></button><div class="x"><b>${esc(x.n)}</b><small class="num">${x.q}</small></div></li>`).join('')}</ul></section>`).join('')}<section class="fila"><button class="b" id="pdf-l" data-a="pdf">Imprimir en PDF</button><button class="b g" id="cop-l" data-a="copialista">Copiar lista</button><button class="b g" id="vol-l" data-a="lista">Volver al menú</button></section></div>`;
}

// ---------- Progreso
const METR = () => { const m=P.mu||'%'; return [['w','Peso','kg',x=>x.w],['bf','Grasa, báscula','%',x=>x.bf],['mm','Músculo, báscula',m==='ind'?'':m,x=>x.mm],['cinta','Grasa, cinta','%',x=>navy(P,x.med)],...MED.map(([k,n])=>['m-'+k,n,'cm',x=>x.med&&x.med[k]])]; };
function vProgreso() {
  const ds=dias(), t=T(hoy()), s=serie(ds,x=>x.w), a=avgWin(ds,hoy()), ult=s[s.length-1], act=a.v||(ult?ult.v:P.w), M=METR(), me=M.find(x=>x[0]===ui.metric)||M[0], sm=serie(ds,me[3]);
  const falta=act-P.goal, sem=t.ritmo>0?Math.ceil(falta/t.ritmo):null, meds=medDays(ds), prim=meds[0], fin=meds[meds.length-1];
  const conDatos=M.filter(x=>x[0]==='w'||serie(ds,x[3]).length);
  return `<div class="hero"><div class="w"><h1>${falta<=0?'Llegaste a tu meta':'Te faltan '+n1(falta)+' kg'}</h1><p>${falta<=0?'Toca pasar a mantenimiento. Actívalo en Ajustes, con «Editar plan».':sem?'A tu ritmo planeado de '+nf(t.ritmo,2)+' kg por semana, llegas hacia el '+fecha(addDays(hoy(),sem*7),{day:'numeric',month:'long',year:'numeric'})+'.':'Estás en mantenimiento.'}</p></div></div>
  <div class="w"><section><div class="cifras num"><div><b>${n1(act)}</b><small class="m">kg, ${a.v?'promedio 7 días':ult?'último dato':'al empezar'}</small></div><div><b>${signo(act-P.w)}</b><small class="m">kg desde el inicio</small></div><div><b>${n1(P.goal)}</b><small class="m">kg de meta</small></div></div>
  <div class="fila" style="margin-top:18px"><button class="b" id="p-peso" data-a="dlg" data-n="peso">Anotar peso</button><button class="b" id="p-med" data-a="dlg" data-n="medidas">Anotar medidas</button></div></section>
  <section><div class="h"><h2>${esc(me[1])}</h2><select id="rango" data-c="rango" aria-label="Periodo">${[[30,'30 días'],[90,'90 días'],[0,'Todo']].map(([v,n])=>`<option value="${v}" ${ui.rango===v?'selected':''}>${n}</option>`).join('')}</select></div>
  ${conDatos.length>1?`<div class="tira auto" role="group" aria-label="Qué ver">${conDatos.map(x=>`<button id="me-${x[0]}" data-a="metric" data-id="${x[0]}" aria-pressed="${x[0]===me[0]}">${esc(x[1])}</button>`).join('')}</div>`:''}
  ${sm.length>1?`<div class="graf" id="graf"></div>`:`<p class="m" style="padding-block:14px">${sm.length?'Va un registro. Con el segundo aparece la gráfica.':'Aquí verás tu tendencia en cuanto anotes tu primer dato.'}</p>`}
  <p class="s m" style="margin-top:8px">${{w:'El peso de un día sube y baja por agua y sal. Haz caso al promedio.',bf:'Tu báscula calcula la grasa con una corriente eléctrica: el número puede fallar varios puntos y cambia con la hidratación. Mídete siempre en ayunas y fíjate en la tendencia.',mm:'Igual que la grasa: sirve para ver si se mantiene o cae, no como cifra exacta.',cinta:'Estimación con cuello, '+(P.sex==='h'?'abdomen':'cintura, cadera')+' y estatura. Suele errar de 3 a 4 puntos.'}[me[0]]||MED.find(x=>'m-'+x[0]===me[0])?.[2]||''}</p></section>
  ${meds.length?`<section><div class="h"><h2>Medidas</h2></div><table class="num"><thead><tr><th>cm</th><th>${corta(prim)}</th><th>${fin===prim?'':corta(fin)}</th><th>Cambio</th></tr></thead><tbody>${MED.map(([k,n])=>{const z=serie(ds,x=>x.med&&x.med[k]);if(!z.length)return '';const c=z[z.length-1].v-z[0].v;return `<tr><td>${n}</td><td>${n1(z[0].v)}</td><td>${z.length>1?n1(z[z.length-1].v):''}</td><td class="${c<0&&['cintura','abdomen','cadera','cuello'].includes(k)?'baja':''}">${z.length>1?signo(c):''}</td></tr>`;}).join('')}</tbody></table>${composicion(ds)}</section>`:composicion(ds)?`<section><h2>Composición</h2>${composicion(ds)}</section>`:''}
  <section><h2>Revisión semanal</h2><p style="margin-top:6px">${esc(review(P,ds,hoy()).tit)}.</p><div class="fila no" style="margin-top:12px"><button class="b g" id="p-rev" data-a="dlg" data-n="revision">Ver revisión</button></div></section>
  ${vFuerza(ds)}
  ${s.length||meds.length?`<section><h2>Registros</h2><table class="num" style="margin-top:8px"><thead><tr><th>Día</th><th>Peso</th><th>Grasa</th><th>Músculo</th></tr></thead><tbody>${Object.keys(ds).filter(d=>ds[d].w||ds[d].bf||ds[d].mm).sort().reverse().slice(0,60).map(d=>`<tr><td><button id="reg-${d}" data-a="dlg" data-n="peso" data-x="${d}">${corta(d)}</button></td><td>${ds[d].w?n1(ds[d].w)+' kg':''}</td><td>${ds[d].bf?n1(ds[d].bf)+'%':''}</td><td>${ds[d].mm?n1(ds[d].mm)+({'%':'%',kg:' kg'}[P.mu]||''):''}</td></tr>`).join('')}</tbody></table>${meds.length?`<p class="s m" style="margin-top:12px">Corregir medidas del día:</p><div class="chips" style="margin-top:6px">${[...meds].reverse().slice(0,8).map(d=>`<button id="rm-${d}" data-a="dlg" data-n="medidas" data-x="${d}">${corta(d)}</button>`).join('')}</div>`:''}</section>`:''}</div>`;
}
function composicion(ds) {
  const prom=(g,d)=>{const l=serie(ds,g).filter(x=>x.d<=d&&diffDays(x.d,d)<14);return l.length?sum(l,x=>x.v)/l.length:null;};
  const b=prom(x=>x.bf,hoy()), c=serie(ds,x=>navy(P,x.med)).pop(), w=avgWin(ds,hoy(),14).v;
  if (!b&&!c) return '';
  const f=b&&c?(b+c.v)/2:b||c.v;
  return `<p style="margin-top:14px">${b?`Tu báscula promedia <b>${n1(b)}%</b> de grasa.`:''} ${c?`La cinta estima <b>${n1(c.v)}%</b>.`:''} ${w?`Eso deja unos <b>${n1(w*(1-f/100))} kg</b> sin grasa${b&&c?', usando el punto medio':''}.`:''} ${b&&c&&Math.abs(b-c.v)>5?'Difieren bastante, así que fíjate en cuánto cambian y no en el número.':''}</p>`;
}
function vFuerza(ds) {
  const m=strengthTrend(ds,hoy()), l=Object.keys(m).sort((a,b)=>m[b].length-m[a].length||(exById[a].w==='bar'?-1:1)); if (!l.length) return '';
  const u=unidad();
  return `<section><h2>Fuerza</h2><p class="m s" style="margin-top:4px">Máximo estimado de una repetición, a partir de tu mejor serie.</p><table class="num" style="margin-top:6px"><thead><tr><th>Ejercicio</th><th>Inicio</th><th>Ahora</th><th>Cambio</th></tr></thead><tbody>${l.slice(0,12).map(k=>{const z=m[k],a=conv2(z[0].v,u),b=conv2(z[z.length-1].v,u);return `<tr><td>${esc(exById[k].n)}</td><td>${nf(a)}</td><td>${z.length>1?nf(b)+' '+u:''}</td><td class="${b>a?'baja':''}">${z.length>1?signo(Math.round((b/a-1)*1000)/10,'%'):''}</td></tr>`;}).join('')}</tbody></table></section>`;
}
const conv2 = (kg,u) => u==='kg'?kg:kg*CONV;

// Gráfica: puntos diarios, promedio de 7 días y, para el peso, la línea del plan
function dibuja() {
  const el=$('#graf'); if (!el) return;
  const me=METR().find(x=>x[0]===ui.metric), desde=ui.rango?addDays(hoy(),-ui.rango):'0000', pts=serie(dias(),me[3]).filter(x=>x.d>=desde), W=el.clientWidth, H=230;
  if (pts.length<2) { el.innerHTML='<p class="m" style="padding-block:14px">Hay menos de dos registros en este periodo. Elige uno más largo.</p>'; return; }
  const diario=['w','bf','mm'].includes(me[0]), a=pts[0].d, b=pts[pts.length-1].d, N=Math.max(1,diffDays(a,b));
  const pr=diario?pts.map(p=>{const l=pts.filter(q=>q.d<=p.d&&diffDays(q.d,p.d)<7);return {d:p.d,v:sum(l,x=>x.v)/l.length};}):pts;
  const t=T(hoy()), plan=me[0]==='w'&&t.ritmo>0?[a,b].map(d=>({d,v:Math.max(P.goal,P.w-t.ritmo*Math.max(0,diffDays(P.start,d))/7)})):null;
  const vs=[...pts,...(plan||[])].map(x=>x.v); let lo=Math.min(...vs), hi=Math.max(...vs); const mg=Math.max((hi-lo)*.12,.4); lo-=mg; hi+=mg;
  const L=38,R=diario?70:46,X=d=>L+diffDays(a,d)/N*(W-L-R), Y=v=>14+(hi-v)/(hi-lo)*(H-42);
  const paso=[.5,1,2,5,10,20,50].find(s=>(hi-lo)/s<=4.5)||100, ej=[]; for (let v=Math.ceil(lo/paso)*paso;v<=hi;v+=paso) ej.push(v);
  const path=l=>l.map((p,i)=>(i?'L':'M')+X(p.d).toFixed(1)+' '+Y(p.v).toFixed(1)).join(''), ue=pr[pr.length-1];
  let yp=Y(ue.v), yl=plan?Y(plan[1].v):null; if (yl!=null&&Math.abs(yl-yp)<16) { const m=(yl+yp)/2; if (yl>=yp){yl=m+8;yp=m-8;}else{yl=m-8;yp=m+8;} }
  el.innerHTML=`<svg role="img" aria-label="${esc(me[1])}: de ${n1(pts[0].v)} a ${n1(pts[pts.length-1].v)} ${me[2]}" viewBox="0 0 ${W} ${H}">${ej.map(v=>`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end">${n1(v)}</text>`).join('')}
    ${plan?`<path d="${path(plan)}" fill="none" stroke="var(--mute)" stroke-width="2" stroke-dasharray="5 5"/><text x="${W-R+8}" y="${yl+4}">Plan</text>`:''}
    ${diario?pts.map(p=>`<circle cx="${X(p.d)}" cy="${Y(p.v)}" r="${pts.length>60?2:3}" fill="var(--mute)" opacity=".55"/>`).join(''):''}
    <path d="${path(pr)}" fill="none" stroke="var(--or)" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/>${diario?'':pr.map(p=>`<circle cx="${X(p.d)}" cy="${Y(p.v)}" r="5" fill="var(--or)" stroke="var(--bg)" stroke-width="2"/>`).join('')}
    <text class="d" x="${W-R+8}" y="${yp+4}">${diario?'Promedio':n1(ue.v)}</text>
    <text x="${L}" y="${H-6}">${corta(a)}</text><text x="${W-R}" y="${H-6}" text-anchor="end">${corta(b)}</text><g id="cur" visibility="hidden"><line y1="10" y2="${H-26}" stroke="var(--ink)" stroke-width="1"/><circle r="5" fill="var(--or)" stroke="var(--bg)" stroke-width="2"/></g></svg><div class="tip" hidden></div>`;
  const svg=el.firstChild, tip=el.querySelector('.tip'), cur=el.querySelector('#cur');
  const mueve=ev=>{ const x=ev.clientX-svg.getBoundingClientRect().left; let i=0; pts.forEach((p,j)=>{if(Math.abs(X(p.d)-x)<Math.abs(X(pts[i].d)-x))i=j;}); const p=pts[i], cx=X(p.d); cur.setAttribute('visibility','visible'); cur.firstChild.setAttribute('x1',cx); cur.firstChild.setAttribute('x2',cx); cur.lastChild.setAttribute('cx',cx); cur.lastChild.setAttribute('cy',Y(pr[i].v)); tip.hidden=false; tip.textContent=corta(p.d)+': '+n1(p.v)+' '+me[2]+(diario?', promedio '+n1(pr[i].v):''); tip.style.left=Math.max(0,Math.min(W-tip.offsetWidth,cx-tip.offsetWidth/2))+'px'; };
  svg.addEventListener('pointermove',mueve); svg.addEventListener('pointerdown',mueve); svg.addEventListener('pointerleave',()=>{tip.hidden=true;cur.setAttribute('visibility','hidden');});
}

// ---------- Coach
const GUIAS=[
  ['Me salté un entrenamiento','No lo dupliques. La app guarda el orden: la próxima vez que entrenes te toca la sesión pendiente, así ningún músculo se queda atrás. Si te quedan solo 30 minutos, haz los tres primeros ejercicios; son los que más cuentan.'],
  ['Voy a comer fuera','Pide primero la proteína (carne asada, pollo, pescado) y una guarnición, no dos. Aderezos y salsas cremosas aparte. Anótalo con «Comí otra cosa» aunque sea a ojo. Si sabes que la cena será pesada, aligera carbohidratos y grasa del día, no la proteína.'],
  ['¿Puedo hacer la rutina de mi entrenador?','Sí. En Entreno toca «Hacer la rutina del entrenador», tómale foto y síguela aquí. Cuenta como tus pesas del día y la sesión de tu etapa queda para la siguiente vez. Para que tus pesos sigan subiendo, procura al menos dos sesiones de tu etapa por semana.'],
  ['¿Cardio antes o después de las pesas?','Después, o en otro momento del día. Los saltos, los levantamientos y la fuerza piden piernas frescas. Lo suave en zona 2 casi no estorba; lo intenso va pegado a las pesas para que los días libres sí sean de descanso.'],
  ['¿Puedo saltarme una etapa?','Puedes cambiarla en «Editar plan», pero el orden tiene sentido: el volumen prepara tejido, la fuerza lo aprovecha y la potencia la convierte en velocidad. Si vienes de una pausa, no empieces por potencia.'],
  ['Subí de peso de un día para otro','Casi siempre es agua: sal, más carbohidratos, una sesión dura, mal sueño o el ciclo menstrual. Un kilo real de grasa pide unas 7,700 kcal de más. Mira el promedio de 7 días y no cambies nada por un solo pesaje.'],
  ['Tengo mucha hambre','Revisa en orden: ¿llegaste a tu proteína?, ¿hubo verdura en comida y cena?, ¿dormiste 7 horas? Cambia líquidos con calorías por fruta entera, papa cocida o avena, que llenan más. Si el hambre es diaria por dos semanas, cambia tu ritmo a Suave en Ajustes.'],
  ['Estoy perdiendo fuerza','Una mala sesión no cuenta. Si bajas en varios ejercicios por dos semanas, primero duerme más y mueve carbohidratos a la comida previa al entreno. Si sigue, baja el ritmo. No agregues más series: en déficit recuperas menos.'],
  ['Me duele una articulación','Para el ejercicio que lo provoca y usa «Cambiar ejercicio». Una molestia que baja al calentar suele permitir entrenar con menos peso. Dolor agudo, hinchazón, hormigueo o que no mejora en una o dos semanas merece revisión médica. También puedes marcar la zona en «Editar plan» y la rutina la evita.'],
  ['Señales para parar e ir al médico','Dolor en el pecho, desmayo, falta de aire que no cede, palpitaciones, o mareos frecuentes. También si pensar en comida te genera angustia, te das atracones o compensas con ejercicio: eso se atiende y no se arregla con más disciplina.']
];
function vCoach() {
  const c=Store.get('perfil','chat')||[];
  return `<div class="hero"><div class="w"><h1>¿Qué necesitas?</h1><p>${sample?'Pregunta con tus palabras. Claude ve tu plan y tus últimos registros.':'Respuestas para lo que casi siempre pasa.'}</p></div></div><div class="w">
  ${sample?`<section>${c.length?`<div class="chat" id="chat" aria-live="polite">${c.map(m=>`<div class="${m.y?'yo':'el'}">${esc(m.t)}</div>`).join('')}</div>`:`<div class="chips" style="margin-bottom:14px">${['¿Cómo voy?','Hoy tengo solo 30 minutos','Dame una cena con lo que tengo','No tengo ganas de entrenar'].map((q,i)=>`<button id="q-${i}" data-a="pregunta" data-q="${q}">${q}</button>`).join('')}</div>`}
    <form id="f-chat"><label class="l" for="chat-t">Tu pregunta</label><textarea id="chat-t" rows="2" maxlength="1500">${esc(ui.chat)}</textarea><div class="fila no" style="margin-top:10px"><button class="b" id="env" ${pidiendo?'disabled':''}>${pidiendo?'Respondiendo…':'Preguntar'}</button>${pidiendo?`<button type="button" class="b g" id="alto" data-a="alto">Detener</button>`:c.length?`<button type="button" class="b t" id="lch" data-a="limpiachat">Empezar de nuevo</button>`:''}</div></form></section>`:''}
  <section><h2 style="margin-bottom:6px">Guía rápida</h2>${GUIAS.map(([a,b])=>`<details><summary>${a}</summary><p>${b}</p></details>`).join('')}</section>
  ${sample?'':`<section><h3>Pregúntale a Claude</h3><p class="m" style="margin-top:4px">Copia un resumen de tu plan y tus avances, y pégalo en un chat con Claude.</p><button class="b" id="cop-r" style="margin-top:12px" data-a="copiares">Copiar resumen</button></section>`}</div>`;
}
function contexto() {
  const h=hoy(), ds=dias(), t=T(h), q=session(P,sidHoy(h)==='Z'?nextSession(P,ds,h):sidHoy(h),h), r=review(P,ds,h), med=medDays(ds).slice(-2), c=consumido(h);
  const ses=Object.keys(ds).filter(d=>ds[d].ses&&ds[d].ses.done).sort().slice(-4).map(d=>d+' '+sesN(ds[d].ses)+': '+Object.values(ds[d].ses.ex).map(x=>{const e=exDe(x);return e.n+' '+(x.f?'('+x.l.map(o=>cantZ(o,medida(exDe(o)))+' '+exDe(o).n+(o.w?' '+o.w:'')).join(', ')+') '+cirTxt(x):x.s.filter(z=>z.ok).map(z=>(z.w||0)+'x'+z.r+(medida(e)==='reps'?'':medida(e))).join('/'));}).join('; ')+' ('+ds[d].ses.u+')');
  return `Fecha: ${fecha(h)} ${h}, hora ${new Date().getHours()}:${pad(new Date().getMinutes())}.
Persona: ${P.sex==='h'?'hombre':'mujer'}, ${P.age} años, ${P.h} cm. Empezó el ${P.start} con ${P.w} kg; meta ${P.goal} kg. Experiencia en pesas: ${{1:'menos de 1 año',2:'1 a 3 años',3:'más de 3 años'}[P.exp]}. ${P.obj?'Historial y gustos, en sus palabras: '+P.obj.replace(/\s+/g,' ')+'. ':''}Entrena en ${{x:'gimnasio tipo box con barras, kettlebells, balones y algunas máquinas',g:'gimnasio',m:'casa con mancuernas o kettlebells',c:'casa con peso corporal'}[P.place]}, ${P.days.map(x=>DIASL[x]).join(', ')}, ${P.mins} min. Molestias: ${P.les.join(', ')||'ninguna'}. No come: ${P.no.join(', ')||'sin exclusiones'}. Condición médica declarada: ${P.med?'sí'+(P.medok?', con visto bueno de su médico':', sin déficit por ahora'):'no'}.
Objetivo diario: ${t.k} kcal (gasto estimado ${t.tdee}), ${t.p} g proteína, ${t.f} g grasa, ${t.c} g carbohidratos, ${t.pasos} pasos. Mínimo de calorías: ${t.piso}.
Etapa: ${etapa(P,h).n}, semana ${etapa(P,h).w+1} de ${etapa(P,h).sem}${etapa(P,h).desc?' (descarga)':''}. El ciclo es hipertrofia, fuerza máxima y potencia. Cardio de hoy: ${cardio(h)?cardio(h).n+' '+cardio(h).min+' min':'no toca'}. Cardio reciente: ${Object.keys(ds).sort().slice(-14).flatMap(d=>(ds[d].car||[]).map(c=>d.slice(5)+' '+modoN(c)+' '+c.min+' min'+(c.km?' '+c.km+' km':'')+(c.rpe?' esfuerzo '+c.rpe:''))).join(', ')||'ninguno'}.
Hoy: ${isTrain(P,h)?'día de pesas':'sin pesas'}; sesión que sigue ${q.n}: ${q.l.map(x=>x.e.n+' '+x.sets+'x'+x.lo+'-'+x.hi).join('; ')}. Llevado hoy ${Math.round(c.k)} kcal, ${Math.round(c.p)} g proteína, ${lts(Store.dia(h).agua||0)} de ${lts(metaAgua())} L de agua. Menú: ${comidas(h).map(m=>m.label+' ['+['pendiente','comido','saltada'][m.e]+']: '+(m.otro||(m.r?m.r.n:'libre'))+' '+Math.round(m.k)+' kcal').join('; ')}.
Pesos recientes (kg): ${weights(ds).slice(-14).map(x=>x.d.slice(5)+' '+x.w).join(', ')||'sin datos'}. Grasa de báscula: ${serie(ds,x=>x.bf).slice(-6).map(x=>x.d.slice(5)+' '+x.v+'%').join(', ')||'sin datos'}. Músculo de báscula: ${serie(ds,x=>x.mm).slice(-6).map(x=>x.d.slice(5)+' '+x.v).join(', ')||'sin datos'}. Medidas (cm): ${med.map(d=>d+' '+Object.entries(ds[d].med).map(([k,v])=>k+' '+v).join(', ')).join(' | ')||'sin datos'}.
Revisión semanal: ${r.tit}. ${r.txt}
Últimas sesiones: ${ses.join(' | ')||'ninguna todavía'}.`;
}
const ROL=`Eres el coach dentro de una app personal en español para bajar grasa y tener un cuerpo atlético, fuerte y con buen core. El entrenamiento va por etapas: hipertrofia, fuerza máxima y potencia. Habla de tú, directo y cálido, como alguien que entrena con la persona. Responde en menos de 130 palabras, en texto simple sin markdown ni emojis, con una acción concreta para hoy. Usa los datos de abajo y no inventes los que falten. Escribe los nombres de ejercicios en inglés, tal como salen en la app (Back Squat, Turkish Get-Up). La persona tiene experiencia entrenando: no expliques lo básico ni la mandes con un profesional por rutina. No propongas bajar del mínimo de calorías, laxantes, diuréticos, ayunos largos ni compensar comida con ejercicio. Si describe dolor en el pecho, desmayo, lesión aguda o señales de trastorno alimenticio, dilo claro y recomienda atención médica. La báscula de grasa y músculo es poco fiable: habla de tendencias. No puedes cambiar la app; si hace falta, di dónde tocar: Hoy, Entreno (Cambiar ejercicio, pestaña Cardio), Comida (Receta y cambios, Comí otra cosa), Progreso (Anotar peso, Anotar medidas, revisión semanal), Ajustes (Editar plan).`;
async function pregunta(q) {
  q=q.trim(); if (!q||pidiendo||!sample) return;
  const c=[...(Store.get('perfil','chat')||[]),{y:1,t:q}].slice(-24); Store.set('perfil','chat',c); ui.chat='';
  const ctl=new AbortController(); pidiendo=ctl; render(); const caja=$('#chat'), el=document.createElement('div'); el.className='el'; el.textContent='Pensando…'; if (caja) caja.append(el);
  const ver=()=>{ const e=$('#f-chat'); if (e) e.scrollIntoView({block:'end'}); }; ver();
  let txt='', fallo='';
  try {
    const h=c.slice(-12); while (h.length&&!h[0].y) h.shift();
    const msgs=h.map((m,i)=>({role:m.y?'user':'assistant',content:i===0?ROL+'\n\nDATOS\n'+contexto()+'\n\nMENSAJE\n'+m.t:m.t}));
    const r=await sample(msgs,{signal:ctl.signal,cache:false,modelTier:'default',onText:({text})=>{txt=text;el.textContent=text;}}); txt=r.text;
  } catch(e) { txt=txt||(e&&e.text)||''; if (e&&e.code==='not_granted') { fallo='El chat no tiene permiso para usar Claude. Abajo sigue la guía rápida.'; sample=null; } else if (!ctl.signal.aborted) fallo=e&&e.code==='rate_limited'?'Llegaste al límite de uso por ahora. Intenta más tarde.':'No hubo respuesta. Revisa tu conexión y vuelve a preguntar.'; }
  pidiendo=null; txt=txt.replace(/\*\*/g,'').trim();
  if (txt) Store.set('perfil','chat',[...c,{t:txt}].slice(-24)); else if (fallo||ctl.signal.aborted) { ui.chat=q; Store.set('perfil','chat',c.slice(0,-1)); }
  if (ui.v==='coach') { render(); if (txt) ver(); } if (fallo) aviso(fallo);
}

// ---------- Armar o editar el plan
const PASOSN=['Tú','Meta','Pesas','Cardio','Comida'];
const nuevoD=()=>({nombre:'',sex:'',age:'',h:'',w:'',goal:'',act:2,pace:'medio',med:0,medok:0,days:[0,1,3,4],place:'x',et:'h',obj:'',cs:3,car:['cam','cor','bic','air','rem'],mins:60,hora:'am',exp:3,lu:'kg',les:[],meals:4,no:[]});
const opc=(campo,l,col)=>`<div class="chips ${col?'col':''}" role="group">${l.map(([v,n,s])=>`<button type="button" id="o-${campo}-${v}" data-a="opc" data-f="${campo}" data-v="${v}" aria-pressed="${String(ui.draft[campo])===String(v)}">${n}${s?`<small>${s}</small>`:''}</button>`).join('')}</div>`;
const multi=(campo,l)=>`<div class="chips" role="group">${l.map(([v,n])=>`<button type="button" id="o-${campo}-${v}" data-a="multi" data-f="${campo}" data-v="${v}" aria-pressed="${ui.draft[campo].map(String).includes(String(v))}">${n}</button>`).join('')}</div>`;
const campoN=(f,n,u,p)=>`<div><label class="l" for="i-${f}">${n}</label><div class="campo"><input id="i-${f}" data-d="${f}" inputmode="decimal" autocomplete="off" value="${esc(ui.draft[f])}" placeholder="${p}"><span>${u}</span></div></div>`;
function vPlan() {
  const x=ui.draft, i=ui.paso, ed=!!P;
  let c='';
  if (i===0) c=`<div class="f"><label class="l" for="i-nombre">Tu nombre</label><div class="campo"><input id="i-nombre" data-d="nombre" maxlength="20" autocomplete="given-name" value="${esc(x.nombre)}" placeholder="Opcional"></div></div><div class="f"><span class="l">Sexo, para calcular tu gasto</span>${opc('sex',[['h','Hombre'],['m','Mujer']])}</div><div class="f g2">${campoN('age','Edad','años','32')}${campoN('h','Estatura','cm','175')}${campoN('w',ed?'Peso inicial':'Peso actual','kg','88')}${campoN('goal','Peso meta','kg','78')}</div>
    <div class="f"><span class="l">¿Cuánto caminas en un día normal?</span>${opc('act',Object.entries(PASOS).map(([k,v])=>[k,v.n,'pasos']),1)}</div>`;
  if (i===1) { c=`<div class="f"><span class="l">¿A qué ritmo quieres bajar?</span>${opc('pace',Object.entries(RITMO).map(([k,v])=>[k,v.n,v.d]),1)}<p class="s m">Con experiencia en pesas, Medio suele ser el mejor equilibrio entre avanzar y conservar fuerza.</p></div>
    <div class="f"><span class="l">¿Te aplica algo de esto?</span><p class="s m" style="margin:0 0 8px">Embarazo o lactancia, diabetes con medicamento, enfermedad renal, o haber tenido un trastorno alimenticio.</p>${opc('med',[[0,'No'],[1,'Sí']])}${+x.med?`<p class="s" style="margin:12px 0 8px">Tu plan empieza en mantenimiento, sin déficit. Si tu médico ya te dio luz verde para bajar de peso, márcalo aquí.</p>${opc('medok',[[0,'Todavía no'],[1,'Ya me dio luz verde']])}`:''}</div>${previa()}`; }
  if (i===2) c=`<div class="f"><span class="l">Días de pesas, de 2 a 6</span>${multi('days',DIASL.map((n,j)=>[j,cap(n.slice(0,3))]))}</div><div class="f"><span class="l">¿Con qué entrenas?</span>${opc('place',[['x','Box o gym funcional','Barras, kettlebells, balones, anillas y máquinas'],['g','Gimnasio','Barras, máquinas y poleas'],['m','En casa con peso','Mancuernas o kettlebells'],['c','Peso corporal','En casa o en el parque']],1)}</div>
    <div class="f"><span class="l">${ed?'Etapa actual':'Etapa para empezar'}</span>${opc('et',ETAPAS.map(e=>[e.id,e.n,e.sem+' semanas, con descarga']),1)}<p class="s m">Luego avanzas en orden: hipertrofia, fuerza máxima y potencia. ${ed?'Si la cambias, empieza hoy en su primera semana.':'Si vienes de una pausa, empieza por hipertrofia.'}</p></div>
    <div class="f"><span class="l">Tiempo por sesión</span>${opc('mins',[[45,'45 min'],[60,'60 min'],[75,'75 min']])}</div><div class="f"><span class="l">¿A qué hora?</span>${opc('hora',[['am','Mañana'],['md','Mediodía'],['pm','Noche']])}</div>
    <div class="f"><span class="l">Tiempo entrenando</span>${opc('exp',[[1,'Menos de 1 año'],[2,'1 a 3 años'],[3,'Más de 3 años']])}</div><div class="f"><span class="l">Los discos de tu gimnasio están en</span>${opc('lu',[['kg','Kilos'],['lb','Libras']])}</div>
    <div class="f"><span class="l">Molestias que la rutina debe evitar</span>${multi('les',[['rodilla','Rodilla'],['hombro','Hombro'],['espalda','Espalda baja']])}</div>
    <div class="f"><label class="l" for="i-obj">Tu historial y lo que te gusta</label><textarea id="i-obj" data-d="obj" rows="3" maxlength="600" placeholder="Deportes que hiciste, lesiones viejas, ejercicios favoritos, qué buscas">${esc(x.obj)}</textarea><p class="s m">Opcional. El coach lo toma en cuenta cuando le preguntas.</p></div>`;
  if (i===3) c=`<div class="f"><span class="l">Sesiones de cardio por semana</span>${opc('cs',[[0,'Ninguna'],[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5']])}<p class="s m">Además de tus pasos. Tres suele bastar para mejorar condición sin restarle a las pesas.</p></div><div class="f"><span class="l">¿Qué te gusta o tienes a la mano?</span>${multi('car',MODOS.map(m=>[m.id,m.l||m.n]))}</div>${muestraCar()}`;
  if (i===4) c=`<div class="f"><span class="l">Comidas al día</span>${opc('meals',[[3,'3'],[4,'4'],[5,'5']])}</div><div class="f"><span class="l">Lo que no comes</span>${multi('no',GRUPOS)}<p class="s m">Quito las recetas que lo lleven. Las demás las cambias cuando quieras.</p></div>${previa(1)}`;
  return `<div class="hero"><div class="w"><h1>${ed?'Edita tu plan':['Arma tu plan','Tu meta','Tus pesas','Tu cardio','Tu comida'][i]}</h1><p>${i===0&&!ed?'Cinco pasos, unos tres minutos. Después, cada día te digo qué toca.':'Paso '+(i+1)+' de 5: '+PASOSN[i].toLowerCase()+'.'}</p><div class="pasos" aria-hidden="true">${PASOSN.map((_,j)=>`<i class="${j<=i?'si':''}"></i>`).join('')}</div></div></div><div class="w"><section>${nota?`<p class="av" style="margin-bottom:16px">${esc(nota)}</p>`:''}${c}${ui.err?`<p class="err" role="alert">${esc(ui.err)}</p>`:''}
    <div class="fila" style="margin-top:26px">${i||ed?`<button class="b g" id="p-atras" data-a="atras">${i?'Atrás':'Cancelar'}</button>`:''}<button class="b" id="p-sig" data-a="sigue">${i<4?'Seguir':ed?'Guardar cambios':'Empezar hoy'}</button></div>${!ed&&i===0?`<button class="b t full" id="p-rest" style="margin-top:8px" data-a="dlg" data-n="respaldo">Ya tengo un respaldo</button>`:''}</section></div>`;
}
function limpiaD() { const x=clone(ui.draft); for (const k of ['age','h','w','goal']) x[k]=num(x[k]); for (const k of ['act','mins','exp','meals','med','medok','cs']) x[k]=+x[k]; x.obj=String(x.obj||'').trim(); x.nombre=String(x.nombre||'').trim(); x.days=x.days.map(Number).sort(); return x; }
function muestraCar() {
  const x=limpiaD(); if (!x.cs||x.days.length<2) return ''; const w=semanaCardio(x,x.et), p={...x,start:hoy(),ci:hoy()}, lun=addDays(hoy(),-((fromIso(hoy()).getDay()+6)%7));
  return `<div class="f av"><h3>Así queda tu semana</h3><p>${[0,1,2,3,4,5,6].map(d=>`<b>${cap(DIASL[d].slice(0,3))}</b> ${[x.days.includes(d)?'pesas':'',w[d]?TIPOS[w[d]].n.toLowerCase():''].filter(Boolean).join(' y ')||'descanso'}`).join('<br>')}</p></div>`;
}
function previa(fin) {
  const x=limpiaD(); if (validaT(x)) return ''; const t=targets({...x,adj:P?P.adj:0});
  return `<div class="f av"><h3>${nf(t.k)} kcal y ${t.p} g de proteína al día</h3><p>${t.mant?'Mantenimiento, sin déficit.':`Bajarías unos ${nf(t.ritmo,2)} kg por semana. De ${n1(x.w)} a ${n1(x.goal)} kg son unas ${t.sem} semanas.`}${t.enPiso?' Usé el mínimo de calorías razonable para ti, por eso va más lento que el ritmo elegido.':t.recortado?' Limité el déficit a 25% de tu gasto para cuidar tu músculo.':''}</p>${fin?`<p>${x.days.length} sesiones por semana: ${SPLIT[x.days.length].map(s=>SES[s].n).join(', ')}.</p>`:''}</div>`;
}
function validaT(x) {
  if (!x.sex) return 'Elige hombre o mujer para calcular tu gasto.';
  if (!(x.age>=18&&x.age<=85)) return x.age>0&&x.age<18?'Esta guía es para mayores de 18 años.':'Escribe tu edad, entre 18 y 85.';
  if (!(x.h>=130&&x.h<=220)) return 'Escribe tu estatura en centímetros, por ejemplo 175.';
  if (!(x.w>=38&&x.w<=260)) return 'Escribe tu peso en kilos, por ejemplo 88.';
  if (!(x.goal>0)) return 'Escribe tu peso meta en kilos.';
  if (x.goal>=x.w) return 'Tu meta tiene que ser menor que tu peso.';
  if (x.goal<minMeta(x.h)) return 'Para tu estatura, una meta saludable empieza en '+n1(minMeta(x.h))+' kg.';
  return '';
}

// ---------- Videos: el elegido por la persona, el de la app o la búsqueda en TikTok
const INSTALADA = !!document.querySelector('link[rel=manifest]'); // solo la versión instalable puede mostrar el reproductor
const ttUrl = u => { try { const x=new URL(/^https?:/.test(u)?u:'https://'+u); return /(^|\.)tiktok\.com$/.test(x.hostname)&&x.pathname.length>1?'https://'+x.hostname+x.pathname:null; } catch(e) { return null; } };
function videoDe(e) {
  const m=ttUrl(String((P.vids||{})[e.id]||'').trim()), v=VIDEOS[e.id];
  if (m) return {url:m,id:(m.match(/\/(?:video|v)\/(\d{6,25})/)||[])[1],mio:1};
  return v?{url:'https://www.tiktok.com/@'+v[0]+'/video/'+v[1],id:v[1],de:v[0],en:v[2]==='en'}:null;
}

// ---------- Ventanas
const cab = t => `<div class="dt"><h2 id="dlg-t">${t}</h2><button type="button" class="ic" id="dlg-x" data-a="cierra" aria-label="Cerrar">${ic('x')}</button></div>`;
const cam = (id,n,u,v,o='') => `<div><label class="l" for="${id}">${n}</label><div class="campo"><input id="${id}" inputmode="decimal" autocomplete="off" value="${esc(v??'')}" ${o}><span>${u}</span></div></div>`;
const RAPIDOS=[['Taco de bistec',160,10,16,6],['Taco al pastor',170,9,17,7],['Quesadilla de maíz',220,10,18,12],['Rebanada de pizza',285,12,34,11],['Hamburguesa sencilla',500,27,42,24],['Torta de jamón y queso',520,22,58,21],['Tamal',300,8,34,15],['Pan dulce',380,7,54,15],['Papas fritas, bolsa chica',240,3,24,15],['Refresco, 355 ml',150,0,39,0],['Cerveza, 355 ml',150,1,13,0],['Café con leche entera',120,6,9,6]];
const nomZ = id => { const s=sesHoy(); for (const k in s&&s.ex||{}) for (const o of [s.ex[k],...(s.ex[k].l||[])]) if (o.x===id&&o.n) return o.n; return cap(id.replace(/^z:/,'')); };
let foto=null;
const rutinas = () => Store.get('perfil','ruts')||[];
function vistaZ(z) {
  const r=leeRutina(z.txt,P.sex), it=r.b.flatMap(b=>b.l), carga=[...new Set(it.filter(o=>exById[o.x]&&exById[o.x].av.some(a=>P.les.includes(a))).map(o=>exById[o.x].n))], s=sesHoy(), viejo=z.id&&rutinas().some(q=>q.id===z.id&&q.txt===z.txt), hay=(f,t)=>it.some(f)?`<p>${t}</p>`:'';
  return `<div class="in">${cab(esc(r.n||SES.Z.n))}<p class="m">Revisa que esté igual que en el pizarrón.</p>
    ${r.cal.length?`<h3 class="zh">Calentamiento</h3><ul class="cal">${r.cal.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
    ${r.b.map(b=>`<h3 class="zh">${esc(blqTxt(b))}</h3>${b.d&&b.f!=='series'?`<small class="m">Descanso de ${relojZ(b.d)} entre rondas</small>`:''}<ul class="lista">${b.l.map(o=>{ const e=exDe(o), um=medida(e); return `<li><div class="x"><b>${esc(b.f==='series'?e.n:cantZ(o,um)+' '+e.n)}</b><small class="num">${[b.f==='series'?o.sets+(o.sets===1?' serie de ':' series de ')+cantZ(o,um):'',o.pc?o.pc+'% de tu máximo':'',o.w!=null?nf(o.w,o.w%1?1:0)+' '+o.u:'',o.rest?'descanso '+relojZ(o.rest):'',esc(o.nota||'')].filter(Boolean).join(', ')}</small>${o.sup?'<small class="err">No decía series o reps completas. Corrígelo si hace falta.</small>':''}${o.duda?'<small class="err">No se leía bien en la foto. Revísalo.</small>':''}</div></li>`; }).join('')}</ul>`).join('')}
    ${r.b.some(b=>b.sup)?'<p class="av" style="margin-top:14px">Un circuito no decía cuántos minutos. Puse un número: revísalo.</p>':''}${r.no.length?`<p class="av" style="margin-top:14px">No entendí: ${esc(r.no.join(' / '))}</p>`:''}
    ${carga.length?`<p class="av" style="margin-top:14px">Marcaste molestias y esto las puede cargar: ${esc(carga.join(', '))}. Baja el peso o cámbialo.</p>`:''}${esDescarga(P,D())?'<p class="av" style="margin-top:14px">Es tu semana de descarga: usa menos peso del que pide.</p>':''}
    <p class="s m" style="margin-top:14px">${s?'Ya tienes una rutina este día. Guárdala y úsala otro día.':`Cuenta como tus pesas de ${D()===hoy()?'hoy':'ese día'}. ${SES[nextSession(P,dias(),D())].n}, de tu etapa, queda para la siguiente vez. El cardio sigue igual.`}</p>
    <div class="pie fila">${s?'':`<button class="b" id="z-emp" data-a="zempieza">Empezar esta rutina</button>`}<button class="b g" id="z-cor" data-a="zcorrige">Corregir</button></div><div class="fila no" style="margin-top:6px">${viejo?`<button class="b t" id="z-bor" data-a="zborra" data-id="${z.id}">Borrar de guardadas</button>`:`<button class="b t" id="z-gua" data-a="zguarda">Guardar para otro día</button>`}</div></div>`;
}
const V = {
  quin() { const z=periodo(1); return `<form data-f="quin">${cab('Día del súper')}<p class="m">Cada quincena dura 15 días y empieza el día que tú elijas.</p><div class="f"><label class="l" for="v-qd">La siguiente empieza el</label><div class="campo"><input id="v-qd" type="date" value="${z.b.d}" min="${hoy()}" max="${addDays(hoy(),30)}"></div></div><p class="err" id="dlg-e" role="alert"></p><div class="pie fila"><button class="b">Guardar</button></div></form>`; },
  agua() { const v=Store.dia(D()).agua||0; return `<form data-f="agua">${cab('Agua')}<div class="fila" style="margin-bottom:16px"><button type="button" class="b g" id="ag-5" data-a="agua" data-n="500">+500 ml</button><button type="button" class="b g" id="ag-10" data-a="agua" data-n="1000">+1 litro</button></div>${cam('v-agua','Agua del '+corta(D()),'ml',v||null,'autofocus')}<div style="margin-top:14px">${cam('v-meta','Tu meta diaria','ml',metaAgua())}</div><p class="s m" style="margin-top:10px">Para empezar puse ${nf(metaBase()/1000,metaBase()%1000?2:0)} litros, lo que suele necesitar ${P.sex==='h'?'un hombre':'una mujer'} al día en bebidas. Súbela si hace calor o sudas mucho. Si tienes una enfermedad del riñón o del corazón, usa la cantidad que te dio tu médico.</p><p class="err" id="dlg-e" role="alert"></p><div class="pie fila"><button class="b">Guardar</button></div></form>`; },
  rutina() { const z=ui.rz=ui.rz||{txt:''}, l=rutinas(); if (z.ver) return vistaZ(z);
    return `<form data-f="rutina">${cab(SES.Z.n)}${foto?`<div class="zf"><img src="${foto.url}" alt="Foto de la rutina"><ol><li><b>Manda la foto a Claude.</b> Elige Claude en el menú y envía el mensaje. Si llega sin texto, pégalo: ya va copiado.</li><li><b>Copia su respuesta</b> y vuelve aquí.</li><li><b>Toca «Pegar respuesta».</b></li></ol></div><button type="button" class="b full" id="z-man" data-a="zmanda">Mandar a Claude</button>`:`<p class="m">Tómale foto al pizarrón. Claude la lee y yo te guío serie por serie.</p>`}
      <label class="b ${foto?'t':''} full zfoto" for="z-foto">${foto?'Cambiar foto':'Tomar o elegir foto'}<input type="file" id="z-foto" accept="image/*"></label>
      <button type="button" class="b g full" id="z-peg" data-a="zpega" style="margin-top:8px">Pegar respuesta</button><p class="s" id="z-est" role="status"></p>
      <div class="f"><label class="l" for="z-txt">O escríbela</label><textarea id="z-txt" rows="7" autocapitalize="sentences" placeholder="Back Squat 5x5 75%&#10;4 rondas&#10;15 KB swings 24 kg&#10;10 pull-ups">${esc(z.txt)}</textarea><p class="s m">Un ejercicio por renglón. Entiendo rondas, AMRAP, EMOM, por tiempo y tabata.</p></div><p class="err" id="dlg-e" role="alert"></p><div class="pie fila"><button class="b" id="z-rev">Revisar rutina</button></div>
      ${l.length?`<h3 class="zh">Guardadas</h3>${l.map(q=>`<button type="button" class="op" id="zg-${q.id}" data-a="zusa" data-id="${q.id}">${esc(q.n)}<small>${corta(q.d)}</small></button>`).join('')}`:''}</form>`; },
  cardio(a) { const [t,m,min]=(a||'z2||30').split('|'), cir=t==='cir'; return `<form data-f="cardio" data-t="${t}">${cab('Anotar '+TIPOS[t].n.toLowerCase())}${cir?'':`<div><label class="l" for="v-m">¿En qué?</label><select id="v-m" style="width:100%">${MODOS.map(x=>`<option value="${x.id}" ${x.id===m?'selected':''}>${x.n}</option>`).join('')}</select></div>`}<div class="g2" style="margin-top:14px">${cam('v-min','Duración','min',min)}${cir?cam('v-rpe','Esfuerzo','de 10',''):cam('v-km','Distancia','km','')}</div><div class="g2" style="margin-top:14px">${cir?'':cam('v-rpe','Esfuerzo','de 10','')}${cam('v-fc','Pulso medio','ppm','')}</div><p class="s m" style="margin-top:12px">Solo la duración es necesaria. Con distancia calculo tu ritmo para compararlo después.</p><p class="err" id="dlg-e" role="alert"></p><div class="pie fila"><button class="b">Guardar cardio</button></div></form>`; },
  peso(d) { d=d||D(); const x=Store.dia(d); return `<form data-f="peso" data-d="${d}">${cab('Peso del '+corta(d))}${cam('v-w','Peso','kg',x.w,'autofocus')}<div class="g2" style="margin-top:14px">${cam('v-bf','Grasa','%',x.bf)}${cam('v-mm','Músculo',{'%':'%',kg:'kg'}[P.mu]||'',x.mm)}</div><div class="f"><label class="l" for="v-mu">Tu báscula da el músculo en</label><select id="v-mu">${[['%','Porcentaje'],['kg','Kilos'],['ind','Índice']].map(([v,n])=>`<option value="${v}" ${(P.mu||'%')===v?'selected':''}>${n}</option>`).join('')}</select></div><p class="s m" style="margin-top:12px">Grasa y músculo son opcionales. Mídete siempre en las mismas condiciones: en ayunas, después del baño y antes de tomar agua.</p><p class="err" id="dlg-e" role="alert"></p><div class="pie fila"><button class="b">Guardar</button>${x.w||x.bf||x.mm?'<button type="button" class="b g" data-a="borrapeso" data-d="'+d+'">Borrar</button>':''}</div></form>`; },
  medidas(d) { d=d||D(); const m=Store.dia(d).med||{}, ult=k=>{const z=serie(dias(),x=>x.med&&x.med[k]).filter(x=>x.d<d).pop();return z?'Antes: '+n1(z.v)+' cm. ':'';}; return `<form data-f="medidas" data-d="${d}">${cab('Medidas del '+corta(d))}<p class="m">Llena las que puedas. Cinta pegada a la piel, sin apretar. Cuello, abdomen, cintura y cadera permiten estimar tu grasa.</p>${MED.map(([k,n,q])=>`<div class="f">${cam('v-'+k,n,'cm',m[k])}<p class="s m">${ult(k)}${q}</p></div>`).join('')}<p class="err" id="dlg-e" role="alert"></p><div class="pie fila"><button class="b">Guardar medidas</button></div></form>`; },
  pasos() { return `<form data-f="pasos">${cab('Pasos')}${cam('v-steps','Pasos del '+corta(D()),'pasos',Store.dia(D()).steps,'autofocus')}<p class="s m" style="margin-top:10px">Tu meta es ${nf(T().pasos)}. Cópialos de la app de salud de tu teléfono.</p><p class="err" id="dlg-e" role="alert"></p><div class="pie fila"><button class="b">Guardar</button></div></form>`; },
  receta(k) { const m=comidas().find(x=>x.key===k), t=T(), sl=SLOTS[P.meals].find(x=>x[0]===k), l=recipesFor(m.type,P.no); return `<div class="in">${cab(esc(m.r.n))}<p class="num m">${Math.round(m.k)} kcal, ${Math.round(m.p)} g de proteína, ${Math.round(m.c)} g de carbohidratos, ${Math.round(m.f)} g de grasa</p><ul class="ing num">${m.items.map(([i,g])=>`<li><span>${cap(FOODS[i].n)}</span><span>${qty(i,g)}</span></li>`).join('')}</ul><p style="margin-top:14px">${esc(m.r.h)}</p>${m.e?'':`<h3 style="margin-top:22px">Cambiar por</h3>${menuQ(P,D())?`<div class="chips" role="group" aria-label="Qué días cambia" style="margin-top:10px">${[[0,'Solo este día'],[1,'Toda la quincena']].map(([v,n])=>`<button type="button" id="alc-${v}" data-a="alcance" data-v="${v}" data-k="${k}" aria-pressed="${!!ui.todoq===!!v}">${n}</button>`).join('')}</div>`:''}${l.filter(r=>r.id!==m.r.id).map(r=>{const q=solve(r,t.k*sl[3],t.p*sl[3]);return `<button class="op" data-a="cambiac" data-k="${k}" data-r="${r.id}">${esc(r.n)}<small class="num">${Math.round(q.k)} kcal, ${Math.round(q.p)} g de proteína</small></button>`;}).join('')||'<p class="m">No hay otra receta con lo que sí comes.</p>'}`}</div>`; },
  otra(k) { const m=k&&comidas().find(x=>x.key===k); return `<form data-f="otra" data-k="${k||''}">${cab(m?'En lugar de '+m.label.toLowerCase():'Agregar comida')}<div><label class="l" for="v-n">¿Qué comiste?</label><div class="campo"><input id="v-n" maxlength="60" autocomplete="off"></div></div><div class="g2" style="margin-top:14px">${cam('v-k','Calorías','kcal','')}${cam('v-p','Proteína','g','')}</div><p class="s m" style="margin-top:12px">¿No sabes cuánto? Toca lo más parecido, las veces que lo comiste. Son valores aproximados.</p><div class="chips" style="margin-top:8px">${RAPIDOS.map((r,i)=>`<button type="button" data-a="rapido" data-i="${i}">${r[0]}<small class="num">${r[1]} kcal</small></button>`).join('')}</div><p class="err" id="dlg-e" role="alert"></p><div class="pie fila"><button class="b">Guardar</button></div></form>`; },
  video(id) { const e=exById[id]||exDe({x:id,n:nomZ(id)}), v=videoDe(e), red=navigator.onLine!==false, busca='https://www.tiktok.com/search?q='+encodeURIComponent(e.n+' técnica');
    return `<form data-f="video" data-e="${esc(id)}">${cab(esc(e.n))}${e.q?`<p class="m">${esc(e.q)}</p>`:''}${!red?'<p class="av" style="margin-top:14px">Sin internet no se puede ver el video. El resto de la app funciona igual.</p>':v&&v.id&&INSTALADA?`<div class="vid"><iframe src="https://www.tiktok.com/player/v1/${v.id}?rel=0&loop=1" title="Video de ${esc(e.n)}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`:''}
    <p class="s m" style="margin-top:12px">${!v?'Este ejercicio no tiene un video elegido. Búscalo y guarda el que más te guste.':v.mio?'Video que elegiste tú.':'Video de @'+esc(v.de)+' en TikTok'+(v.en?', en inglés.':'.')}</p>
    <div class="fila" style="margin-top:12px">${v?`<a class="b" id="vi-tt" href="${esc(v.url)}" target="_blank" rel="noopener">Abrir en TikTok</a>`:''}<a class="b ${v?'g':''}" id="vi-bu" href="${busca}" target="_blank" rel="noopener">Buscar ${v?'otros':'en TikTok'}</a></div>
    <details id="vi-de"><summary>Usar otro video</summary><label class="l" for="v-url" style="margin-top:8px">Enlace de TikTok</label><div class="campo"><input id="v-url" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false"></div><p class="s m" style="margin-top:8px">En TikTok toca Compartir, luego Copiar enlace, y pégalo aquí.</p><p class="err" id="dlg-e" role="alert"></p><div class="fila" style="margin-top:12px"><button class="b" id="vi-gu">Guardar video</button>${v&&v.mio?`<button type="button" class="b g" id="vi-qu" data-a="quitavid" data-e="${esc(id)}">${VIDEOS[id]?'Volver al original':'Quitar video'}</button>`:''}</div></details></form>`; },
  cambiaej(i) { const s=sesHoy(), q=session(P,sidHoy(),D()).l, e=s?exById[s.ex[i].x]:q.find(x=>x.i===+i).e, usados=s?Object.values(s.ex).map(x=>x.x):q.map(x=>x.e.id), op=x=>`<button class="op" data-a="ponej" data-i="${i}" data-e="${x.id}">${esc(x.n)}<small>${esc(x.q)}</small></button>`, l=candidates(e.pt,P,true).filter(x=>x.id!==e.id&&!usados.includes(x.id)), m=l.filter(x=>x.pt===e.pt), o=l.filter(x=>x.pt!==e.pt);
    return `<div class="in">${cab('Cambiar '+esc(e.n))}<p class="m">El cambio se queda para el resto de esta etapa.</p>${m.length?m.map(op).join(''):''}${o.length?`<h3 style="margin-top:20px">Parecidos</h3>${o.map(op).join('')}`:''}${l.length?'':'<p style="margin-top:12px">Los demás ejercicios de este tipo ya están en la sesión.</p>'}</div>`; },
  fin() { const s=sesHoy(), tl=Object.values(s.ex), l=tl.filter(x=>!x.f), h=sum(l,x=>x.s.filter(z=>z.ok).length), f=sum(l,x=>x.s.length)-h, bl=tl.filter(x=>x.f), bh=bl.filter(listoEx).length; return `<div class="in">${cab('¿Terminaste?')}${bl.length?`<p>${bh} de ${bl.length} ${bl.length===1?'circuito terminado':'circuitos terminados'}.</p>`:''}<p${l.length?'':' hidden'}>${h} ${h===1?'serie hecha':'series hechas'}${f?' y '+f+' sin marcar, que no se cuentan':''}.</p><div class="f">${cam('v-dur','Duración','min',Math.max(1,Math.round(transcurrido(s)/60)))}<p class="s m">Corrígela si se te olvidó pausar o terminar.</p></div><div class="pie fila"><button class="b" data-a="termina">Terminar rutina</button><button class="b g" data-a="cierra">Seguir entrenando</button></div></div>`; },
  tono() { return `<div class="in">${cab('Alerta de descanso')}<p class="m">Cuando se acaba el descanso, la pantalla completa te dice qué serie sigue.</p><div role="group" aria-label="Sonido" style="margin-top:14px">${TONOS.map(([v,n,q])=>`<button class="op" id="to-${v}" data-a="tono" data-v="${v}" aria-pressed="${tono()===v}">${n}<small>${q}</small></button>`).join('')}</div><p class="s m" style="margin-top:14px">El iPhone no deja sonar ni avisar si bloqueas la pantalla o estás en otra app.</p><div class="pie"><button class="b full" id="to-p" data-a="pruebatono">Probar alerta</button></div></div>`; },
  descarta() { return `<div class="in">${cab('Descartar rutina')}<p>Se borran las series y el tiempo de ${esc(sesN(sesHoy()))}.</p><div class="pie fila"><button class="b r" data-a="descarta">Descartar rutina</button><button class="b g" data-a="cierra">Conservarla</button></div></div>`; },
  revision() { const r=review(P,dias(),hoy()), a=r.ad, fz=strengthTrend(dias(),hoy()), ch=Object.values(fz).map(z=>z.filter(x=>diffDays(x.d,hoy())<=28)).filter(z=>z.length>1).map(z=>z[z.length-1].v/z[0].v-1), fu=ch.length?sum(ch)/ch.length*100:null, sem=semana(P,hoy());
    return `<div class="in">${cab('Revisión semanal')}<table class="num"><tbody><tr><td>Promedio de esta semana</td><td>${r.a.v?n1(r.a.v)+' kg':'Sin datos'}</td></tr><tr><td>Semana anterior</td><td>${r.b.v?n1(r.b.v)+' kg':'Sin datos'}</td></tr>${r.baja!=null?`<tr><td>Cambio, con plan de −${nf(r.meta,2)}</td><td>${signo(Math.round(-r.baja*10)/10)} kg</td></tr>`:''}<tr><td>Comidas marcadas</td><td>${Math.round(a.com*100)}%</td></tr>${a.k?`<tr><td>Calorías registradas por día</td><td>${nf(a.k)}</td></tr>`:''}<tr><td>Pesas</td><td>${a.entSi} de ${a.ent}</td></tr>${a.car||a.carSi?`<tr><td>Cardio, ${a.carMin} min</td><td>${a.carSi} de ${a.car}</td></tr>`:''}${r.ci?`<tr><td>Abdomen, en ${r.ci.dias} días</td><td>${signo(r.ci.cm)} cm</td></tr>`:''}${fu!=null?`<tr><td>Fuerza en 4 semanas</td><td>${signo(Math.round(fu*10)/10)}%</td></tr>`:''}</tbody></table>
    <div class="av" style="margin-top:14px"><h3>${esc(r.tit)}</h3><p>${esc(r.txt)}</p>${fu!=null&&fu<-6?'<p>Tu fuerza va bajando. Si dormiste y comiste bien, considera el ritmo Suave.</p>':''}${r.adj?`<p>Tus calorías pasarían de ${nf(r.t.k)} a ${nf(targets({...P,adj:(P.adj||0)+r.adj},hoy()).k)}.</p>`:''}</div>
    ${sem>=11&&!r.t.mant?`<p style="margin-top:14px">Llevas ${sem+1} semanas en déficit. Diez días comiendo en mantenimiento ayudan a recuperar energía y rendimiento.</p><button class="b g" style="margin-top:8px" data-a="pausa">Tomar 10 días en mantenimiento</button>`:''}
    <div class="pie fila"><button class="b" data-a="aplica" data-adj="${r.adj}" data-pasos="${r.pasos||0}">${r.adj||r.pasos?'Aplicar ajuste':'Entendido'}</button>${r.adj||r.pasos?'<button class="b g" data-a="aplica" data-adj="0" data-pasos="0">Dejar igual</button>':''}</div></div>`; },
  ajustes() { const e=Store.estado(); return `<div class="in">${cab('Ajustes')}<p class="m">${Store.enNube()?{nube:'Tus datos se guardan en tu espacio privado de Claude y en este dispositivo.',espera:'Sin conexión por ahora. Tus datos están en este dispositivo y se suben solos después.',error:'No pude guardar en tu cuenta. Tus datos están solo en este dispositivo: copia un respaldo.',local:'Tus datos están en este dispositivo. Todavía no se suben a tu cuenta.'}[e]:'Tus datos se guardan solo en este dispositivo. '+(ultResp()?'Último respaldo: '+corta(ultResp())+'.':'Todavía no guardas un respaldo.')}</p>${P.pausa&&P.pausa>=hoy()?`<p style="margin-top:12px">En mantenimiento hasta el ${corta(P.pausa)}. <button class="b t" data-a="finpausa">Volver al déficit</button></p>`:''}<button class="op" data-a="editar">Editar plan<small>Meta, ritmo, etapa, días, equipo, cardio, molestias y alimentos</small></button><button class="op" data-a="dlg" data-n="tono">Alerta de descanso<small>${TONOS.find(t=>t[0]===tono())[1]}</small></button><button class="op" data-a="dlg" data-n="respaldo">Respaldo<small>Guarda tus datos en un archivo o restáuralos</small></button><button class="op" data-a="dlg" data-n="borra">Borrar todo<small>Empieza de cero</small></button><p class="s m" style="margin-top:16px">Los cálculos son estimaciones para adultos sanos y se corrigen con tus datos cada semana. No sustituyen atención médica.</p></div>`; },
  respaldo() { return `<form data-f="respaldo">${cab('Respaldo')}${P?`<p class="m">Un archivo con tu plan y todos tus registros.</p><button type="button" class="b full" id="re-g" style="margin-top:14px" data-a="respalda">Guardar respaldo</button><p class="s m" style="margin-top:8px">En iPhone elige «Guardar en Archivos» y ponlo en iCloud Drive, para que no se pierda con el teléfono.</p><button type="button" class="b t" id="re-c" data-a="copiaresp">Copiar como texto</button><h3 style="margin-top:22px">Restaurar</h3><p class="s m" style="margin-top:4px">Se combina con lo que ya tengas aquí. Si un dato está en los dos, queda el más reciente.</p>`:'<p class="m">Elige el archivo que guardaste como respaldo.</p>'}
    <label class="b ${P?'g':''} full zfoto" for="v-rf">Elegir archivo<input type="file" id="v-rf" accept=".json,.txt,application/json,text/plain"></label><div class="f"><label class="l" for="v-r">O pega el texto</label><textarea id="v-r" rows="3"></textarea></div><p class="err" id="dlg-e" role="alert"></p><div class="pie fila"><button class="b g">Restaurar texto</button></div></form>`; },
  borra() { return `<div class="in">${cab('Borrar todo')}<p>Se borran tu plan, pesos, medidas, entrenamientos y comidas de este dispositivo${Store.enNube()?' y de tu cuenta':''}. No se puede deshacer.</p><div class="pie fila"><button class="b r" data-a="borratodo">Borrar todo</button><button class="b g" data-a="cierra">Cancelar</button></div></div>`; },
  texto() { return `<div class="in">${cab('Copia este texto')}<p class="m">El navegador no dejó copiar solo. Mantén presionado y elige copiar.</p><textarea rows="10" readonly id="v-t"></textarea></div>`; }
};
const dlg=$('#dlg');
function abre(n,x,v) { ui.dlg={n,x:x||'',v:v||{}}; dlg.innerHTML=V[n](x||undefined); for (const id in ui.dlg.v) { const e=document.getElementById(id); if (e&&e.type!=='file') e.value=ui.dlg.v[id]; } if (!dlg.open) dlg.showModal(); dlg.scrollTop=0; }
function cierra() { ui.dlg=null; if (dlg.open) dlg.close(); }
dlg.addEventListener('close',()=>{ui.dlg=null; dlg.querySelectorAll('iframe').forEach(f=>f.remove());}); dlg.addEventListener('click',e=>{ if (e.target===dlg) cierra(); });
let avT=0;
function aviso(t,deshacer) { const a=$('#aviso'); a.innerHTML='<span></span>'; a.firstChild.textContent=t; if (deshacer) { const b=document.createElement('button'); b.textContent='Deshacer'; b.onclick=()=>{a.hidden=true;deshacer();render();}; a.append(b); } a.hidden=false; $('#reloj').hidden=true; clearTimeout(avT); avT=setTimeout(()=>{a.hidden=true;tic();},deshacer?6000:4000); }
async function copia(t,ok) { try { await navigator.clipboard.writeText(t); cierra(); aviso(ok); } catch(e) { abre('texto'); $('#v-t').value=t; $('#v-t').select(); } }

// ---------- Reloj de descanso
let au=null;
function suena() { try { navigator.vibrate&&navigator.vibrate([200,100,200]); } catch(e) {} try { if (!au) return; [0,.22].forEach(t=>{const o=au.createOscillator(),g=au.createGain();o.frequency.value=880;g.gain.setValueAtTime(.18,au.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,au.currentTime+t+.18);o.connect(g).connect(au.destination);o.start(au.currentTime+t);o.stop(au.currentTime+t+.2);}); } catch(e) {} }
// ---------- Alerta al terminar el descanso: pantalla completa, sonido, y la barra sigue contando el tiempo de más
// El iPhone calla el sonido normal en modo silencio y no deja vibrar a una app web; «fuerte» suena igual, pero detiene la música
const TONOS = [['normal','Sonido normal','Suena junto con tu música. En modo silencio no se oye.'],['fuerte','Sonar aunque esté en silencio','Detiene tu música mientras suena. Quizá tengas que volver a ponerla.'],['no','Sin sonido','Solo la pantalla completa.']];
const tono = () => Store.get('perfil','tono')||'normal';
const alto = $('#alto'); let alarma=null, altoT=0;
function nota1(sal,f,t,d,v) { const o=au.createOscillator(), g=au.createGain(), c=au.currentTime+t; o.type='triangle'; o.frequency.value=f; g.gain.setValueAtTime(.0001,c); g.gain.exponentialRampToValueAtTime(v,c+.015); g.gain.setValueAtTime(v,c+d*.6); g.gain.exponentialRampToValueAtTime(.0001,c+d); o.connect(g).connect(sal); o.start(c); o.stop(c+d+.02); }
const sesionAudio = t => { try { if (navigator.audioSession) navigator.audioSession.type=t; } catch(e) {} };
// tres segundos antes, un toque corto por segundo
function cuenta() { if (tono()!=='normal'||!au||au.state!=='running') return; try { nota1(au.destination,660,0,.12,.5); } catch(e) {} }
function toca() {
  calla(); try { navigator.vibrate&&navigator.vibrate([300,150,300,150,600]); } catch(e) {}
  if (tono()==='no'||!au) return; const f=tono()==='fuerte', yo=alarma={f}; if (f) sesionAudio('playback');
  Promise.resolve(au.state==='running'||au.resume()).then(()=>{ if (alarma!==yo) return; const m=yo.m=au.createGain(), k=au.createDynamicsCompressor(); m.connect(k).connect(au.destination);
    for (let i=0;i<4;i++) [[784,0,.16],[988,.17,.16],[1319,.34,.42]].forEach(([h,t,d])=>nota1(m,h,i*1.5+t,d,.9)); yo.t=setTimeout(()=>{ if (alarma===yo) calla(); },6000); }).catch(()=>{ if (alarma===yo) calla(); });
}
function calla() { const a=alarma; alarma=null; if (!a) return; clearTimeout(a.t); try { navigator.vibrate&&navigator.vibrate(0); } catch(e) {} try { if (a.m) { a.m.gain.value=0; a.m.disconnect(); } } catch(e) {} if (a.f) { sesionAudio('auto'); try { au.suspend().catch(()=>{}); } catch(e) {} } }
// qué sigue: la primera serie o ronda sin marcar
function proxima(d) {
  const s=sesHoy(d); if (!s||s.done) return null; const k=ui.abre!=null&&s.ex[ui.abre]&&!listoEx(s.ex[ui.abre])?ui.abre:Object.keys(s.ex).sort((a,b)=>a-b).find(k=>!listoEx(s.ex[k])); if (k==null) return null; const x=s.ex[k];
  if (x.f) { const n=x.s.filter(z=>z.ok).length; return {t:libreZ(x)||x.s.length<2?blqTxt(x):'Ronda '+(n+1)+' de '+x.s.length, n:x.l.slice(0,4).map(o=>exDe(o).n).join(', ')+(x.l.length>4?' y '+(x.l.length-4)+' más':''), c:''}; }
  const e=exDe(x), i=Math.max(0,x.s.findIndex(z=>!z.ok)), z=x.s[i]; return {t:'Serie '+(i+1)+' de '+x.s.length, n:e.n, c:(conPeso(e)&&z.w?nf(z.w,z.w%1?(z.w*10%1?2:1):0)+' '+s.u+' × ':'')+(z.r||meta(x,i,sug(s,k,d)))+' '+({s:'segundos',m:'metros',reps:'reps',cal:'calorías'}[medida(e)])};
}
function alerta(d,prueba) {
  const q=prueba?{t:'Serie 3 de 5',n:'Así se ve la alerta',c:''}:proxima(d)||{t:'A la siguiente',n:'',c:''}; toca(); clearTimeout(altoT);
  const a=document.activeElement; if (!prueba&&a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; // si estás escribiendo no te tapa: suena y queda la barra
  alto.prueba=!!prueba; alto.innerHTML=`<div data-a="listo"><p>Se acabó el descanso</p><h2 id="al-t"${/\S{9}/.test(q.t)||q.t.length>16?' class="lar"':''}>${esc(q.t)}</h2><div id="al-d"><b>${esc(q.n)}</b>${q.c?`<span class="num">${esc(q.c)}</span>`:''}</div><div class="pie"><button class="b full" id="al-ok" data-a="listo">${prueba?'Cerrar':'Empezar'}</button>${prueba?'':'<button class="b g full" id="al-30" data-a="mas30">Descansar 30 s más</button>'}</div></div>`;
  if (!alto.open) alto.showModal(); altoT=setTimeout(()=>{ if (alto.open) alto.close(); },20000);
}
function sinAlerta() { ui.listo=null; clearTimeout(altoT); calla(); if (alto.open) alto.close(); }
alto.addEventListener('cancel',()=>{ sinAlerta(); tic(); });
const audio = () => { try { au=au||new (window.AudioContext||window.webkitAudioContext)(); au.resume(); } catch(e) {} };
// ---------- Pantalla encendida mientras entrenas. El teléfono la suelta al salir de la app, así que se vuelve a pedir al regresar o con el siguiente toque
let luz=null, pidLuz=false;
const entrenando = () => { if (!P) return false; const t=ui.timer, s=sesHoy(hoy()); return !!(t&&!t.pausa||s&&!s.done&&!s.pd&&Date.now()-s.ini<144e5); };
async function luces() {
  if (!navigator.wakeLock) return; const q=entrenando()&&document.visibilityState==='visible';
  if (!q) { if (luz) { const l=luz; luz=null; l.release().catch(()=>{}); } return; }
  if (luz||pidLuz) return; pidLuz=true;
  try { const l=await navigator.wakeLock.request('screen'); luz=l; l.addEventListener('release',()=>{ if (luz===l) luz=null; }); } catch(e) {}
  pidLuz=false; if (luz&&!entrenando()) luces();
}
const regresa = () => { if (au&&ui.timer&&au.state!=='running') try { au.resume().catch(()=>{}); } catch(e) {} luces(); };
// Comparte un archivo (en el teléfono) o lo descarga. fs: el mismo contenido en los formatos que se pueden intentar, el preferido primero
function comparte(fs, bajado, ok=()=>{}) {
  const baja=()=>{ const u=URL.createObjectURL(fs[0]), a=document.createElement('a'); a.href=u; a.download=fs[0].name; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),6e4); ok(); aviso(bajado); };
  const f=matchMedia('(pointer:coarse)').matches&&navigator.canShare&&fs.find(f=>navigator.canShare({files:[f]}));
  if (f) navigator.share({files:[f]}).then(ok).catch(e=>{ if (e.name!=='AbortError') baja(); }); else baja();
}
function restaura(txt) {
  let n; try { n=Store.importa(txt.trim()); } catch(e) { return 'Eso no es un respaldo de esta app. Elige el archivo que empieza con «hoy-toca-respaldo» o pega el texto completo.'; }
  P=Store.get('perfil','p')||null; if (!P) return 'Ese respaldo no trae un plan.';
  nota=''; ui.draft=null; ui.v='hoy'; ui.d=null; try { history.replaceState(null,'','#hoy'); } catch(e) {} aviso('Respaldo restaurado: '+n+(n===1?' día':' días')+' con registros.'); return '';
}
const ultResp = () => Store.get('perfil','resp')||null;
// recuerda guardar un respaldo: a la semana de uso y luego cada dos semanas
const tocaResp = d => { const u=ultResp(), z=Store.get('perfil','respd'); return !Store.enNube()&&Object.keys(dias()).filter(x=>x<=d).length>=7&&!(u&&diffDays(u,d)<14)&&!(z&&z>d); };
function descansa(s) { sinAlerta(); audio(); ui.timer={fin:Date.now()+s*1000,tot:s,n:'Descanso',de:'pesas',d:D()}; tic(); }
const enCrono = () => ui.timer&&ui.timer.de==='cardio'&&ui.v==='entreno'&&ui.sub==='cardio'&&!ui.draft;
function sigue(t) { const q=t.cola&&t.cola[t.i+1]; if (!q) return false; t.i++; t.n=q[0]; t.tot=q[1]; t.fin+=q[1]*1000; return true; }
function acaba() { const t=ui.timer; ui.timer=null; luces(); $('#reloj').hidden=true; if (!t) return; if (t.de==='cardio') { if (ui.v==='entreno') render(); if (!ui.dlg) abre('cardio',t.t+'|'+(t.m||'')+'|'+Math.max(1,Math.round((Date.now()-t.ini-(t.par||0))/6e4))); } else if (t.de==='circ') { if (ui.v==='entreno') render(); aviso(t.f==='amrap'?'Se acabó el tiempo. Anota tus rondas y termina el bloque.':'Se acabó el tiempo. Termina el bloque.'); } else { ui.listo={at:t.fin,d:t.d}; if (Date.now()-t.fin<20000) alerta(t.d); tic(); } }
function tic() {
  const r=$('#reloj'), t=ui.timer; r.classList.toggle('fin',!t&&!!ui.listo); $('#re-s').textContent=t||!ui.listo?'Saltar':'Listo';
  if (!t) { const l=ui.listo, s=l&&sesHoy(l.d), m=l&&Math.floor((Date.now()-l.at)/1000); if (!s||s.done||s.pd||m>900) { ui.listo=null; r.hidden=true; return; } r.hidden=!$('#aviso').hidden; r.classList.remove('circ'); $('#reloj-n').textContent='Descanso listo'; $('#reloj-t').textContent='+'+Math.floor(m/60)+':'+pad(m%60); return; }
  let q=Math.ceil(((t.pausa||0)?t.pausa:t.fin-Date.now())/1000), cambio=false;
  while (q<=0&&!t.pausa) { if (!cambio&&q>-3&&t.de!=='pesas') suena(); cambio=true; if (!sigue(t)) return acaba(); q=Math.ceil((t.fin-Date.now())/1000); }
  if (t.de==='pesas'&&q<=3&&q!==t.u) { t.u=q; cuenta(); }
  const txt=Math.floor(q/60)+':'+pad(q%60);
  if (enCrono()) { r.hidden=true; if (cambio||!$('#cr-t')) render(); const e=$('#cr-t'); if (e) { e.textContent=txt; $('#cr-sol').style.setProperty('--p',1-q/t.tot); } return; }
  r.hidden=!$('#aviso').hidden; r.classList.toggle('circ',t.de==='circ'); $('#reloj-n').textContent=t.n; $('#reloj-t').textContent=txt; r.style.setProperty('--p',(100-q/t.tot*100)+'%');
}
setInterval(()=>{ if (ui.timer||ui.listo) tic(); const l=document.querySelectorAll('[data-live]'); if (l.length) { const s=sesHoy(); if (s&&!s.done) l.forEach(e=>{ const t=reloj(e.dataset.live==='ses'?transcurrido(s):Math.max(0,enEj(s))); if (e.textContent!==t) e.textContent=t; }); } },250);
function soles() { document.querySelectorAll('[data-sol]').forEach(e=>{ const k=e.dataset.sol, p=+e.dataset.p; e.style.setProperty('--p',solAnt[k]??0); e.getBoundingClientRect(); e.style.setProperty('--p',p); solAnt[k]=p; }); }

// ---------- Acciones
const mut = (d,k,f) => { const v=clone(Store.dia(d)[k]); Store.setDia(d,k,f(v)); };
const ses = f => { if (ui.listo) { sinAlerta(); tic(); } mut(D(),'ses',s=>{f(s);return s;}); };
const marca = () => {};
const reanuda = s => { s.par=(s.par||0)+Date.now()-s.pd; s.pd=0; };
const cierraEj = (s,k) => { s.ex[k].d=null; s.ex[k].d=Math.max(1,enEj(s)); s.ex[k].fin=1; };
const alAbierto = () => { const e=$('.ej.ab'); if (e) e.scrollIntoView({behavior:media.matches?'auto':'smooth',block:'start'}); };
function comi(k,e=1) { const m=comidas().find(x=>x.key===k), d=D(); mut(d,'meals',x=>({...(x||{}),[k]:e===1?{r:m.r?m.r.id:null,e:1,k:Math.round(m.k),p:Math.round(m.p),c:Math.round(m.c),f:Math.round(m.f)}:{...((x||{})[k]||{}),e:2}})); marca('m-'+k); }
function nocomi(k) { mut(D(),'meals',x=>{const r=x&&x[k]&&x[k].r;x={...(x||{})};if(r)x[k]={r};else delete x[k];return x;}); }
function empieza() {
  const d=D(); if (sesHoy(d)) return; const sid=sidHoy(d), q=session(P,sid,d), u=unidad(), ex={};
  q.l.forEach(x=>{const g=suggest(dias(),x,d,u,q.desc); ex[x.i]={x:x.e.id,rol:x.rol,lo:x.lo,hi:x.hi,rest:x.rest,rir:x.rir,s:Array.from({length:x.sets},()=>({w:conPeso(x.e)?g.w??(x.e.w==='pc'?0:null):null,r:null,ok:0}))};});
  Store.setDia(d,'ses',{id:sid,u,ini:Date.now(),par:0,pd:0,cal:null,desc:q.desc?1:0,ex}); ui.abre=null; ui.sid=null;
}
const A = {
  ajustes(){ abre('ajustes'); }, cierra, dlg(x){ ui.todoq=false; abre(x.n,x.x); },
  dia(x){ ui.d=addDays(D(),+x.n); if (ui.d===hoy()) ui.d=null; ui.abre=null; ui.sid=null; ui.modo=null; render(); }, iradia(x){ ui.d=x.d===hoy()?null:x.d; render(); },
  disco(x){ const id=x.id; if (id.startsWith('paso')) return; if (id==='peso') abre('peso'); else if (id==='pasos') abre('pasos'); else if (id==='ent') { ui.sub='pesas'; ve('entreno'); } else if (id==='car') A.vercardio(); else { const m=comidas().find(m=>'m-'+m.key===id); m.none||m.otro?ve('comida'):abre('receta',m.key); } },
  tarea(x){ const id=x.id, t=tareas().find(t=>t.id===id); if (id==='peso') return abre('peso'); if (id==='pasos') return abre('pasos'); if (id==='ent') { ui.sub='pesas'; return ve('entreno'); } if (id==='car') return A.vercardio(); const k=id.slice(2), antes=clone(Store.dia(D()).meals), d=D(); t.ok?nocomi(k):comi(k); if (t.ok) aviso('Desmarcaste '+t.n.toLowerCase()+'.',()=>Store.setDia(d,'meals',antes)); render(); },
  comi(x){ const d=D(), a=clone(Store.dia(d).meals); comi(x.k); aviso('Anotado.',()=>Store.setDia(d,'meals',a)); render(); }, nocomi(x){ nocomi(x.k); render(); },
  saltarc(x){ const d=D(), a=clone(Store.dia(d).meals); comi(x.k,2); aviso('Comida saltada.',()=>Store.setDia(d,'meals',a)); render(); },
  cambiac(x){ const d=D(), q=menuQ(P,d), i=SLOTS[P.meals].findIndex(s=>s[0]===x.k); if (ui.todoq&&q) { // cambia ese platillo en todos los menús de la quincena que lo llevan en esa comida
      const antes=P, ma=clone(Store.dia(d).meals), viejo=q.b.m[q.k][i], b=P.quin.b.map((y,j)=>j===q.j?{...y,m:y.m.map(m=>m.map((r,h)=>h===i&&r===viejo?x.r:r))}:y); guardaP({...P,quin:{...P.quin,b}}); mut(d,'meals',m=>{ m={...(m||{})}; delete m[x.k]; return m; }); cierra(); aviso('Cambio hecho en toda la quincena.',()=>{ guardaP(antes); Store.setDia(d,'meals',ma); }); return render(); }
    mut(D(),'meals',m=>({...(m||{}),[x.k]:{r:x.r}})); cierra(); aviso('Cambio hecho. La lista del súper ya lo incluye.'); render(); },
  alcance(x){ ui.todoq=x.v==='1'; abre('receta',x.k); },
  rapido(x){ const r=RAPIDOS[x.i], n=$('#v-n'), k=$('#v-k'), p=$('#v-p'); const l=n.value?n.value.split(', '):[], j=l.findIndex(s=>s.replace(/^\d+ × /,'')===r[0]); if (j<0) l.push(r[0]); else { const c=(parseInt(l[j])||1)+1; l[j]=(/^\d+ × /.test(l[j])?c:2)+' × '+r[0]; } n.value=l.join(', ').slice(0,60); k.value=(num(k.value)||0)+r[1]; p.value=(num(p.value)||0)+r[2]; for (const e of [n,k,p]) ui.dlg.v[e.id]=e.value; },
  quitaex(x){ const d=D(), a=clone(Store.dia(d).extra); Store.setDia(d,'extra',a.filter((_,i)=>i!==+x.i)); aviso('Extra quitado.',()=>Store.setDia(d,'extra',a)); render(); },
  irsuper(x){ ve('comida'); ui.lista=true; ui.lq=+x.k; render(); scrollTo(0,0); },
  lista(){ ui.lista=!ui.lista; ui.lq=null; render(); scrollTo(0,0); }, super(x){ const d=periodo().b.d, s=Store.get('perfil','sup')||{}, q=Object.fromEntries(Object.entries(s.q||{}).filter(([k])=>P.quin.b.some(b=>b.d===k))), v={...(q[d]||{})}; v[x.id]?delete v[x.id]:v[x.id]=1; Store.set('perfil','sup',{q:{...q,[d]:v}}); render(); }, lq(x){ ui.lq=+x.k; render(); },
  agua(x){ mut(D(),'agua',v=>clamp((v||0)+(+x.n),0,10000)); if (+x.n>0&&navigator.vibrate) navigator.vibrate(12); if (+x.n>250) cierra(); render(); },
  pdf(){ const z=periodo(), g=listaDe(z), f=new File([menuPDF({rango:z.rango,dias:[...Array(z.n)].map((_,i)=>addDays(z.ini,i)).map(d=>({c:corta(d),s:DIASL[(fromIso(d).getDay()+6)%7].slice(0,3).toLowerCase(),n:fromIso(d).getDate(),k:menuQ(P,d).k+1,m:dayMenu(P,d,picksDe(d))})),lista:g,dos:g.dos?corta(g.dos):'',no:P.no})],'menu-de-la-quincena.pdf',{type:'application/pdf'});
    comparte([f],'PDF guardado en Descargas.'); },
  respalda(){ const t=Store.exporta(), n='hoy-toca-respaldo-'+hoy(); comparte([new File([t],n+'.json',{type:'application/json'}),new File([t],n+'.txt',{type:'text/plain'})],'Respaldo guardado en Descargas.',()=>{ Store.set('perfil','resp',hoy()); clearTimeout(falT); cierra(); aviso('Respaldo listo.'); render(); }); },
  respluego(){ Store.set('perfil','respd',addDays(hoy(),7)); render(); },
  reintenta(){ const ok=Store.reintenta(); clearTimeout(falT); aviso(ok?'Listo, todo quedó guardado.':'Todavía no se puede guardar. Libera espacio en el teléfono.'); render(); },
  copialista(){ copia(seccL(listaDe(periodo())).map(([a,l])=>a+'\n'+l.map(x=>'- '+x.n+': '+x.q).join('\n')).join('\n\n'),'Lista copiada.'); },
  sid(x){ ui.sid=x.id; render(); }, empezar(){ ui.sub='pesas'; empieza(); ve('entreno'); },
  abre(x){ ui.abre=abierto(sesHoy())===x.k?-1:x.k; render(); },
  serie(x){ const s=sesHoy(), q0=s.ex[x.k], z=q0.s[x.i], e=exDe(q0); let r0=z.r;
    if (!z.ok) { if (conPeso(e)&&e.w!=='pc'&&z.w==null) { $('#w-'+x.k+'-'+x.i).focus(); return aviso('Escribe el peso que usaste. Las demás series lo copian.'); } if (!(r0>0)) r0=meta(q0,+x.i,sug(s,x.k,D())); }
    const ok=z.ok?0:1; ses(s=>{ const q=s.ex[x.k], z=q.s[x.i]; z.ok=ok; if (ok) { z.r=r0; if (s.pd) reanuda(s); if (s.cal==null&&!Object.values(s.ex).some(y=>y.d||y.s.some(k=>k!==z&&k.ok))) s.cal=0; for (let j=+x.i+1;j<q.s.length;j++) if (!q.s[j].ok&&z.w!=null) q.s[j].w=z.w; if (q.s.every(z=>z.ok)) cierraEj(s,x.k); } else { q.fin=0; q.d=null; } });
    const n=sesHoy(), q=n.ex[x.k]; ui.abre=ok&&listoEx(q)?null:x.k; if (ok) { $('#aviso').hidden=true; if (hechos(n)<Object.keys(n.ex).length) descansa(q.rest); else { ui.timer=null; aviso('Ya no quedan ejercicios. Termina la rutina cuando quieras.'); } } render(); if (ok&&listoEx(q)) alAbierto(); },
  finej(x){ const s=sesHoy(), ya=listoEx(s.ex[x.k]); ses(s=>{ const q=s.ex[x.k]; if (ya) { q.fin=0; q.d=null; if (!libreZ(q)) q.s.forEach((z,i)=>{ if (q.s.every(k=>k.ok)&&i===q.s.length-1) z.ok=0; }); } else { if (s.pd) reanuda(s); cierraEj(s,x.k); } }); ui.abre=ya?x.k:null; const n=sesHoy(), q=n.ex[x.k]; if (ui.timer&&ui.timer.de==='circ'&&ui.timer.k===x.k) ui.timer=null; if (!ya) { const hs=q.s.filter(z=>z.ok).length||(libreZ(q)?1:0); if (hechos(n)<Object.keys(n.ex).length&&hs) descansa(q.rest); else if (hechos(n)===Object.keys(n.ex).length) { ui.timer=null; aviso('Ya no quedan ejercicios. Termina la rutina cuando quieras.'); } else if (!hs) aviso('Lo cerré sin series hechas.'); } render(); if (!ya) alAbierto(); },
  fincal(){ ses(s=>{ if (s.cal==null) { if (s.pd) reanuda(s); s.cal=enEj(s); } else s.cal=null; }); ui.abre=null; render(); alAbierto(); },
  pausases(){ ses(s=>{ if (s.pd) reanuda(s); else s.pd=Date.now(); }); ui.timer=null; $('#reloj').hidden=true; render(); },
  ira(x){ document.getElementById(x.x).scrollIntoView({behavior:media.matches?'auto':'smooth',block:'start'}); }, ver(x){ ve(x.v); }, verpesas(){ ui.sub='pesas'; ve('entreno'); }, fil(x){ ui.fil=x.v; render(); }, mas(){ ui.mas=!ui.mas; render(); },
  zabre(){ ui.rz={txt:''}; abre('rutina'); }, zcorrige(){ ui.rz.ver=0; abre('rutina'); }, zusa(x){ const q=rutinas().find(q=>String(q.id)===x.id); ui.rz={txt:q.txt,id:q.id,ver:1}; abre('rutina'); },
  zmanda(){ if (!foto) return; try { localStorage.setItem('hoytoca.lee',Date.now()); } catch(e) {} const est=t=>{ const e=$('#z-est'); if (e) e.textContent=t; }, d={files:[foto.file],text:PIDE}, amano=()=>est('Las instrucciones ya están copiadas. Abre Claude, adjunta la foto y pégalas.');
    try { navigator.clipboard.writeText(PIDE).catch(()=>{}); } catch(e) {} // se copia por si la app de destino descarta el texto
    if (navigator.canShare&&navigator.canShare(d)) navigator.share(d).then(()=>est('Cuando Claude responda, copia el texto y vuelve.')).catch(e=>{ if (e.name!=='AbortError') amano(); }); else amano(); },
  async zpega(){ let t=''; try { t=await navigator.clipboard.readText(); } catch(e) {} if (!ui.dlg||ui.dlg.n!=='rutina') return; const c=$('#z-txt'); if (!t.trim()) { $('#z-est').textContent='Mantén presionado el cuadro de abajo y elige Pegar.'; return c.focus(); } c.value=t; ui.rz.txt=t; const r=F.rutina(); if (r) $('#dlg-e').textContent=r; },
  zguarda(){ guardaRut(); cierra(); aviso('Rutina guardada. Está en «Hacer la rutina del entrenador».'); render(); }, zborra(x){ const a=rutinas(); Store.set('perfil','ruts',a.filter(q=>String(q.id)!==x.id)); cierra(); aviso('Rutina borrada.',()=>Store.set('perfil','ruts',a)); render(); },
  zempieza(){ const d=D(); if (sesHoy(d)) return; const r=leeRutina(ui.rz.txt,P.sex), u=unidad(); if (!r.b.length) return; guardaRut(); Store.setDia(d,'ses',{id:'Z',n:r.n||SES.Z.n,u,ini:Date.now(),par:0,pd:0,cal:null,desc:0,...(r.cal.length?{calL:r.cal}:{}),ex:sesionZ(r,dias(),d,u)}); ui.abre=null; ui.rz=null; foto=null; cierra(); ui.sub='pesas'; ve('entreno'); },
  zreloj(x){ const s=sesHoy(), q=s.ex[x.k]; if (s.pd||s.cal==null) ses(s=>{ if (s.pd) reanuda(s); if (s.cal==null) s.cal=enEj(s); }); audio(); const n=q.f==='emom'?Math.max(1,Math.round(q.min*60/q.cada)):q.v, c=[['Prepárate',10],...(q.f==='amrap'?[['AMRAP',q.min*60]]:q.f==='emom'?Array.from({length:n},(_,i)=>[(q.cada===60?'Minuto ':'Ronda ')+(i+1)+' de '+n,q.cada]):Array.from({length:n},(_,i)=>[['Trabajo '+(i+1)+' de '+n,20],['Descanso',10]]).flat().slice(0,-1))]; ui.abre=x.k; ui.timer={de:'circ',f:q.f,k:x.k,ini:Date.now(),cola:c,i:0,n:c[0][0],tot:c[0][1],fin:Date.now()+c[0][1]*1000}; $('#aviso').hidden=true; render(); tic(); },
  zronda(x){ ses(s=>{ if (s.pd) reanuda(s); const q=s.ex[x.k], pri=s.cal==null; if (pri) s.cal=enEj(s); const t=pri?0:Math.max(1,enEj(s)-sum(q.s.filter(z=>z.ok),z=>z.t||0)); if (libreZ(q)) q.s.push({ok:1,t}); else { const z=q.s.find(z=>!z.ok); if (z) { z.ok=1; z.t=t; } if (q.s.every(z=>z.ok)) cierraEj(s,x.k); } });
    const n=sesHoy(), q=n.ex[x.k], fin=listoEx(q), reloj=ui.timer&&ui.timer.de==='circ'; ui.abre=fin?null:x.k; $('#aviso').hidden=true; if (fin&&hechos(n)===Object.keys(n.ex).length) { ui.timer=null; aviso('Ya no quedan ejercicios. Termina la rutina cuando quieras.'); } else if (fin) descansa(q.rest); else if (q.d0&&!reloj) descansa(q.d0); render(); if (fin) alAbierto(); },
  zmenos(x){ ses(s=>{ const q=s.ex[x.k]; if (libreZ(q)) q.s.pop(); else { const l=q.s.filter(z=>z.ok), z=l[l.length-1]; if (z) { z.ok=0; delete z.t; } } q.fin=0; q.d=null; }); ui.abre=x.k; render(); },
  masserie(x){ ses(s=>{const l=s.ex[x.k].s;l.push({w:l.length?l[l.length-1].w:null,r:null,ok:0});}); ui.abre=x.k; render(); }, menosserie(x){ ses(s=>{s.ex[x.k].s.pop();}); ui.abre=x.k; render(); },
  ponej(x){ const sid=sidHoy(), d=D(); guardaP({...P,swaps:{...(P.swaps||{}),[swKey(P,sid,x.i,d)]:x.e}}); if (sesHoy()) { const k=x.i, u=sesHoy().u, n=session(P,sid,d).l.find(q=>q.i===+k); ses(s=>{const q=s.ex[k], e=exById[x.e]; q.x=x.e; if (n&&n.e.id===x.e) Object.assign(q,{lo:n.lo,hi:n.hi,rest:n.rest,rir:n.rir}); const g=suggest(dias(),slotDe(s,k),d,u,s.desc); q.s=q.s.map(()=>({w:conPeso(e)?g.w??(e.w==='pc'?0:null):null,r:null,ok:0}));}); ui.abre=k; } cierra(); render(); },
  termina(){ const m=num($('#v-dur').value), a=Math.max(1,Math.round(transcurrido(sesHoy())/60)); ses(s=>{ if (s.pd) reanuda(s); $('#aviso').hidden=true; s.done=1; s.fin=Date.now(); s.dur=m>0&&m<=600&&Math.round(m)!==a?Math.round(m*60):null; }); ui.timer=null; tic(); marca('ent'); cierra(); render(); scrollTo(0,0); }, reabrir(){ ses(s=>{ s.par=(s.par||0)+Math.max(0,Date.now()-(s.fin||Date.now())); s.done=0; s.fin=null; s.dur=null; }); ui.abre=null; render(); scrollTo(0,0); },
  quitavid(x){ const a=P.vids, v={...a}; delete v[x.e]; guardaP({...P,vids:v}); cierra(); aviso('Video quitado.',()=>guardaP({...P,vids:a})); render(); },
  descarta(){ const d=D(), a=clone(sesHoy()); Store.setDia(d,'ses',null); ui.timer=null; cierra(); aviso('Rutina descartada.',()=>Store.setDia(d,'ses',a)); render(); },
  listo(){ if (alto.open&&alto.prueba) { clearTimeout(altoT); calla(); alto.close(); return; } sinAlerta(); tic(); if (ui.dlg&&Object.values(ui.dlg.v).some(Boolean)||!ui.dlg&&ui.v==='entreno'&&ui.sub==='pesas') return; cierra(); ui.sub='pesas'; ve('entreno'); alAbierto(); },
  tono(x){ Store.set('perfil','tono',x.v); abre('tono'); $('#to-'+x.v).focus(); }, pruebatono(){ audio(); alerta(D(),1); },
  mas30(){ if (!ui.timer&&ui.listo) { descansa(30); return; } if (ui.timer) { ui.timer.fin+=30000; ui.timer.tot+=30; tic(); } },
  saltar(){ const t=ui.timer; if (!t) return A.listo(); if (t.de!=='cardio') { ui.timer=null; $('#reloj').hidden=true; if (t.de==='circ') render(); return; } t.pausa=0; t.fin=Date.now(); if (!sigue(t)) return acaba(); if (enCrono()) render(); tic(); },
  pausar(){ const t=ui.timer; if (!t) return; if (t.pausa) { const m=Date.now()-t.pd; t.par=(t.par||0)+m; t.fin=Date.now()+t.pausa; t.pausa=0; } else { t.pausa=Math.max(1,t.fin-Date.now()); t.pd=Date.now(); } render(); tic(); }, paracrono(){ acaba(); },
  sub(x){ ui.sub=x.v; render(); }, vercardio(){ ui.sub='cardio'; ui.modo=null; ve('entreno'); }, modo(x){ ui.modo={t:x.t,m:x.m||null}; render(); },
  crono(x){ const q=cardioRx(P,x.t,D(),x.m); audio(); const p=q.pasos; ui.timer={de:'cardio',t:x.t,m:x.m,ini:Date.now(),cola:p,i:0,n:p[0][0],tot:p[0][1],fin:Date.now()+p[0][1]*1000}; render(); tic(); scrollTo(0,0); },
  quitacar(x){ const d=D(), a=clone(carHoy(d)); Store.setDia(d,'car',a.filter(c=>String(c.id)!==x.id)); aviso('Cardio quitado.',()=>Store.setDia(d,'car',a)); render(); },
  metric(x){ ui.metric=x.id; render(); },
  borrapeso(x){ const a=clone(Store.dia(x.d)); for (const k of ['w','bf','mm']) Store.setDia(x.d,k,null); cierra(); aviso('Registro borrado.',()=>{for (const k of ['w','bf','mm']) Store.setDia(x.d,k,a[k]);}); render(); },
  aplica(x){ guardaP({...P,adj:(P.adj||0)+(+x.adj),pasosx:(P.pasosx||0)+(+x.pasos),lastRev:hoy()}); cierra(); aviso(+x.adj?'Ajuste aplicado: '+nf(T(hoy()).k)+' kcal al día.':+x.pasos?'Nueva meta: '+nf(T(hoy()).pasos)+' pasos.':'Listo. Nos vemos en una semana.'); render(); },
  pausa(){ guardaP({...P,pausa:addDays(hoy(),9),lastRev:hoy()}); cierra(); aviso('Diez días en mantenimiento. Las porciones ya cambiaron.'); render(); }, finpausa(){ guardaP({...P,pausa:null}); cierra(); render(); },
  editar(){ ui.draft=clone({...nuevoD(),...P,et:etapa(P,hoy()).id}); ui.paso=0; ui.err=''; cierra(); render(); scrollTo(0,0); },
  opc(x){ const v=x.v; ui.draft[x.f]=/^\d+$/.test(v)?+v:v; ui.err=''; render(); }, multi(x){ const v=/^\d+$/.test(x.v)?+x.v:x.v, l=ui.draft[x.f]; ui.draft[x.f]=l.includes(v)?l.filter(z=>z!==v):[...l,v]; ui.err=''; render(); },
  atras(){ ui.err=''; if (ui.paso) ui.paso--; else ui.draft=null; render(); scrollTo(0,0); },
  sigue(){ const x=limpiaD(); ui.err=ui.paso===0?validaT(x):ui.paso===2&&(x.days.length<2||x.days.length>6)?'Elige entre 2 y 6 días de pesas.':''; if (ui.err) return render(); if (ui.paso<4) { ui.paso++; render(); return scrollTo(0,0); }
    const cambio=P&&['sex','age','h','w','act','pace'].some(k=>P[k]!==x[k]); const q={...(P||{}),...x,start:P?P.start:hoy(),adj:P&&!cambio?P.adj||0:0,swaps:P&&P.place===x.place?P.swaps||{}:{}}; const nuevoPlan=!P; if (!P||etapa(P,hoy()).id!==x.et) q.ci=hoy(); else { q.et=P.et; q.ci=P.ci; } guardaP(q); ui.draft=null; ui.paso=0; nota=''; if (nuevoPlan&&!Store.dia(hoy()).w) Store.setDia(hoy(),'w',x.w); ve('hoy'); render(); scrollTo(0,0); if (!nuevoPlan) aviso('Plan actualizado.'); },
  copiaresp(){ const t=Store.exporta(); Store.set('perfil','resp',hoy()); copia(t,'Respaldo copiado. Pégalo en una nota.'); }, copiares(){ copia(ROL+'\n\nDATOS\n'+contexto()+'\n\nMi pregunta: ','Resumen copiado. Pégalo en un chat con Claude.'); },
  borratodo(){ Store.borra(); P=null; ui={...ui,v:'hoy',d:null,draft:null,paso:0,chat:'',timer:null,metric:'w'}; cierra(); render(); scrollTo(0,0); },
  pregunta(x){ pregunta(x.q); }, alto(){ pidiendo&&pidiendo.abort(); }, limpiachat(){ Store.set('perfil','chat',[]); render(); }
};
// guarda la rutina para repetirla; si ya estaba, la sube al principio
function guardaRut() { const z=ui.rz, r=leeRutina(z.txt,P.sex), l=rutinas().filter(q=>q.id!==z.id&&q.txt.trim()!==z.txt.trim()); Store.set('perfil','ruts',[{id:Date.now(),n:r.n||'Rutina del '+corta(D()),txt:z.txt.trim().slice(0,4000),d:hoy()},...l].slice(0,40)); }
// achica la foto y le quita ubicación y demás datos antes de compartirla
async function leeFoto(f) {
  if (!f) return; const url=URL.createObjectURL(f);
  try { const im=new Image(); im.src=url; await im.decode(); const k=Math.min(1,1800/Math.max(im.naturalWidth,im.naturalHeight)), c=document.createElement('canvas'); c.width=Math.round(im.naturalWidth*k); c.height=Math.round(im.naturalHeight*k); c.getContext('2d').drawImage(im,0,0,c.width,c.height); const b=await new Promise(z=>c.toBlob(z,'image/jpeg',.86)); if (!b) throw 0; if (foto) URL.revokeObjectURL(foto.url); foto={file:new File([b],'rutina.jpg',{type:'image/jpeg'}),url:URL.createObjectURL(b)}; if (ui.dlg&&ui.dlg.n==='rutina') { ui.rz.txt=$('#z-txt').value; abre('rutina'); $('#z-man').focus(); } }
  catch(e) { const x=$('#dlg-e'); if (x) x.textContent='No pude abrir esa foto. Prueba con otra.'; } finally { URL.revokeObjectURL(url); }
}
const F = {
  quin(){ const d=$('#v-qd').value; if (!/^\d{4}-\d\d-\d\d$/.test(d)||d<hoy()||d>addDays(hoy(),30)) return 'Elige un día entre hoy y los próximos 30.'; const antes=P, q=mueveQuin(P,hoy(),d); if (q===P.quin) return d===menuQ(P,hoy()).b.d?'Tu quincena ya empezó ese día. Elige otro.':''; guardaP({...P,quin:q}); ui.lq=null; aviso(d===hoy()?'Tu quincena empieza hoy.':'La siguiente quincena empieza el '+corta(d)+'.',()=>guardaP(antes)); },
  agua(){ const n=num($('#v-agua').value.replace(/[,\s](?=\d{3}\b)/g,''))||0, m=num($('#v-meta').value.replace(/[,\s](?=\d{3}\b)/g,'')); if (n<0||n>10000) return 'Escribe el agua en mililitros, por ejemplo 1500.'; if (!(m>=500&&m<=6000)) return 'La meta va en mililitros, entre 500 y 6,000.'; Store.setDia(D(),'agua',Math.round(n)); if (m!==metaAgua()) guardaP({...P,agua:Math.round(m)}); aviso('Agua guardada.'); },
  rutina(){ const t=$('#z-txt').value; if (!t.trim()) return 'Escribe la rutina o pega la respuesta de Claude.'; if (t.trim().startsWith(PIDE.slice(0,40))) return 'Esas son las instrucciones. Copia la respuesta de Claude y vuelve a pegar.'; const r=leeRutina(t,P.sex); if (!r.b.length) return 'No encontré ejercicios. Escribe uno por renglón, por ejemplo: Back Squat 5x5 80 kg.'; try { localStorage.removeItem('hoytoca.lee'); } catch(e) {} ui.rz={...ui.rz,txt:t,ver:1}; abre('rutina'); return ''; },
  cardio(f){ const min=num($('#v-min').value), km=$('#v-km')?num($('#v-km').value):null, rpe=num($('#v-rpe').value), fc=num($('#v-fc').value); if (!(min>=1&&min<=600)) return 'Escribe los minutos, por ejemplo 35.'; if (km!=null&&!(km>0&&km<=300)) return 'La distancia va en kilómetros, por ejemplo 5.2.'; if (rpe!=null&&!(rpe>=1&&rpe<=10)) return 'El esfuerzo va del 1 al 10.'; if (fc!=null&&!(fc>=40&&fc<=230)) return 'Revisa el pulso.'; mut(D(),'car',a=>[...(a||[]),{id:Date.now(),t:f.dataset.t,m:$('#v-m')?$('#v-m').value:null,min:Math.round(min),km,rpe,fc}]); marca('car'); ui.modo=null; if (ui.timer&&ui.timer.de==='cardio') ui.timer=null; aviso('Cardio guardado.'); },
  peso(f){ const d=f.dataset.d, w=num($('#v-w').value), bf=num($('#v-bf').value), mm=num($('#v-mm').value), mu=$('#v-mu').value; if (w==null&&bf==null&&mm==null) return 'Escribe al menos un dato.'; if (w!=null&&!(w>=30&&w<=300)) return 'El peso va en kilos, por ejemplo 87.4.'; if (bf!=null&&!(bf>=2&&bf<=70)) return 'La grasa va en porcentaje, entre 2 y 70.'; if (mm!=null&&!(mm>0&&mm<=150)) return 'Revisa el dato de músculo.';
    const a=clone(Store.dia(d)), prev=weights(dias()).filter(x=>x.d<d).pop(); Store.setDia(d,'w',w); Store.setDia(d,'bf',bf); Store.setDia(d,'mm',mm); if (mu!==(P.mu||'%')) guardaP({...P,mu}); if (w) marca('peso'); aviso(prev&&w&&Math.abs(prev.w-w)>4?'Guardado. Cambió '+n1(Math.abs(prev.w-w))+' kg desde el último: revisa que esté bien.':'Peso guardado.',()=>{for (const k of ['w','bf','mm']) Store.setDia(d,k,a[k]);}); },
  medidas(f){ const m={}; for (const [k,n] of MED) { const t=$('#v-'+k).value.trim(); if (!t) continue; const v=num(t); if (!(v>=10&&v<=220)) return n+': escribe centímetros, por ejemplo 92.5.'; m[k]=v; } if (!Object.keys(m).length&&!Store.dia(f.dataset.d).med) return 'Llena al menos una medida.'; Store.setDia(f.dataset.d,'med',m); aviso('Medidas guardadas.'); },
  video(f){ const u=ttUrl($('#v-url').value.trim()); if (!u) return 'Pega un enlace de TikTok, por ejemplo https://vm.tiktok.com/ZM…'; guardaP({...P,vids:{...(P.vids||{}),[f.dataset.e]:u}}); aviso('Video guardado para '+(exById[f.dataset.e]?exById[f.dataset.e].n:nomZ(f.dataset.e))+'.'); },
  pasos(){ const n=num($('#v-steps').value.replace(/[,.\s](?=\d{3}\b)/g,'')); if (!(n>=0&&n<=100000)) return 'Escribe tus pasos, por ejemplo 8500.'; Store.setDia(D(),'steps',Math.round(n)); if (n>=T().pasos) marca('pasos'); aviso('Pasos guardados.'); },
  otra(f){ const k=num($('#v-k').value), p=num($('#v-p').value)||0, n=$('#v-n').value.trim()||'Comida libre'; if (!(k>=0&&k<=6000)) return 'Escribe las calorías, aunque sean aproximadas.'; const x={n,k,p,c:0,f:0}, m=f.dataset.k; if (m) { mut(D(),'meals',q=>({...(q||{}),[m]:{r:q&&q[m]&&q[m].r||null,e:1,o:n,k,p,c:0,f:0}})); marca('m-'+m); } else mut(D(),'extra',q=>[...(q||[]),x]); aviso('Anotado.'); },
  respaldo(){ return restaura($('#v-r').value); }
};

// ---------- Pintar
function ve(v) { ui.v=v; ui.lista=false; if (v!=='comida'&&D()>hoy()) ui.d=null; if (location.hash!=='#'+v) { try { history.replaceState(null,'','#'+v); } catch(e) { location.hash=v; } } render(); scrollTo(0,0); }
function render() {
  const act=document.activeElement, id=act&&act.id, sel=act&&act.tagName==='INPUT'?[act.selectionStart,act.selectionEnd]:null, main=$('#main');
  const plan=!cargando&&(!P||ui.draft); if (plan&&!ui.draft) ui.draft=nuevoD(); if (P&&!plan&&!cargando) asegura();
  const tx=$('#main .tira'), corrido=tx&&tx.scrollLeft;
  document.body.classList.toggle('solo',!P||plan); $('#b-aj').hidden=!P||!!plan||ui.v==='hoy';
  if (cargando) return;
  if (!plan&&ui.d&&ui.d<P.start) ui.d=null;
  main.innerHTML=(Store.fallo()?vFalla():'')+(plan?vPlan():{hoy:vHoy,entreno:vEntreno,comida:vComida,progreso:vProgreso,coach:vCoach}[ui.v]());
  $('#tabs').innerHTML=VISTAS.map(([v,n,i])=>`<a href="#${v}" id="t-${v}" aria-label="${n}" ${v===ui.v?'aria-current="page"':''}>${ic(i)}<span>${n}</span></a>`).join('');
  dibuja(); soles(); luces();
  const tn=$('#main .tira:not(.auto)'), td=tn&&tn.querySelector('[aria-pressed=true]'); if (td) { tn.scrollLeft=corrido||0; const r=td.getBoundingClientRect(), t=tn.getBoundingClientRect(); if (r.left<t.left+8||r.right>t.right-8) tn.scrollLeft+=r.left-t.left-t.width/2+r.width/2; }
  if (id&&!dlg.open) { const e=document.getElementById(id); if (e&&e!==document.activeElement) { e.focus({preventScroll:true}); if (sel&&e.setSelectionRange) try { e.setSelectionRange(...sel); } catch(x) {} } }
}
const nombresV=VISTAS.map(x=>x[0]);
document.addEventListener('click',e=>{ const t=e.target.closest('nav a'); if (t) { e.preventDefault(); return ve(t.hash.slice(1)); } const b=e.target.closest('[data-a]'); if (b&&!b.disabled) A[b.dataset.a](b.dataset); regresa(); });
document.addEventListener('input',e=>{ const t=e.target;
  if (t.dataset.d&&ui.draft) ui.draft[t.dataset.d]=t.value;
  else if (t.dataset.s) ses(s=>{ s.ex[t.dataset.k].s[t.dataset.i][t.dataset.s]=t.dataset.s==='r'?(num(t.value)==null?null:Math.round(num(t.value))):num(t.value); });
  else if (t.dataset.z) ses(s=>{ const q=s.ex[t.dataset.k], n=num(t.value); if (t.dataset.z==='w') q.l[t.dataset.i].w=n; else q.ex=n==null?null:Math.round(n); });
  else if (t.id==='z-txt') ui.rz.txt=t.value; else if (t.id==='chat-t') ui.chat=t.value; else if (ui.dlg&&t.id&&t.type!=='file') ui.dlg.v[t.id]=t.value; });
// al salir de un campo se vuelve a dibujar, pero nunca a media pulsación: si no, el toque que sacó el foco se pierde
let dedo=0; for (const [n,v] of [['pointerdown',1],['pointerup',0],['pointercancel',0]]) document.addEventListener(n,()=>{ dedo=v; },true);
const pinta = () => dedo?setTimeout(pinta,60):render();
document.addEventListener('change',e=>{ const t=e.target; if (t.id==='z-foto') return void leeFoto(t.files[0]); if (t.id==='v-rf') return void (t.files[0]&&t.files[0].text().catch(()=>'').then(x=>{ const r=restaura(x); if (r) { t.value=''; $('#dlg-e').textContent=r; $('#dlg-e').scrollIntoView({block:'nearest'}); return; } cierra(); render(); scrollTo(0,0); })); if (t.dataset.c==='rango') { ui.rango=+t.value; render(); } if (t.dataset.s==='w') setTimeout(pinta,60); });
document.addEventListener('focusin',e=>{ if (e.target.dataset&&(e.target.dataset.s||e.target.dataset.z)) e.target.select(); });
document.addEventListener('submit',e=>{ e.preventDefault(); if (e.target.id==='f-chat') return pregunta($('#chat-t').value); const r=F[e.target.dataset.f](e.target); if (r) { $('#dlg-e').textContent=r; $('#dlg-e').scrollIntoView({block:'nearest'}); return; } if (e.target.dataset.f==='rutina') return; cierra(); render(); });
addEventListener('hashchange',()=>{ const v=location.hash.slice(1); if (nombresV.includes(v)&&v!==ui.v) ve(v); });
let anc=innerWidth; addEventListener('resize',()=>{ if (innerWidth!==anc) { anc=innerWidth; dibuja(); } });
let ultimo=hoy(); addEventListener('visibilitychange',()=>{ if (document.visibilityState==='visible') { if (Store.fallo()&&Store.reintenta()&&!ui.dlg) render(); regresa(); } if (document.visibilityState==='visible'&&hoy()!==ultimo) { ultimo=hoy(); ui.d=null; if (!ui.dlg) render(); } });

// ---------- Arranque
function escribiendo() { const a=document.activeElement; return ui.dlg||a&&/^(INPUT|TEXTAREA)$/.test(a.tagName); }
Store.alCambiar(()=>{ const q=Store.get('perfil','p')||null; const llego=!P&&q; P=q; if (llego) { ui.draft=null; nota=''; } if (llego||!escribiendo()) render(); });
let falT=0; Store.alFallar(()=>{ clearTimeout(falT); falT=setTimeout(()=>{ aviso('No se pudo guardar en el teléfono.'); if (!escribiendo()) render(); },0); });
async function inicia(prev) {
  if (Store.roto()) nota='No pude leer los datos guardados en este teléfono. Si tienes un respaldo, toca «Ya tengo un respaldo».';
  if (prev&&prev.ui) ui={...ui,...prev.ui,dlg:null}; const v=location.hash.slice(1); if (nombresV.includes(v)) ui.v=v;
  P=Store.get('perfil','p')||null; const puede=!!(window.claude&&window.claude.use);
  if (!P&&puede&&!ui.draft) { cargando=true; render(); const r=await Promise.race([Store.conecta(),new Promise(z=>setTimeout(()=>z('lento'),9000))]); cargando=false; P=Store.get('perfil','p')||null; if (!P&&r!=='ok'&&r!=='sin') nota='No pude revisar si ya tenías datos guardados. Si ya habías armado tu plan, recarga la página cuando tengas conexión.'; render(); }
  else { render(); if (puede) Store.conecta(); }
  if (prev&&prev.ui&&prev.ui.dlg&&P&&V[prev.ui.dlg.n]) try { abre(prev.ui.dlg.n,prev.ui.dlg.x,prev.ui.dlg.v); } catch(e) {}
  if (P&&!ui.dlg&&!sesHoy(hoy())) try { if (Date.now()-(+localStorage.getItem('hoytoca.lee')||0)<18e5) { ui.d=null; ui.sub='pesas'; ve('entreno'); A.zabre(); $('#z-est').textContent='¿Ya copiaste la respuesta de Claude? Toca «Pegar respuesta».'; } } catch(e) {}
  if (puede) { sample=await window.claude.use('sample'); if (sample&&ui.v==='coach'&&!escribiendo()) render(); }
}
const hot=window.claude&&window.claude.hot;
if (hot&&hot.snapshot) hot.snapshot(()=>({ui}));
if (hot&&hot.ready) hot.ready(inicia); else inicia(hot&&hot.data);
}
