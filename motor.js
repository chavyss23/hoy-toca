// Motor de la app: funciones puras. No toca la pantalla ni el guardado.
const DIA = 864e5;
const pad = n => String(n).padStart(2,'0');
const iso = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const fromIso = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y,m-1,d,12); };
const addDays = (s,n) => { const d = fromIso(s); d.setDate(d.getDate()+n); return iso(d); };
const diffDays = (a,b) => Math.round((fromIso(b)-fromIso(a))/DIA);
const dayNum = s => { const d = fromIso(s); return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DIA); };
const clamp = (x,a,b) => Math.min(b,Math.max(a,x));
const sum = (a,f) => a.reduce((t,x)=>t+(f?f(x):x),0);

const PASOS = {1:{k:1.3,p:4000,n:'Menos de 5,000'},2:{k:1.4,p:6500,n:'5,000 a 8,000'},3:{k:1.52,p:9500,n:'8,000 a 11,000'},4:{k:1.65,p:12000,n:'Más de 11,000'}};
const RITMO = {suave:{r:.005,n:'Suave',d:'0.5% de tu peso por semana'},medio:{r:.0075,n:'Medio',d:'0.75% por semana'},firme:{r:.01,n:'Firme',d:'1% por semana'}};

const minMeta = h => Math.ceil(18.5*(h/100)**2*2)/2;

// Energía y macros. Mifflin-St Jeor, actividad por pasos y días de pesas, déficit limitado.
function targets(p, date) {
  const bmr = 10*p.w + 6.25*p.h - 5*p.age + (p.sex==='h' ? 5 : -161);
  const tdee = bmr*(PASOS[p.act].k + .025*p.days.length + .015*(p.cs||0));
  const ref = Math.min(p.w, 27*(p.h/100)**2);            // evita inflar proteína y grasa con IMC alto
  const piso = Math.min(tdee, p.sex==='h' ? 1500 : 1200);
  const quiero = p.w*RITMO[p.pace].r*7700/7;
  const def = Math.min(quiero, tdee*.25);
  const mant = (p.med && !p.medok) || (p.pausa && date && date<=p.pausa);
  let k = mant ? tdee : Math.max(piso, tdee-def+(p.adj||0));
  k = Math.round(k/10)*10;
  const pr = Math.round(ref*2/5)*5;
  const fa = Math.round(Math.max(ref*.8, k*.22/9)/5)*5;
  const cb = Math.max(40, Math.round((k-pr*4-fa*9)/4/5)*5);
  const ritmo = mant ? 0 : Math.max(0,(tdee-k)*7/7700);
  return {k,p:pr,f:fa,c:cb,fib:Math.round(k*14/1000),tdee:Math.round(tdee/10)*10,piso:Math.round(piso),mant:!!mant,ritmo,
    recortado:!mant && quiero>tdee*.25+1, enPiso:!mant && k<=piso+5,
    sem: ritmo>0 ? Math.ceil((p.w-p.goal)/ritmo) : null,
    pasos:Math.min(12000, PASOS[p.act].p+2000)+(p.pasosx||0)};
}

const SLOTS = {
  3:[['des','Desayuno','d',.3,8],['com','Comida','c',.4,14],['cen','Cena','n',.3,20]],
  4:[['des','Desayuno','d',.25,8],['com','Comida','c',.35,14],['col','Colación','x',.15,17],['cen','Cena','n',.25,20]],
  5:[['des','Desayuno','d',.25,8],['med','Media mañana','x',.1,11],['com','Comida','c',.3,14],['col','Colación','x',.1,17],['cen','Cena','n',.25,20]]
};
const REFK = {d:500,c:650,n:500,x:220};
const roundFood = (id,g) => {
  const f = FOODS[id];
  if (f.u) { const st = f.u[3]||1; return Math.max(st,Math.round(g/f.u[0]/st)*st)*f.u[0]; }
  const st = f.st||10; return Math.max(st,Math.round(g/st)*st);
};
const macros = items => { const t={k:0,p:0,c:0,f:0}; for (const [id,g] of items) for (const m in t) t[m]+=FOODS[id][m]*g/100; return t; };

