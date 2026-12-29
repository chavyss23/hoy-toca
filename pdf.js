// PDF del menú para imprimir. Se arma en el teléfono, sin internet ni librerías.
const ANCHO = ['278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584 350 556 350 222 556 333 1000 556 556 333 1000 667 333 1000 350 611 350 350 222 222 333 333 350 556 1000 333 1000 500 333 944 350 500 667 278 333 556 556 556 556 260 556 333 737 370 556 584 333 737 333 400 584 333 333 333 556 537 278 333 333 365 556 834 834 834 611 667 667 667 667 667 667 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 500 556 556 556 556 278 278 278 278 556 556 556 556 556 556 556 584 611 556 556 556 556 500 556 500',
  '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584 350 556 350 278 556 500 1000 556 556 333 1000 667 333 1000 350 611 350 350 278 278 500 500 350 556 1000 333 1000 556 333 944 350 500 667 278 333 556 556 556 556 280 556 333 737 370 556 584 333 737 333 400 584 333 333 333 611 556 278 333 333 365 556 834 834 834 611 722 722 722 722 722 722 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 556 556 556 556 556 278 278 278 278 611 611 611 611 611 611 611 584 611 611 611 611 611 556 611 556'].map(t=>t.split(' ').map(Number)); // anchos de Helvetica y Helvetica Bold
