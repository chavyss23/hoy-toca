// Guardado: primero en este dispositivo; si la app corre en claude.ai, también en el espacio privado de la persona.
// Cada documento es {f:{campo:valor}, m:{campo:hora}}; al combinar dos copias gana el campo más reciente.
const Store = (() => {
  const KEY='hoytoca.v1';
  let docs={}, col=null, listo=false, estado='local', onChange=()=>{}, cache=null, fallo=false, roto=false, onFalla=()=>{};
  const cola=new Set(), volando=new Set();
  let crudo=null; try { crudo=localStorage.getItem(KEY); docs=JSON.parse(crudo)||{}; } catch(e) { roto=!!crudo; }
  if (roto) try { localStorage.setItem(KEY+'.roto',crudo); } catch(e) {} // si no se pudo leer, se aparta antes de escribir encima
  try { if (navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(()=>{}); } catch(e) {}
  // si el teléfono no deja guardar, los datos siguen en memoria y se avisa: nunca se pierde nada en silencio
  const local=()=>{ try { localStorage.setItem(KEY,JSON.stringify(docs)); fallo=false; } catch(e) { fallo=true; onFalla(); } return !fallo; };
  const doc=id=>docs[id]||(docs[id]={f:{},m:{}});
  function set(id,campo,valor) { const d=doc(id); d.f[campo]=valor===undefined?null:valor; d.m[campo]=Math.max(Date.now(),(d.m[campo]||0)+1); cache=null; local(); cola.add(id); luego(); }
  let t=0; const luego=(ms=700)=>{ clearTimeout(t); t=setTimeout(subir,ms); };
  async function subir() {
    if (!col||!listo) return;
    for (const id of [...cola]) {
      if (volando.has(id)) continue;
      cola.delete(id); if (!docs[id]) continue; volando.add(id);
      try { await col.doc(id).set(JSON.parse(JSON.stringify(docs[id]))); estado='nube'; }
      catch(e) { cola.add(id); const c=e&&e.code; estado=c==='invalid_argument'||c==='quota_exceeded'||c==='revoked'||c==='not_granted'?'error':'espera'; if (estado==='espera') luego(15000); }
      volando.delete(id);
    }
    if (cola.size&&estado==='nube') luego();
  }
  function combina(id,r) {
    if (!r||typeof r.f!=='object'||typeof r.m!=='object'||!r.f||!r.m) return false;
    const d=doc(id); let cambio=false, sube=false;
    for (const k in r.m) { if (r.m[k]>(d.m[k]||0)) { d.f[k]=r.f[k]; d.m[k]=r.m[k]; cambio=true; } }
    for (const k in d.m) if (d.m[k]>(r.m[k]||0)) sube=true;
    if (sube) cola.add(id);
    return cambio;
  }
  function purga() { const c=docs.perfil&&docs.perfil.f.borrado||0; if (!c) return; for (const id in docs) for (const k in docs[id].m) if (docs[id].m[k]<c) { delete docs[id].m[k]; delete docs[id].f[k]; } }
  async function conecta() {
    if (!window.claude||!window.claude.use) return 'sin';
    const [db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);
    const uid=user&&await user.id(); if (!db||!uid) return 'sin';
    col=db.collection('data/users/'+uid);
    return new Promise(res=>{
      const fin=setTimeout(()=>res('lento'),10000);
      col.onSnapshot(s=>{
        if (s.metadata.fromCache) return;
        let cambio=false; const vistos=new Set();
        s.docs.forEach(x=>{ vistos.add(x.id); if (combina(x.id,x.data())) cambio=true; });
        if (!listo) { for (const id in docs) if (!vistos.has(id)&&Object.keys(docs[id].m).length) cola.add(id); listo=true; estado='nube'; }
        purga(); if (cambio) { cache=null; local(); }
        if (cola.size) luego(50);
        clearTimeout(fin); res('ok'); if (cambio) onChange();
      },()=>{ estado='error'; clearTimeout(fin); res('error'); });
    });
  }
  addEventListener('online',()=>luego(200));
  addEventListener('visibilitychange',()=>{ if (document.visibilityState==='hidden') subir(); });
  return {
    get:(id,k)=>docs[id]&&docs[id].f[k], set, conecta,
    dia:d=>(docs['d-'+d]&&docs['d-'+d].f)||{}, setDia:(d,k,v)=>set('d-'+d,k,v),
    dias(){ if (!cache) { cache={}; for (const id in docs) if (id.startsWith('d-')) cache[id.slice(2)]=docs[id].f; } return cache; },
    estado:()=>estado, enNube:()=>!!col, fallo:()=>fallo, roto:()=>roto, reintenta:()=>local(), alFallar(f){ onFalla=f; },
    exporta:()=>JSON.stringify({app:'hoytoca',v:1,docs}),
    importa(txt){ // devuelve cuántos días con registros trae
      const o=JSON.parse(txt); if (!o||o.app!=='hoytoca'||!o.docs||typeof o.docs!=='object') throw new Error('formato');
      const c=docs.perfil&&docs.perfil.f.borrado||0, t=Date.now(); let n=0, dias=0;
      for (const id in o.docs) if (/^(perfil|d-\d{4}-\d\d-\d\d)$/.test(id)) {
        const r=JSON.parse(JSON.stringify(o.docs[id])); if (!r||!r.f||!r.m) continue;
        if (c) for (const k in r.m) if (k!=='borrado'&&r.m[k]<=c&&(doc(id).m[k]||0)<=c) r.m[k]=t; // restaurar a propósito gana sobre un «Borrar todo» anterior
        combina(id,r); cola.add(id); n++; if (id!=='perfil'&&Object.values(r.f).some(x=>x!=null)) dias++; }
      if (!n) throw new Error('vacío'); cache=null; local(); luego(); return dias; },
    borra(){ const t=Date.now(); for (const id in docs) for (const k in docs[id].f) { docs[id].f[k]=null; docs[id].m[k]=t; } doc('perfil').f.borrado=t; docs.perfil.m.borrado=t; cache=null; local(); Object.keys(docs).forEach(id=>cola.add(id)); luego(50); },
    alCambiar(f){ onChange=f; }
  };
})();