// Resuelve los gramos de la proteína y el carbohidrato para llegar a las calorías y proteína de esa comida.
function solve(r, kt, pt) {
  const esc = clamp(kt/REFK[r.s],.5,1.5);
  const fix = Object.entries(r.x).map(([id,g]) => [id, FOODS[id].v ? g : roundFood(id,g*esc)]);
  const F = macros(fix), A = FOODS[r.p], C = FOODS[r.c];
  const kr = kt-F.k, pr = pt-F.p, det = (A.p*C.k-C.p*A.k)/100;
  let a = (pr*C.k-C.p*kr)/det;
  a = roundFood(r.p, clamp(a,A.r[0],A.r[1]));
  let c = clamp((kr-a*A.k/100)*100/C.k, C.r[0], C.r[1]);
  c = roundFood(r.c, c);
  const items = [[r.p,a],[r.c,c],...fix];
  return {r, items, ...macros(items)};
}
const okRecipe = (r,no) => ![r.p,r.c,...Object.keys(r.x)].some(id => FOODS[id].g.some(g => no.includes(g)));
const recipesFor = (type,no) => RECIPES.filter(r => r.s===type && okRecipe(r,no||[]));

const fitting = (list,kt,pt) => { const l=list.filter(r=>{const m=solve(r,kt,pt);return Math.abs(m.k/kt-1)<.1&&m.p>pt*.88;}); return l.length?l:list; };

function dayMenu(p, date, picks) {
  const t = targets(p,date), n = dayNum(date);
  let dk = 0, dp = 0;
  return SLOTS[p.meals].map(([key,label,type,frac,hour],i) => {
    const list = recipesFor(type,p.no);
    if (!list.length) return {key,label,type,hour,none:true,k:t.k*frac,p:t.p*frac,c:t.c*frac,f:t.f*frac,items:[]};
    const pick = picks && picks[key] && picks[key].r;
    const last = i===SLOTS[p.meals].length-1;             // la última comida absorbe los redondeos del día
    const kt = t.k*frac+(last?dk:dk*.5), pt = t.p*frac+(last?dp:dp*.5);
    const fit = fitting(list,kt,pt);
    const r = list.find(x=>x.id===pick) || fit[(n+i*2)%fit.length];
    const m = solve(r, kt, pt);
    dk += t.k*frac-m.k; dp += t.p*frac-m.p;
    return {key,label,type,hour,...m};
  });
}
function qty(id,g) {
  const f = FOODS[id];
  if (f.u) { const n=g/f.u[0], t=n===.5?'½':n%1?Math.floor(n)+'½':String(n); return t+' '+(n>1?f.u[2]:f.u[1])+' ('+Math.round(g)+' g)'; }
  if (id==='aceite') return g+' g ('+(g<=3?'½ cucharadita':g<=6?'1 cucharadita':g<=11?'2 cucharaditas':'1 cucharada')+')';
  return g+' g';
}
function groceries(p, from, days, picksOf) {
  const acc = {};
  for (let i=0;i<days;i++) { const d=addDays(from,i);
    for (const m of dayMenu(p,d,picksOf(d))) for (const [id,g] of m.items) acc[id]=(acc[id]||0)+g; }
  const by = {};
  for (const id in acc) { const f=FOODS[id], g=acc[id]*(f.b?f.b[0]:1);
    let q = f.u ? Math.ceil(g/f.u[0])+' '+(Math.ceil(g/f.u[0])>1?f.u[2]:f.u[1]) : g>=1000 ? (g/1000).toFixed(1)+' kg' : Math.ceil(g/10)*10+' g';
    if (f.b) q+=' '+f.b[1];
    (by[f.a]=by[f.a]||[]).push({id,n:f.sn,q}); }
  return Object.entries(by).map(([a,l])=>[a,l.sort((x,y)=>x.n.localeCompare(y.n,'es'))]);
}