const WIN = {'–':150,'—':151,'•':149,'’':146,'‘':145,'“':147,'”':148,'…':133,'€':128};
const win = s => [...String(s).normalize('NFC')].map(c=>{ const n=WIN[c]||c.charCodeAt(0); return n>=32&&n<256&&!(n>126&&n<128)?String.fromCharCode(n):''; }).join('');
function hojaPDF(titulo) {
  const W=612, H=792, M=42, pags=[]; let o, y=0; // tamaño carta, en puntos
  const mide=(s,t,b)=>{ let n=0; for (const c of win(s)) n+=ANCHO[b?1:0][c.charCodeAt(0)-32]||0; return n*t/1000; }, f=n=>+n.toFixed(2);
  const D={W,H,M,mide,get y(){return y;},set y(v){y=v;},
    pag(){ o=[]; pags.push(o); y=36; },
    cabe(h){ if (y+h>H-40) { D.pag(); return false; } return true; },
    txt(x,yy,s,t,b,g){ o.push(`BT ${g||0} g /F${b?2:1} ${t} Tf ${f(x)} ${f(H-yy)} Td (${win(s).replace(/[\\()]/g,'\\$&')}) Tj ET`); },
    der(x,yy,s,t,b,g){ D.txt(x-mide(s,t,b),yy,s,t,b,g); },
    raya(x1,yy,x2,g,w){ o.push(`${g??.8} G ${w||.6} w ${f(x1)} ${f(H-yy)} m ${f(x2)} ${f(H-yy)} l S`); },
    linea(x,y1,y2,g){ o.push(`${g} G .5 w ${f(x)} ${f(H-y1)} m ${f(x)} ${f(H-y2)} l S`); },
    caja(x,yy,l){ o.push(`.35 G .8 w ${f(x)} ${f(H-yy-l)} ${l} ${l} re S`); },
    fondo(x,yy,w,h,g){ o.push(`${g} g ${f(x)} ${f(H-yy-h)} ${f(w)} ${f(h)} re f`); },
    parte(s,t,w,b){ const r=[]; let l=''; for (const p of win(s).split(' ')) { const q=l?l+' '+p:p; if (l&&mide(q,t,b)>w) { r.push(l); l=p; } else l=q; } if (l) r.push(l); return r; },
    fin(){ const cuerpo=[], n=pags.length, id=i=>5+i*2; // 1 catálogo, 2 páginas, 3 y 4 letras; después, cada página y su contenido
      cuerpo.push('<</Type/Catalog/Pages 2 0 R/Lang(es-MX)/ViewerPreferences<</DisplayDocTitle true>>>>',`<</Type/Pages/Count ${n}/Kids[${pags.map((_,i)=>id(i)+' 0 R').join(' ')}]>>`,...['Helvetica','Helvetica-Bold'].map(x=>`<</Type/Font/Subtype/Type1/BaseFont/${x}/Encoding/WinAnsiEncoding>>`));
      pags.forEach((p,i)=>{ o=p; D.der(W-M,H-26,(i+1)+' de '+n,8.5,0,.4); D.txt(M,H-26,titulo,8.5,0,.4); const s=p.join('\n'); cuerpo.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${id(i)+1} 0 R>>`,`<</Length ${s.length}>>\nstream\n${s}\nendstream`); });
      cuerpo.push(`<</Title(${win(titulo).replace(/[\\()]/g,'\\$&')})>>`);
      let s='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'; const pos=cuerpo.map((c,i)=>{ const p=s.length; s+=`${i+1} 0 obj\n${c}\nendobj\n`; return p; }), x=s.length;
      s+=`xref\n0 ${pos.length+1}\n0000000000 65535 f \n${pos.map(p=>String(p).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${pos.length+1}/Root 1 0 R/Info ${pos.length} 0 R>>\nstartxref\n${x}\n%%EOF`;
      return Uint8Array.from(s,c=>c.charCodeAt(0)); }};
  return D;
}
// q: {rango, dias:[{d:'Martes 29 de diciembre', c:'29 dic', s:'mar', n:29, k: número de menú, m:[menú del día]}], lista: {a,b,dos}, dos:'6 ene', no:[exclusiones]}
function menuPDF(q) {
  const p=hojaPDF('Menú de 15 días, '+q.rango), {W,M}=p, A=W-2*M, num=n=>Math.round(n).toLocaleString('es-MX'), may=s=>s[0].toUpperCase()+s.slice(1), suma=(m,k)=>m.reduce((a,x)=>a+x[k],0), plato=x=>x.none?`Algo de unas ${num(x.k)} kcal con ${num(x.p)} g de proteína`:x.r.n, fijo=t=>t.replace(/ /g,'\xa0');
  const titulo=(t,s)=>{ p.txt(M,p.y+20,t,22,1); p.y+=38; for (const l of p.parte(s,10,A)) { p.txt(M,p.y,l,10,0,.3); p.y+=14; } p.y+=6; };
  // los días con el mismo menú se imprimen una sola vez; si cambiaste un platillo en un día, sale aparte como 2b
  const gr=[]; for (const x of q.dias) { const f=JSON.stringify(x.m.map(m=>[m.r&&m.r.id,m.items])); let g=gr.find(g=>g.f===f&&g.k===x.k); if (!g) { g={f,k:x.k,m:x.m,d:[],id:x.k+['','b','c','d','e','f'][Math.min(5,gr.filter(g=>g.k===x.k).length)]}; gr.push(g); } g.d.push(x); x.g=g.id; }
  gr.sort((a,b)=>a.id<b.id?-1:1);
  // 1. calendario: qué menú toca cada día
  p.pag(); titulo('Menú de '+q.dias.length+' días',may(q.rango)+'. Busca el día y sigue ese menú. Los pesos son del alimento ya cocido, salvo avena, soya y polvos.');
  for (let i=0;i<q.dias.length;i+=15) { const l=q.dias.slice(i,i+15), cw=A/15; p.fondo(M,p.y,cw*l.length,24,.93); l.forEach((x,j)=>{ const cx=M+j*cw+cw/2, c=(t,y,z,b,g)=>p.txt(cx-p.mide(t,z,b)/2,y,t,z,b,g); c(x.s,p.y+10,8.5,0,.3); c(String(x.n),p.y+20,9.5,0); c(x.g,p.y+42,15,1); if (j) p.linea(M+j*cw,p.y,p.y+48,.85); }); p.y+=48; p.raya(M,p.y,M+cw*l.length); p.y+=8; }
  p.y+=6;
  // 2. cada menú con cantidades y preparación
  const sg=70, al2=A-sg;
  for (const x of gr) {
    const b=x.m.map(m=>({m,n:p.parte(plato(m),10,al2-64,1),l:m.items.length?p.parte(may(m.items.map(([i,g])=>FOODS[i].n+'\xa0'+fijo(qty(i,g))).join(', '))+'.',9.5,al2-5):[],h:m.none?[]:p.parte(m.r.h,9,al2-5)})), h=26+b.reduce((a,q)=>a+q.n.length*12+q.l.length*11.5+q.h.length*11+4,0);
    p.cabe(h); p.fondo(M,p.y,A,19,.93); p.txt(M+5,p.y+13.5,'Menú '+x.id,12,1); const tot=num(suma(x.m,'k'))+' kcal, '+num(suma(x.m,'p'))+' g de proteína'; p.der(W-M-5,p.y+13,tot,9.5,0,.25);
    let f=x.d.map(d=>d.s+' '+d.c).join(', '); const cab=A-sg-10-p.mide(tot,9.5); if (p.mide(f,9.5)>cab) f=x.d.map(d=>d.c).join(', '); if (p.mide(f,9.5)>cab) f=x.d.length+' días'; p.txt(M+sg,p.y+13,f,9.5); p.y+=31;
    for (const q of b) { p.txt(M+5,p.y,q.m.label,9.5,0,.35); if (!q.m.none) p.der(W-M-5,p.y,num(q.m.k)+' kcal',9,0,.35); q.n.forEach(t=>{ p.txt(M+sg,p.y,t,10,1); p.y+=12; }); q.l.forEach(t=>{ p.txt(M+sg,p.y,t,9.5); p.y+=11.5; }); q.h.forEach(t=>{ p.txt(M+sg,p.y,t,9,0,.38); p.y+=11; }); p.y+=4; }
  }
  // 3. lista del súper, en dos columnas; una sección solo se corta si no cabe entera en una columna
  const cl=(A-24)/2, tope=p.H-42; let col=0, y0=0;
  p.pag(); titulo('Lista del súper',may(q.rango)+'. Congela en porciones la carne y el pescado que no uses en 2 días, y también las tortillas y el pan de la segunda semana.'); y0=p.y;
  const salta=()=>{ if (col) { p.pag(); titulo('Lista del súper','Continúa.'); y0=p.y; col=0; } else { col=1; p.y=y0; } }, cabeza=t=>{ const X=M+col*(cl+24); p.txt(X,p.y+12,t,11.5,1); p.y+=17; p.raya(X,p.y,X+cl,.6); p.y+=6; };
  for (const [a,l] of [...q.lista.a,...(q.lista.b.length?[['Segunda compra, el '+q.dos,q.lista.b]]:[])]) { const f=l.map(x=>({...x,n:p.parte(x.n,10,cl-20-p.mide(x.q,9.5)-10)})), alto=x=>x.n.length*12+7, tot=26+f.reduce((s,x)=>s+alto(x),0);
    if (p.y+tot>tope&&(tot<=tope-y0||p.y+60>tope)&&p.y>y0) salta(); cabeza(a);
    for (const x of f) { if (p.y+alto(x)>tope) { salta(); cabeza(a+' (sigue)'); } const X=M+col*(cl+24); p.caja(X,p.y+1.5,9); x.n.forEach((t,j)=>p.txt(X+17,p.y+10+j*12,t,10)); p.der(X+cl,p.y+10,x.q,9.5,0,.25); p.y+=alto(x); } p.y+=9; }
  // 4. equivalentes, con un ejemplo sacado de tu propio menú
  const E=equivalentes(q.no), por=id=>{ for (const g of E) for (const x of g.l) if (x.id===id) return {...x,grupo:g}; }, med=g=>g%1?String(Math.floor(g)||'')+'½':String(g);
  const ejemplo=()=>{ const c=gr[0].m.find(m=>m.type==='c'&&m.r)||gr[0].m.find(m=>m.r); if (!c) return ''; const [id,g]=c.items.find(([i])=>i===c.r.c), x=por(id); if (!x) return ''; const n=Math.max(1,Math.round(g/x.g*2)/2), ot=x.grupo.l.filter(y=>y.id&&y.id!==id).slice(0,2), un=y=>FOODS[y.id].u&&y.g===FOODS[y.id].u[0]?`${med(n)} ${n>1?FOODS[y.id].u[2]:FOODS[y.id].u[1]} de ${y.n}`:`${num(Math.round(n*y.g/5)*5)} g de ${y.n}`;
    return ` Ejemplo: ${num(g)} g de ${x.n} entre ${x.g} g son unas ${med(n)} porciones; las cambias por ${ot.map(un).join(' o por ')}.`; };
  p.pag(); titulo('Equivalentes','Cambia un alimento por otro del mismo grupo. Divide lo que marca tu menú entre su porción y sirve ese número de porciones del otro.'+ejemplo()); y0=p.y; col=0;
  const altoG=g=>34+g.l.length*13+(g.n==='Proteína con grasa'?22:0)+8, mitad=E.reduce((a,g)=>a+altoG(g),0)/2; let lleva=0;
  for (const g of E) { if (!col&&lleva&&lleva+altoG(g)/2>mitad) { col=1; p.y=y0; } lleva+=altoG(g); const X=M+col*(cl+24);
    p.txt(X,p.y+12,g.n,11.5,1); p.txt(X,p.y+24,'Una porción: '+g.s,8.5,0,.35); p.y+=29; p.raya(X,p.y,X+cl,.6); p.y+=3;
    for (const x of g.l) { p.txt(X,p.y+9.5,may(x.n),9.5); p.der(X+cl,p.y+9.5,x.g+' g',9.5,1); if (x.med) p.der(X+cl-36,p.y+9.5,x.med,9,0,.35); p.y+=13; }
    if (g.n==='Proteína con grasa') { p.txt(X,p.y+9,'Si la usas en lugar de una magra, quita una porción de',8.5,0,.35); p.txt(X,p.y+19,'grasa por cada una.',8.5,0,.35); p.y+=22; } p.y+=5; }
  p.y=Math.max(p.y,0); const yv=p.H-62; p.txt(M,yv,'Verduras',10,1); p.parte('Nopales, lechuga, pepino, jitomate, calabacita, brócoli, espinaca, champiñones, ejotes, coliflor y chayote se cambian entre sí por el mismo peso.',9,A-62).forEach((t,j)=>p.txt(M+62,yv+j*11,t,9,0,.25));
  return p.fin();
}
