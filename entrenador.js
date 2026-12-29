// Rutinas del entrenador: convierte texto (pizarrón, mensaje o respuesta de Claude) en bloques que la app puede guiar.
const claveEj = t => t.normalize('NFD').replace(/[\u0300-\u036f'’]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().split(' ').map(w=>/(?:ion|al|or)es$/.test(w)?w.slice(0,-2):w.length>2&&/[^s]s$/.test(w)?w.slice(0,-1):w).join(' ');
const ALIAS = {};
EX.forEach(e=>{ ALIAS[claveEj(e.n)]=e.id; });
Object.entries({
  sent:'sentadilla trasera,sentadilla con barra,barbell back squat,bs', fron:'sentadilla frontal,barbell front squat,fs', goblet:'sentadilla goblet,sentadilla copa,kb goblet squat', kbf:'double kb front squat,kb front squat', bulg:'sentadilla bulgara,bulgara,bulgarian squat,split squat bulgaro',
  pm:'peso muerto,conventional deadlift,barbell deadlift,dl', rdl:'peso muerto rumano,barbell rdl,barbell romanian deadlift', rdlm:'db rdl,db romanian deadlift,peso muerto rumano con mancuerna', rdl1:'single leg rdl,sl rdl,peso muerto a una pierna', trap:'hex bar deadlift,peso muerto con barra hexagonal', ht:'hip thrust,empuje de cadera',
  pcl:'cargada de potencia', hpc:'hang clean de potencia', psn:'arranque de potencia', pjk:'envion', pp:'pushpress', mil:'press militar,shoulder press con barra,overhead press,barbell strict press,barbell overhead press,press estricto', banca:'press banca,press de banca,press de pecho con barra,barbell bench press,bench', incm:'press inclinado con mancuerna,incline db press,incline db bench press', planm:'db bench press,press plano con mancuerna,press de banca con mancuerna', phm:'db shoulder press,press de hombro con mancuerna', kbp:'kb press,single arm kb press',
  sw2:'kb swing,swing,swing ruso,russian swing,russian kb swing,russian kettlebell swing,swing con kettlebell,swing con pesa rusa,balanceo con kettlebell', sw1:'single arm kb swing,one arm swing,swing a una mano', kcp:'kb clean and press,kb clean press,kettlebell clean and press', ksn:'kb snatch', dbs:'db snatch,snatch con mancuerna', tgu:'tgu,turkish getup,levantamiento turco', wind:'windmill', halo:'halo,kb halo',
  cajs:'salto al cajon,salto a la caja,salto de cajon', long:'salto largo,salto de longitud', mbs:'ball slam,slam ball,slam,azote de balon', mbr:'rotational throw',
  dom:'dominada,pullup,strict pull up', chin:'dominada supina,chinup', remb:'remo con barra,bent over row,barbell bent over row', rem1:'remo a una mano,one arm row,single arm db row,db row a una mano', remin:'remo invertido,ring row,australian pull up,remo en anilla', reneg:'remo renegado', jal:'jalon al pecho,pulldown,jalon', remp:'remo sentado,remo en polea,cable row', face:'facepull',
  fond:'fondo,fondo en paralela,ring dip', t2b:'t2b,ttb,toe to bar', colg:'knee raise,elevacion de rodilla,hanging knee tuck', rueda:'rueda abdominal,ab wheel,rollout', holl:'hollow', plan:'plancha lateral', pall:'pallof', vup:'v up',
  farm:'farmer walk,farmer,caminata de granjero,paseo de granjero', suit:'suitcase', rack:'front rack walk', ohc:'overhead walk', sled:'empuje de trineo,trineo,prowler', oso:'caminata de oso', step:'step up con kettlebell', walk:'kb walking lunge', latm:'elevacion lateral,db lateral raise', curlb:'curl con barra', mart:'curl martillo', trip:'extension de triceps en polea', prensa:'prensa,prensa de pierna', nord:'nordico'
}).forEach(([id,l])=>l.split(',').forEach(a=>{ ALIAS[claveEj(a)]=id; }));

const segundos = (a,b,u) => b!=null?+a*60+ +b:/^(m|'|’|′)/i.test(u||'')?+a*60:/^(s|"|”|″)/i.test(u||'')?+a:+a<=5?+a*60:+a;
const T_UN = "min(?:uto)?s?|m(?![a-z])|seg(?:undo)?s?|secs?|s(?![a-z])|['’′]{1,2}|[\"”″]";
const RE_DESC = new RegExp("(?:descans[oa]r?|desc\\.?|rest|pausa)\\s*(?:de|:)?\\s*(\\d{1,3})(?::(\\d\\d))?\\s*("+T_UN+")?(?:\\s*(?:entre|between)\\s+\\w+)?|(\\d{1,3})(?::(\\d\\d)|\\s*(?="+T_UN+"))\\s*("+T_UN+")?\\s*(?:de\\s*)?(?:descanso|rest)(?![a-z])",'i');
const descansoDe = m => m[1]!=null?segundos(m[1],m[2],m[3]):segundos(m[4],m[5],m[6]);
const RE_ESQ = /(?:^|[^\d:.,])(\d{1,3}(?:\s*[-–]\s*\d{1,3}){2,9})(?![\d:%])/;
const sinA = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const tituloZ = t => { t=t.replace(/\s+/g,' ').trim(); if (t.length>4&&t===t.toUpperCase()) t=t.toLowerCase().replace(/(^|[\s(-])([a-záéíóúñ])/g,(m,a,b)=>a+b.toUpperCase()); return t.charAt(0).toUpperCase()+t.slice(1); };

// Un renglón con un ejercicio: saca series, reps, peso, porcentaje, descanso y notas; lo que queda es el nombre.
function itemZ(linea, sexo) {
  let t=' '+linea.replace(/\s+/g,' ')+' '; const o={}, notas=[];
  const saca=(re,f)=>{ const m=t.match(re); if (!m||f(m)===false) return false; t=t.slice(0,m.index)+' | '+t.slice(m.index+m[0].length); return true; };
  saca(/\(\s*\?\s*\)|\?\s*$/,()=>{o.duda=1;});
  saca(/\bmin(?:uto)?\s*(\d{1,2}|impar(?:es)?|par(?:es)?|odd|even)\s*[:)-]/i,m=>{notas.push('minuto '+m[1].toLowerCase());});
  saca(RE_DESC,m=>{o.rest=descansoDe(m);});
  saca(/\btempo\s*:?\s*[\dx]+(?:[-.\s][\dx]+)*/i,m=>{notas.push(m[0].trim().toLowerCase());});
  saca(/(?:\bpor|\bc\/|\bcada|\bx)\s*(?:lado|pierna|brazo|mano)\b|\bc\/[ul]\b|\b(?:each|per)(?:\s*(?:side|leg|arm))?\b/i,()=>{o.lado=1;});
  saca(/(?:@|\bal?\b)?\s*(\d{2,3})(?:\s*[-–]\s*\d{2,3})?\s*%(?:\s*(?:del?\s*)?(?:tu\s*)?1?\s*rm\b)?/i,m=>+m[1]<=120?void(o.pc=+m[1]):false);
  saca(/@?\s*\b(?:rpe|rir)\s*:?\s*\d{1,2}(?:[.,]5)?(?:\s*-\s*\d{1,2})?/i,m=>{notas.push(m[0].replace('@','').trim().toUpperCase());});
  saca(/@?\s*(?:(?<![\d.,])([12])\s*[x×]\s*)?(\d{1,3}(?:[.,]\d{1,2})?)(?:\s*\/\s*(\d{1,3}(?:[.,]\d{1,2})?))?\s*(kgs?|kilos?|lbs?|libras?|#)(?![a-z])/i,m=>{ const v=sexo==='m'&&m[3]?m[3]:m[2]; o.w=parseFloat(v.replace(',','.')); o.u=/^k/i.test(m[4])?'kg':'lb'; if (m[1]==='2') notas.push('dos de '+v+' '+o.u); });
  saca(/(\d{1,2})\s*(?:[x×*]|series?\s*(?:de|x|al)|sets?\s*(?:of|de|x))\s*(?:max(?:imo|imas)?|fallo|amrap|amrep)\b(?:\s*reps?)?/i,m=>{o.sets=+m[1];o.lo=o.hi=10;notas.push('las que salgan');});
  saca(/(\d{1,2})\s*(?:[x×*]|series?\s*(?:de|x)|sets?\s*(?:of|de|x))\s*(\d{1,4})(?:\s*(?:-|–|a)\s*(\d{1,3})(?![\d:]))?(?:\s*(mts?\b|metros?\b|m(?![a-z])|cals?\b|calor[ií]as?\b|seg\w*|secs?\b|s(?![a-z])|["”″]|min(?:utos?)?\b|['’′]|reps?\b))?/i,m=>{ o.sets=+m[1]; o.lo=+m[2]; o.hi=+(m[3]||m[2]); unidadZ(o,m[4]); });
  if (!o.sets) saca(RE_ESQ,m=>{o.sch=m[1].split(/\s*[-–]\s*/).map(Number);o.lo=Math.min(...o.sch);o.hi=Math.max(...o.sch);});
  if (o.lo==null) saca(/(\d{1,3})\s*(pasos|steps)\b/i,m=>{o.lo=o.hi=+m[1];o.um='reps';notas.push('pasos');});
  if (!o.sets) saca(/(\d{1,2})\s*(?:series|sets)\b/i,m=>{o.sets=+m[1];});
  if (o.lo==null) saca(/(\d{1,2}):(\d\d)(?:\s*min\w*)?/,m=>{o.lo=o.hi=+m[1]*60+ +m[2];o.um='s';});
  if (o.lo==null) saca(/(\d{1,4}(?:[.,]\d{1,2})?)(?:\s*(?:-|–|a)\s*(\d{1,4}))?\s*(km\b|mts?\b|metros?\b|meters?\b|m(?![a-z])|cals?\b|calor[ií]as?\b|seg\w*|secs?\b|s(?![a-z])|["”″]|min(?:utos?)?\b|['’′]|reps?\b|repeticiones\b)/i,m=>{o.lo=parseFloat(m[1].replace(',','.'));o.hi=+(m[2]||o.lo);unidadZ(o,m[3]);});
  if (o.lo==null) saca(/[x×]\s*(\d{1,3})(?:\s*(?:-|–|a)\s*(\d{1,3}))?(?=\s)/i,m=>{o.lo=+m[1];o.hi=+(m[2]||m[1]);});
  if (o.lo==null) saca(/^[\s|]*(\d{1,3})(?:\s*(?:-|–|a)\s*(\d{1,3}))?\s+(?=[^\d\s|])/,m=>{o.lo=+m[1];o.hi=+(m[2]||m[1]);});
  if (o.lo==null) saca(/[\s:](\d{1,3})(?:\s*(?:-|–)\s*(\d{1,3}))?[\s|]*$/,m=>{o.lo=+m[1];o.hi=+(m[2]||m[1]);});
  t=t.replace(/\(([^)]*)\)/g,(m,a)=>{ if (/[a-z]{2}/i.test(a)) notas.push(a.trim()); return ' '; });
  const partes=t.split('|').map(x=>x.replace(/^[\s\-–•·*:.,;@+)x×]+(?![a-z])|^[\s\-–•·*:.,;@+)]+/i,'').replace(/[\s\-–:.,;@+(×]+$/,'').replace(/^(?:de|of|reps?)\s+/i,'').replace(/\s+(?:con|with|de|a|al|x|at)$/i,'').trim()).filter(x=>/[a-záéíóúñ]{2}/i.test(x)&&!/^(?:con|with|de|a|al|at|reps?|of|y|and|por|rm)$/i.test(x));
  const n=partes.shift()||''; notas.push(...partes); if (o.lado) notas.push('por lado');
  if (notas.length) o.nota=notas.join(', ').slice(0,90);
  if (n) { let id=ALIAS[claveEj(n)]; if (!id&&o.sets&&/^(?:sentadilla|squat)s?$/i.test(n)) id='sent'; o.x=id||'z:'+claveEj(n); if (!id) o.n=tituloZ(n).slice(0,60); if (id&&o.um===medidaBase(id)) delete o.um; else if (id&&!o.um&&o.lo!=null&&medidaBase(id)!=='reps') o.um='reps'; }
  return o;
}
function medidaBase(id) { const e=exById[id]; return e.w==='seg'?'s':e.m?'m':'reps'; }
function unidadZ(o,u) { if (!u) return; u=sinA(u); if (/^km/.test(u)) { o.lo*=1000; o.hi*=1000; o.um='m'; } else if (/^min|^['’′]/.test(u)) { o.lo*=60; o.hi*=60; o.um='s'; } else if (/^m/.test(u)) o.um='m'; else if (/^cal/.test(u)) o.um='cal'; else if (/^s|^["”″]/.test(u)) o.um='s'; else o.um='reps'; }

// Un renglón que abre un bloque: AMRAP, EMOM, rondas, por tiempo, tabata, series o calentamiento.
function bloqueZ(linea) {
  const exp=/^\s*bloque\b[^:]{0,3}:/i.test(linea), t0=linea.replace(/^\s*bloque\b[^:]{0,3}:/i,' ').replace(/\|/g,' '), t=sinA(t0), b={}; let m;
  const num=re=>(m=t.match(re))?+m[1]:null, mins="(\\d{1,2})\\s*(?:min\\w*|m(?![a-z])|['’′])";
  if ((m=t.match(RE_DESC))) b.d=descansoDe(m);
  const u=t.replace(RE_DESC,' '), pt=/por tiempo|for time|\brft\b|contra reloj/.test(u), rd=u.match(/(\d{1,2})\s*(?:rondas?|rounds?|rds?\b|rft\b|vueltas?|circuitos?)/)||u.match(/(?:rondas?|rounds?|superserie|superset|biserie|triserie|circuito)\s*[x×:]?\s*(\d{1,2})(?!\s*(?:min|['’′\d]))(?=\s*(?:$|[x×:]|series|rondas|rounds|vueltas))/);
  if (/^\s*(?:calentamiento|warm ?-?up|activacion|movilidad)\b/.test(u)) b.f='cal';
  else if (/\btabata\b/.test(u)) { b.f='tabata'; b.v=rd?+rd[1]:8; }
  else if (/\bamrap\b|(?:tantas|todas las|maximas?|max) rondas/.test(u)) { b.f='amrap'; m=u.match(new RegExp(mins))||u.match(/amrap\s*(?:de|x|:)?\s*(\d{1,2})/)||u.match(/(\d{1,2})\s*amrap/); b.min=m?+m[1]:12; if (!m) b.sup=1; }
  else if ((m=u.match(/\be(\d)?mom\b/))||/cada minuto|every minute/.test(u)||/(?:cada|every)\s+\d+(?::\d\d)?\s*(?:min|['’′]|s)/.test(u)) {
    b.f='emom'; b.cada=m&&m[1]?+m[1]*60:60; let r=u; const c=u.match(new RegExp('(?:cada|every)\\s+(\\d+)(?::(\\d\\d))?\\s*(min\\w*|[\'’′]|s\\w*)')); if (c) { b.cada=segundos(c[1],c[2],c[3]); r=u.replace(c[0],' '); }
    const k=r.match(/[x×]\s*(\d{1,2})(?!\s*(?:min|['’′]))|(\d{1,2})\s*(?:rondas|rounds|series|sets|veces)/), q=r.match(new RegExp(mins))||(!c&&r.match(/mom\s*(?:de|x|:)?\s*(\d{1,2})/)); b.min=q?+q[1]:k?Math.round(+(k[1]||k[2])*b.cada/60):10; if (!q&&!k) b.sup=1; }
  else if (rd||pt) { b.f=pt?'tiempo':'rondas'; if (rd) b.v=+rd[1]; const c=num(/(?:tope|cap|limite)\D{0,8}(\d{1,2})/); if (c) b.min=c; if ((m=u.match(RE_ESQ))) { b.sch=m[1].split(/\s*[-–]\s*/).map(Number); b.v=b.sch.length; } }
  else if (/^\s*(?:enfriamiento|cool ?-?down|estiramientos?|vuelta a la calma)\b/.test(u)) { b.f='rondas'; b.v=1; b.n='Enfriamiento'; }
  else if (exp||/^\s*(?:(?:parte|bloque|part)\s+[a-z0-9]\b.*|series|fuerza|strength|accesorios?|core|tecnica|skill|finisher|metcon|wod|principal|auxiliares|potencia|hipertrofia)\s*:?\s*$/.test(u)&&!/\d\s*[x×]\s*\d/.test(u)) { b.f='series'; const n=t0.replace(/:\s*$/,'').trim(); if (n&&!/^series$/i.test(n)) b.n=tituloZ(n); }
  else return null;
  // lo que venga después de dos puntos, o de "rondas de", son ejercicios en el mismo renglón
  const i=t0.replace(/\d:\d\d/g,x=>x.replace(':','_')).indexOf(':'); let resto=i>=0?t0.slice(i+1):'';
  if (!resto.trim()) { m=t0.match(/(?:rondas?|rounds?|vueltas?|min(?:utos?)?|['’′])\s+(?:de|of)\s+(\d.*)$/i); if (m&&!/^\d+\s*(?:min|['’′])/i.test(m[1])) resto=m[1]; }
  if (/[a-z]{3}/i.test(resto.replace(/por tiempo|for time|descans\w*|rest|min\w*|rondas?|rounds?|tope|cap/gi,''))) b.resto=resto.split(/\s*[,;+]\s*|\s+[y&]\s+(?=\d)/).filter(x=>/[a-z]{2}/i.test(x));
  return b;
}

function leeRutina(texto, sexo) {
  let t=String(texto||'').replace(/\r/g,'').replace(/\u00a0/g,' '); const r={n:'',b:[],cal:[],no:[]};
  const cod=t.match(/```[^\n]*\n([\s\S]*?)(?:```|$)/); if (cod) t=cod[1]; else { const i=t.search(/^[\s*]*rutina\s*:/im); if (i>=0) t=t.slice(i); }
  const lineas=t.split('\n').map(x=>x.replace(/\*\*|__|^#+\s*/g,'').replace(/^\s*(?:[-–•·*▪◦]|\[\s?\])\s*/,'').trim()).filter(Boolean); let b=null, pend=null;
  const nuevo=x=>{ if (b&&!b.l.length&&b.f!=='cal') { r.b.pop(); if (b.n&&!x.n) x.n=b.n; if (b.f==='tiempo'&&x.f==='rondas') x={...b,...x,f:'tiempo'}; } b={d:0,...x,l:[]}; delete b.resto; if (x.f!=='cal') r.b.push(b); };
  const mete=(linea)=>{
    if (b&&b.f==='cal') { r.cal.push(tituloZ(linea).slice(0,90)); return; }
    const o=itemZ(linea,sexo);
    if (!o.x) { // renglón sin nombre: completa al ejercicio anterior, o espera al siguiente
      const u=b&&b.l[b.l.length-1]; if (o.sch&&(!u||u.lo!=null)) { nuevo({f:'tiempo',sch:o.sch,v:o.sch.length}); return; }
      if (u&&(u.lo==null||o.lo==null)) { for (const k in o) if (k==='nota') u.nota=u.nota?u.nota+', '+o.nota:o.nota; else if (u[k]==null) u[k]=o[k]; } else if (o.lo!=null) pend=o; else if (/[a-z]{3}/i.test(linea)) r.no.push(linea); return; }
    if (pend) { for (const k in pend) if (o[k]==null) o[k]=pend[k]; pend=null; }
    if (!b||o.sets&&b.f!=='series') nuevo({f:'series'});
    b.l.push(o);
  };
  lineas.forEach((l0,i)=>{
    let l=l0, m; if ((m=l.match(/^rutina\s*:\s*(.*)$/i))) { r.n=tituloZ(m[1]).slice(0,50); return; }
    if (!/^\s*bloque/i.test(l)) l=l.replace(/^(?:[a-z]\d?|\d{1,2})\s*[).]\s*(?!\d)|^(?:[a-z]\d?|\d{1,2})\s*[).]\s+|^[a-z]\d?\s*[:-]\s+/i,'');
    if (/^(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|monday|tuesday|wednesday|thursday|friday)\b[^x×]*$/i.test(l)&&l.length<40) { if (!r.n) r.n=tituloZ(l); return; }
    const c=bloqueZ(l); if (c) { const q=c.resto, solo=!c.v&&!c.min&&c.f==='series'; if (solo||c.f) nuevo(c); (q||[]).forEach(mete); return; }
    const s=l.replace(RE_DESC,'').trim(); if (RE_DESC.test(l)&&!/[a-z]{3}/i.test(s.replace(/\b(?:entre|between|cada|series|rondas|sets|rounds|min|seg)\b/gi,''))&&!/\d/.test(s)) { const d=descansoDe(l.match(RE_DESC)); if (b&&b.f!=='series') b.d=d; else if (b) { const u=b.l[b.l.length-1]; if (u) u.rest=d; } return; }
    if (!/[a-z]{2}/i.test(l)&&!/\d/.test(l)) return;
    if (!/\d/.test(l)&&l.length>60) { r.no.push(l); return; }
    if (i===0&&!r.n&&!/\d/.test(l)&&!ALIAS[claveEj(l)]&&lineas[1]&&!/^[@\d\s]*\d+\s*[x×]\s*\d+/.test(lineas[1])) { r.n=tituloZ(l.replace(/:$/,'')).slice(0,50); return; }
    mete(l);
  });
  r.b=r.b.filter(x=>x.l.length);
  for (const x of r.b) {
    if (x.f==='series') for (const o of x.l) { if (o.sch) { o.sets=o.sch.length; } if (!o.sets||o.lo==null) o.sup=1; o.sets=clamp(o.sets||3,1,12); if (o.lo==null) { o.lo=8; o.hi=12; } }
    else { if (x.f==='tiempo'||x.f==='rondas') { const e=x.l.find(o=>o.sch); if (!x.v&&e) x.v=e.sch.length; x.v=clamp(x.v||(x.sch?x.sch.length:1),1,30); } if (x.sch) x.l.forEach(o=>{ if (o.lo==null) { o.sch=x.sch; o.lo=x.sch[0]; o.hi=x.sch[0]; } }); if (x.min) x.min=clamp(x.min,1,90); }
    if (x.l.some(o=>o.lo>o.hi)) x.l.forEach(o=>{ if (o.lo>o.hi) o.hi=o.lo; });
  }
  return r;
}
const relojZ = s => s%60?Math.floor(s/60)+':'+pad(s%60):s/60+' min';
const blqTxt = x => ({series:x.n||'Series',rondas:x.n&&x.v===1?x.n:x.v+(x.v===1?' ronda':' rondas'),tiempo:'Por tiempo'+(x.v>1?', '+x.v+' rondas':''),amrap:'AMRAP de '+x.min+' min',emom:x.cada===60?'EMOM de '+x.min+' min':'Cada '+relojZ(x.cada)+', '+Math.round(x.min*60/x.cada)+' veces',tabata:'Tabata, '+x.v+' rondas'}[x.f])+(x.f==='tiempo'&&x.min?', tope '+x.min+' min':'');
const UMZ = {reps:'reps',s:'s',m:'m',cal:'cal'};
// "15 reps", "40 m", "21-15-9 reps"
const cantZ = (o,um) => o.lo==null?'':(o.sch?o.sch.join('-'):nfZ(o.lo)+(o.hi>o.lo?' a '+nfZ(o.hi):''))+' '+UMZ[um];
const nfZ = n => n.toLocaleString('es-MX',{maximumFractionDigits:1});
// movimientos que se hacen sin peso: solo muestran la casilla si el entrenador pidió uno
const SIN_PESO=/burpee|jump|salto|saltar|cuerda|rope|double under|\brow(?:er|ing)?$|\bremo$|remadora|\brun|\bcorrer|carrera|trote|bike|bici|\bski|sprint|sit ?up|crunch|abdominal|air squat|sentadillas? (?:libre|al aire)|push ?-?up|lagartija|flexion|plank|plancha|hold|hollow|mountain|escalador|climb|handstand|parada de manos|wall walk|box over|caminar|walk$|estir|stretch/;
// ejercicio de una serie guardada: el de la biblioteca, uno que escribió el entrenador, o un circuito completo
function exDe(x) {
  if (x.f) return {id:'cir',n:blqTxt(x),w:'pc',inc:0,q:'',cir:1};
  const e=exById[x.x]; if (e) return x.um?{...e,um:x.um}:e;
  const n=x.n||x.x.slice(2); return {id:x.x,n,w:'pc',inc:x.w!=null||x.pw!=null||!SIN_PESO.test(sinA(n))?1:0,q:'',z:1,um:x.um||'reps'};
}
// peso sugerido en una serie del entrenador: el que él pidió, su porcentaje de tu marca, o lo último que usaste
function suggestZ(days, x, date, u) {
  const e=exDe(x), h=history(days,x.x,date).filter(z=>!z.desc), last=h[0], st=e.w==='kb'?(u==='kg'?4:9):e.w==='bar'?(u==='kg'?2.5:5):(u==='kg'?1:2.5), red=v=>Math.round(v/st)*st;
  const best=Math.max(0,...h.filter(z=>diffDays(z.d,date)<=120).flatMap(z=>z.s.filter(q=>q.w>0).map(q=>e1(conv(q.w,z.u,u),q.r)))), pide=x.pc?'Pidió '+x.pc+'% de tu máximo.':x.pw!=null?'Pidió '+nfZ(x.pw)+' '+x.pu+'.':'';
  if (x.pc) return best?{w:red(best*x.pc/100),last,why:pide+' Con tu mejor marca reciente serían unos '+nfZ(red(best*x.pc/100))+' '+u+'.'}:{w:null,last,why:pide+' Aún no tengo una marca tuya de este ejercicio: pon el peso que te corresponda.'};
  if (x.pw!=null) return {w:conv(x.pw,x.pu,u),last,why:pide};
  if (last) { const w=conv(Math.max(...last.s.map(z=>z.w||0)),last.u,u); return {w:w||null,last,why:'Es lo último que usaste. Ajústalo a lo que pida hoy tu entrenador.'}; }
  return {w:null,why:conPesoZ(e)?'Primera vez con este ejercicio: anota el peso que uses.':''};
}
const conPesoZ = e => e.w!=='seg'&&!(e.w==='pc'&&!e.inc);
// último peso usado con ese ejercicio dentro de un circuito
function pesoCir(days, id, date, u) { for (const d of Object.keys(days).sort().reverse()) { if (d>=date) continue; const s=days[d].ses; if (!s||s.id!=='Z') continue; for (const k in s.ex) for (const o of s.ex[k].l||[]) if (o.x===id&&o.w>0) return conv(o.w,s.u,u); } return null; }
// arma la sesión lista para guiar. Todo queda guardado dentro del día, así no cambia si después editas el texto
function sesionZ(r, days, date, u) {
  const ex={}; let k=0;
  for (const b of r.b) {
    if (b.f==='series') for (const o of b.l) { const x={z:1,x:o.x,rol:'Z',lo:o.lo,hi:o.hi,rest:o.rest||b.d||(o.hi<=6?150:90),rir:null}; for (const [a,c] of [['n','n'],['um','um'],['nota','nota'],['sch','sch'],['pc','pc'],['w','pw'],['u','pu']]) if (o[a]!=null) x[c]=o[a];
      const e=exDe(x), g=suggestZ(days,x,date,u); x.s=Array.from({length:o.sets},()=>({w:conPesoZ(e)?g.w??(e.w==='pc'&&!e.z?0:null):null,r:null,ok:0})); ex[k++]=x; }
    else ex[k++]={z:1,x:'cir',f:b.f,...(b.n?{n:b.n}:{}),v:b.v||null,min:b.min||null,cada:b.cada||null,d0:b.d||0,rest:b.d||90,lo:1,hi:1,l:b.l.map(o=>({x:o.x,lo:o.lo??null,hi:o.hi??null,...(o.n?{n:o.n}:{}),...(o.um?{um:o.um}:{}),...(o.sch?{sch:o.sch}:{}),...(o.nota||o.pc?{nota:[o.pc?o.pc+'%':'',o.nota||''].filter(Boolean).join(', ')}:{}),w:o.w!=null?conv(o.w,o.u,u):pesoCir(days,o.x,date,u)})),s:['rondas','tiempo'].includes(b.f)?Array.from({length:b.v},()=>({ok:0})):[]};
  }
  return ex;
}
const PIDE=`Lee la foto de esta rutina de gimnasio y pásala a texto. Responde solo con un bloque de código, para poder copiarlo completo, con este formato:

RUTINA: nombre corto
BLOQUE: Series
- Back Squat | 5x5 | 75% | descanso 2:00
- Romanian Deadlift | 3x10 | 60 kg
BLOQUE: 4 rondas | descanso 1:00
- Kettlebell Swing | 15 reps | 24 kg
- Farmer's Carry | 40 m

En BLOQUE usa una de estas opciones: Calentamiento, Series, N rondas, N rondas por tiempo, AMRAP N min, EMOM N min, Tabata.
Nombres de ejercicios en inglés. Respeta el orden, las series, las reps y los pesos de la foto. Si hay peso para hombre y mujer escribe los dos, así: 43/30 kg. No inventes: si un dato no está, omítelo. Si algo no se lee bien, pon (?) al final de ese renglón.`;