// ---- Entrenamiento por etapas
const exById = Object.fromEntries(EX.map(e=>[e.id,e]));
const CICLO = sum(ETAPAS,e=>e.sem);
const semana = (p,date) => Math.max(0,Math.floor(diffDays(p.start,date)/7));
function etapa(p, date) {
  const i0 = Math.max(0,ETAPAS.findIndex(e=>e.id===(p.et||'h')));
  let w = (Math.max(0,Math.floor(diffDays(p.ci||p.start,date)/7)) + sum(ETAPAS.slice(0,i0),e=>e.sem)) % CICLO;
  const pos = w; let i = 0; while (w>=ETAPAS[i].sem) w-=ETAPAS[i++].sem;
  return {...ETAPAS[i],i,w,pos,desc:w===ETAPAS[i].sem-1};
}
const esDescarga = (p,date) => etapa(p,date).desc;
const puede = (e,p) => e.e.includes(p.place) && !e.av.some(a=>(p.les||[]).includes(a));
function candidates(pt, p, afines) {
  const de = q => EX.filter(e=>e.pt===q&&puede(e,p)).sort((a,b)=>(a.w==='maq')-(b.w==='maq'));
  const l = de(pt);
  if (afines) return [...new Set([pt,...(AFIN[pt]||[])])].flatMap(de);
  if (l.length||!AFIN[pt]) return l;
  for (const q of AFIN[pt]) { const m=de(q); if (m.length) return m; }
  return [];
}
const swKey = (p,sid,i,date) => etapa(p,date).id+sid+':'+i;
const CORE = ['cant','crot','cflex','carry'];
const durSlot = x => x.sets*(x.rest+40);
function session(p, sid, date) {
  const S = SES[sid], et = etapa(p,date), used = new Set(), out = [];
  S.l.forEach(([pt0,rol,pref,prio],i) => {
    const pt = Array.isArray(pt0)?pt0[et.i]:pt0, list = candidates(pt,p); if (!list.length) return;
    const sw = p.swaps && p.swaps[et.id+sid+':'+i], sx = sw&&exById[sw];
    let e = sx && puede(sx,p) && !used.has(sw) ? sx : list.find(x=>x.id===pref[et.i]&&!used.has(x.id));
    for (let j=0;j<list.length&&!e;j++) { const x=list[(et.i+i+j)%list.length]; if (!used.has(x.id)) e=x; }
    if (!e) return;
    used.add(e.id);
    let [sets,lo,hi,rest,rir] = ROL_RX[rol][et.id];
    if (et.id==='f' && rol==='M' && et.w>=2) rir = 1;
    if (p.exp===1 && sets>3) sets--;
    if (e.id==='tgu') { lo=1; hi=3; } else if (e.x && ['jump','throw'].includes(e.pt)) { lo=3; hi=5; } else if (e.x && rol==='S') { hi=Math.min(hi,8); lo=Math.min(lo,6); }
    if (e.id==='nord') { lo=4; hi=8; } else if (e.pt==='rear') { lo=12; hi=15; }
    if (e.id==='pm' && et.id==='f') sets=3;
    if (e.w==='seg') { lo=20; hi=45; } else if (e.m && rol!=='C') { lo=20; hi=30; } else if (!e.m && rol==='C') { lo=8; hi=12; }
    if (et.desc) { sets=Math.max(2,Math.round(sets*.6)); if (rir<3) rir=4; }
    out.push({i,rol,prio:et.id==='p'&&rol==='X'?1.5:prio,e,sets,lo,hi,rest,rir});
  });
  const max = p.mins*60-480; // deja 8 minutos para calentar
  // si falta tiempo se quita lo menos importante, pero siempre queda al menos un ejercicio de core
  while (out.length>3 && sum(out,durSlot)>max*1.08) {
    const core=out.filter(x=>CORE.includes(x.e.pt)), l=out.filter(x=>core.length>1||x!==core[0]);
    out.splice(out.indexOf(l.reduce((a,x)=>x.prio>a.prio?x:a)),1);
  }
  return {id:sid,n:S.n,l:out,desc:et.desc,et,min:Math.round((sum(out,durSlot)+480)/300)*5};
}
const medida = e => e.um?e.um:e.w==='seg'?'s':e.m?'m':'reps';

// ---- Cardio
const fcMax = p => Math.round(208-.7*p.age);
const modos = (p,t) => { const ok=m=>(!t||m.z.includes(t))&&!m.av.some(a=>(p.les||[]).includes(a)), f=MODOS.filter(m=>ok(m)&&(p.car||[]).includes(m.id)); return f.length?f:MODOS.filter(ok); };
// Reparte la semana: lo suave va en días sin pesas y lo intenso al terminar las pesas; siempre queda un día libre.
function semanaCardio(p, etId) {
  const libres=[0,1,2,3,4,5,6].filter(d=>!p.days.includes(d)), usa=libres.slice(0,Math.max(0,6-p.days.length)), out={}, tipos=CARDIO_ET[etId].slice(0,p.cs||0);
  const pesas=[1,3,0,2,4,5].map(i=>p.days[i]).filter(x=>x!=null);
  const pon=(t,ls)=>{ for (const l of ls) { const d=l.find(x=>out[x]===undefined); if (d!==undefined) { out[d]=t; return; } } };
  tipos.filter(t=>TIPOS[t].suave).forEach(t=>pon(t,[usa,pesas])); tipos.filter(t=>!TIPOS[t].suave).forEach(t=>pon(t,[pesas,usa]));
  return out;
}
const rep = (n,a) => Array.from({length:n},()=>a).flat();
function cardioRx(p, t, date, modoId) {
  const et=etapa(p,date), w=Math.min(et.w,3), d=et.desc, post=isTrain(p,date), list=modos(p,t), T=TIPOS[t], k=semana(p,date);
  const m = MODOS.find(x=>x.id===modoId)||(list.length?list[(k+['z2','tem','int','spr'].indexOf(t)+(fromIso(date).getDay()))%list.length]:MODOS[0]);
  const fc=f=>Math.round(fcMax(p)*f);
  let min, txt, pasos=null, cir=null;
  const cal=[['Calienta',300]], fin=[['Afloja',180]];
  if (t==='z2') { min=(post?20:30+w*5)-(d?5:0); txt=min+' minutos seguidos. Pulso aproximado: '+fc(.6)+' a '+fc(.72)+'.'; pasos=[['Zona 2',min*60]]; }
  else if (t==='tem') { const n=d?2:3; pasos=[...cal,...rep(n,[['Fuerte',480],['Suave',120]]),...fin]; txt=n+' bloques de 8 minutos con 2 suaves entre cada uno.'; }
  else if (t==='int') { const n=(d?4:6+Math.min(w,2)); pasos=[...cal,...rep(n,[['Duro',60],['Suave',90]]),...fin]; txt=n+' × 1 minuto duro con 90 segundos suaves. Pulso al final: cerca de '+fc(.9)+'.'; }
  else if (t==='spr') { const n=(d?5:7+Math.min(w,3)); pasos=[...cal,...rep(n,[['Sprint',12],['Recupera',78]]),...fin]; txt=n+' × 12 segundos al máximo con 78 de recuperación.'; }
  else { const l=CIRCUITOS.filter(c=>c.e.includes(p.place)&&!c.av.some(a=>(p.les||[]).includes(a))); cir=l[k%l.length]; min=cir.min; txt=cir.t+'.'; pasos=[['Prepárate',10],['Circuito',cir.min*60]]; }
  if (min==null) min=Math.round(sum(pasos,x=>x[1])/60);
  return {t,n:t==='cir'?'Circuito: '+cir.n.toLowerCase():T.n,m:t==='cir'?null:m,min,txt,d:T.d,pasos,cir,post,kcal:gasto(t==='cir'?9:m.met,min,p.w)};
}
const gasto = (met,min,kg) => Math.round((met-1)*kg*min/60/10)*10;
function cardioDe(p, date) { const t=semanaCardio(p,etapa(p,date).id)[(fromIso(date).getDay()+6)%7]; return t?cardioRx(p,t,date):null; }

const CONV = 2.20462;
const conv = (w,from,to) => from===to||w==null ? w : from==='kg' ? Math.round(w*CONV/2.5)*2.5 : Math.round(w/CONV/1.25)*1.25;
const incIn = (e,u) => e.w==='kb'&&u==='lb' ? 9 : u==='kg' ? e.inc : e.inc>=5 ? 10 : e.inc>=2 ? 5 : e.inc>0 ? 2.5 : 0;

// historial de un ejercicio, del más reciente al más viejo. days: {fecha:{ses}}
function history(days, exId, before) {
  const out = [];
  for (const d of Object.keys(days).sort().reverse()) {
    if (before && d>=before) continue;
    const s = days[d].ses; if (!s||!s.ex) continue;
    for (const k in s.ex) { const x=s.ex[k]; if (x.x!==exId||x.um&&exById[exId]) continue;
      const ok=(x.s||[]).filter(z=>z.ok&&z.r>0); if (ok.length) out.push({d,s:ok,u:s.u||'kg',desc:!!s.desc,z:!!x.z,lo:x.lo,hi:x.hi}); }
  }
  return out;
}
const e1 = (w,r) => w*(1+Math.min(r,15)/30);
function suggest(days, slot, date, u, desc) {
  const h0 = history(days,slot.e.id,date).filter(x=>!x.desc), propias = h0.filter(x=>!x.z), h = propias.length?propias:h0, e = slot.e; // lo que haces con tu entrenador no mueve la progresión de la etapa
  if (!h.length) return {w:null,why:e.w==='seg'?'Primera vez: aguanta con buena técnica y anota los segundos.':e.w==='pc'&&!e.inc?(e.x?'Pocas reps y todas al máximo.':'Primera vez: busca el rango con técnica limpia.'):e.x?'Primera vez: elige un peso que puedas mover rápido en todas las reps.':'Primera vez: elige un peso que te deje '+slot.rir+' repeticiones en reserva.'};
  const last = h[0], w = conv(Math.max(...last.s.map(x=>x.w||0)),last.u,u), inc = incIn(e,u);
  if (e.w==='seg') return {w:null,last,why:'Suma 5 segundos a la última vez.'};
  const step = e.w==='kb' ? (u==='kg'?4:9) : u==='kg' ? (e.w==='bar'?2.5:Math.min(inc||1,2.5)) : (e.w==='bar'?5:Math.min(inc||2.5,5));
  const red = x => Math.max(0,Math.round(x/step)*step);
  if (desc) return {w:w?red(w*.9):0,last,why:'Semana de descarga: menos series y cerca de 10% menos peso. Sales fresco para la etapa que sigue.'};
  const cambio = last.lo!=null && (last.lo!==slot.lo||last.hi!==slot.hi);
  if (cambio && w && !e.x && !e.m && e.w!=='pc') {
    const best = Math.max(...last.s.map(x=>e1(conv(x.w||0,last.u,u),x.r)));
    return {w:Math.max(step,Math.floor(best/(1+(slot.hi+slot.rir)/30)/step)*step),last,why:'Cambió el rango de reps. Este peso sale de tu última marca; ajústalo si se siente muy fácil.'};
  }
  const top = last.s.length>=2 && last.s.every(x=>x.r>=slot.hi), bajo = x => x.s[0].r<slot.lo;
  if (top && inc) return {w:e.w==='kb'?red(w+inc):w+inc,last,up:1,why:e.x?'Completaste todas. Si salieron rápidas, sube '+inc+' '+u+'.':w||e.w!=='pc'?'Llegaste al tope: sube '+inc+' '+u+'.':'Llegaste al tope de reps: agrega '+inc+' '+u+' de lastre.'};
  if (e.x) return {w,last,why:'Mismo peso, más velocidad. Corta la serie cuando se vuelva lenta.'};
  if (!cambio && h[1] && bajo(last) && bajo(h[1])) return {w:red(w*.93),last,why:'Dos sesiones por debajo del rango: baja un poco y recupera las reps.'};
  return {w,last,why:e.m?'Mismo peso. Busca unos metros más o pasos más firmes.':'Mismo peso. Busca una repetición más que la vez pasada.'};
}
function plates(w,u) {
  const bar = u==='kg'?20:45, set = u==='kg'?[25,20,15,10,5,2.5,1.25]:[45,35,25,10,5,2.5];
  let r=(w-bar)/2; const out=[]; if (r<0) return null;
  for (const p of set) while (r>=p-1e-6) { out.push(p); r-=p; }
  return {bar,out,rest:Math.round(r*200)/100};
}
function warmup(w,u,bar) {
  if (!w || !bar) return [];
  const b=u==='kg'?20:45, st=u==='kg'?2.5:5, r=x=>Math.max(b,Math.round(w*x/st)*st);
  return [[b,10],[r(.5),6],[r(.7),3],[r(.85),1]].filter((x,i,a)=>x[0]<w&&(!i||x[0]>a[i-1][0]));
}
function nextSession(p, days, date) {
  const list = SPLIT[p.days.length];
  const done = Object.keys(days).filter(d=>d<date && days[d].ses && days[d].ses.done && days[d].ses.id!=='Z').sort().pop();
  if (!done) return list[0];
  const i = list.indexOf(days[done].ses.id);
  return list[(i+1)%list.length];
}
const isTrain = (p,date) => p.days.includes((fromIso(date).getDay()+6)%7);

// ---- Medidas y composición
const MED = [
  ['cuello','Cuello','Debajo de la manzana de Adán, sin apretar.'],
  ['hombros','Hombros','Alrededor de la parte más ancha, brazos relajados.'],
  ['pecho','Pecho','A la altura de los pezones, al soltar el aire.'],
  ['cintura','Cintura','En la parte más angosta, sin meter la panza.'],
  ['abdomen','Abdomen','A la altura del ombligo, relajado.'],
  ['cadera','Cadera','En la parte más ancha de los glúteos, pies juntos.'],
  ['brazo','Brazo','Flexionado, en lo más grueso. Siempre el mismo lado.'],
  ['muslo','Muslo','A la mitad entre cadera y rodilla, de pie.'],
  ['pantorrilla','Pantorrilla','En lo más grueso, de pie.']
];
// Estimación de grasa con cinta (método de la Marina de EE. UU.): error típico de 3 a 4 puntos.
function navy(p, m) {
  if (!m) return null; const l=Math.log10; let v;
  if (p.sex==='h') { const a=m.abdomen||m.cintura; if (!(a>m.cuello)) return null; v=495/(1.0324-.19077*l(a-m.cuello)+.15456*l(p.h))-450; }
  else { const a=(m.cintura||m.abdomen)+m.cadera-m.cuello; if (!(a>0)) return null; v=495/(1.29579-.35004*l(a)+.221*l(p.h))-450; }
  return v>2&&v<65 ? Math.round(v*10)/10 : null;
}
const medDays = days => Object.keys(days).filter(d=>days[d].med&&Object.keys(days[d].med).length).sort();
const serie = (days,get) => Object.keys(days).sort().map(d=>({d,v:get(days[d])})).filter(x=>x.v>0);
// cambio de cintura en las últimas 2 a 6 semanas; negativo = bajó
function waist(days, date) {
  const s=serie(days,x=>x.med&&(x.med.abdomen||x.med.cintura)).filter(x=>x.d<=date), z=s[s.length-1];
  if (!z||diffDays(z.d,date)>10) return null;
  const a=s.filter(x=>{const n=diffDays(x.d,z.d);return n>=10&&n<=42;}).pop();
  return a ? {cm:Math.round((z.v-a.v)*10)/10,dias:diffDays(a.d,z.d)} : null;
}
const medDue = (days,date) => { const l=medDays(days).filter(d=>d<=date).pop(); return !l||diffDays(l,date)>=14; };

// ---- Peso y revisión semanal
const weights = days => Object.keys(days).filter(d=>days[d].w>0).sort().map(d=>({d,w:days[d].w}));
function avgWin(days,end,n=7) { const l=[]; for (let i=0;i<n;i++){const x=days[addDays(end,-i)]; if(x&&x.w>0)l.push(x.w);} return {n:l.length,v:l.length?sum(l)/l.length:null}; }
function adherence(p, days, date) {
  let plan=0, si=0, ent=0, entSi=0, kk=0, kn=0, car=0, carSi=0, carMin=0;
  for (let i=1;i<=7;i++) { const d=addDays(date,-i); if (d<p.start) continue; const x=days[d]||{};
    plan+=p.meals; const ms=Object.values(x.meals||{}).filter(m=>m.e===1); si+=ms.length;
    const k=sum(ms,m=>m.k||0)+sum(x.extra||[],e=>e.k||0); if (k>0){kk+=k;kn++;}
    if (isTrain(p,d)) ent++; if (x.ses&&x.ses.done) entSi++; if (cardioDe(p,d)) car++; if ((x.car||[]).length) {carSi++; carMin+=sum(x.car,c=>c.min||0);} }
  return {com:plan?si/plan:0, ent, entSi, k:kn?Math.round(kk/kn):null, kn, car, carSi, carMin};
}
function strengthTrend(days, date) {
  const m={};
  for (const d of Object.keys(days).sort()) { const s=days[d].ses; if(!s||!s.ex||s.desc||d>date) continue;
    for (const k in s.ex){const x=s.ex[k],e=exById[x.x]; if(!e||e.x||e.m||['seg','pc'].includes(e.w))continue; const b=Math.max(0,...(x.s||[]).filter(z=>z.ok&&z.w>0&&z.r>0).map(z=>e1(conv(z.w,s.u||'kg','kg'),z.r))); const l=m[x.x]; if(b&&!(x.z&&l&&b<l[l.length-1].v))(m[x.x]=l||[]).push({d,v:b});}}
  return m;
}
function review(p, days, date) {
  const t=targets(p,date), a=avgWin(days,date), b=avgWin(days,addDays(date,-7)), ad=adherence(p,days,date);
  const dias=diffDays(p.start,date), ci=waist(days,date), base={a,b,ad,t,dias,ci};
  if (t.mant) return {...base,tipo:'mant',tit:'Estás en mantenimiento',txt:'Tu objetivo ahora es sostener el peso. No hay ajuste que hacer.',adj:0};
  if (a.n<3||b.n<3) return {...base,tipo:'datos',tit:'Faltan pesajes para decidir',txt:'Necesito al menos 3 pesajes en cada una de las dos últimas semanas. Llevas '+a.n+' en esta y '+b.n+' en la anterior.',adj:0};
  const baja=b.v-a.v, pct=baja/a.v, meta=t.ritmo;
  const r={...base,baja,meta};
  if (dias<14) return {...r,tipo:'pronto',tit:'Todavía es pronto para ajustar',txt:'En las primeras dos semanas el peso se mueve sobre todo por agua. Sigue igual.',adj:0};
  if (pct>.012) return {...r,tipo:'rapido',tit:'Vas demasiado rápido',txt:'Estás perdiendo más de 1.2% de tu peso por semana. Suma 150 kcal para cuidar músculo y fuerza.',adj:150};
  if (baja>=meta*.6) return {...r,tipo:'bien',tit:'Vas en ritmo, no cambies nada',txt:'El promedio semanal baja como se planeó. Repite la semana.',adj:0};
  if (ci && ci.cm<=-1) return {...r,tipo:'recomp',tit:'El peso no baja, pero tu abdomen sí',txt:'Mide '+Math.abs(ci.cm)+' cm menos que hace '+ci.dias+' días. Estás perdiendo grasa aunque la báscula no lo muestre: no cambies nada.',adj:0};
  if (ad.com<.8) return {...r,tipo:'constancia',tit:'Primero la constancia, luego los números',txt:'Marcaste '+Math.round(ad.com*100)+'% de tus comidas. Bajar calorías ahora no arregla eso: apunta a 80% esta semana y revisamos.',adj:0};
  if (t.k-120<t.piso || t.tdee-(t.k-120)>t.tdee*.3) return {...r,tipo:'pasos',tit:'Mejor muévete más',txt:'Ya estás cerca del mínimo de calorías razonable. Suma 1,500 pasos al día en lugar de comer menos.',adj:0,pasos:1500};
  return {...r,tipo:'lento',tit:'Toca un ajuste pequeño',txt:'Fuiste constante y el peso casi no se movió. Baja 120 kcal al día.',adj:-120};
}
const reviewDue = (p,date) => diffDays(p.lastRev||p.start,date)>=7;
