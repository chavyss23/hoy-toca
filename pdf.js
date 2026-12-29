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
// dias: [{d:'Lunes 28 de diciembre',c:'Lunes 28',m:[menú del día]}], lista: la del súper
function menuPDF(dias, lista, rango) {
  const p=hojaPDF('Menú de la semana, '+rango), {W,M}=p, A=W-2*M, num=n=>Math.round(n).toLocaleString('es-MX'), may=s=>s[0].toUpperCase()+s.slice(1), suma=(m,k)=>m.reduce((a,x)=>a+x[k],0), plato=x=>x.none?`Algo de unas ${num(x.k)} kcal con ${num(x.p)} g de proteína`:x.r.n;
  const titulo=(t,s)=>{ p.txt(M,p.y+20,t,22,1); p.y+=38; for (const l of p.parte(s,10,A)) { p.txt(M,p.y,l,10,0,.3); p.y+=14; } p.y+=8; };
  // 1. la semana de un vistazo
  p.pag(); titulo('Menú de la semana',may(rango)+'. Las cantidades de cada día están en las hojas siguientes.');
  const cols=dias[0].m, c0=78, cw=(A-c0)/cols.length, tt=cols.length>4?10:11, al=tt+3;
  p.fondo(M,p.y-2,A,20,.93); cols.forEach((x,i)=>p.txt(M+c0+i*cw+5,p.y+12,x.label,10,1)); p.y+=18;
  for (const x of dias) { const l=x.m.map(m=>p.parte(plato(m),tt,cw-10)), h=Math.max(64,...l.map(q=>q.length*al+24)); p.txt(M+5,p.y+20,x.c,10.5,1); p.txt(M+5,p.y+34,num(suma(x.m,'k'))+' kcal',8.5,0,.35); l.forEach((q,i)=>q.forEach((t,j)=>p.txt(M+c0+i*cw+5,p.y+20+j*al,t,tt))); p.y+=h; p.raya(M,p.y,W-M); }
  // 2. cada día con sus cantidades y cómo se prepara
  const fijo=t=>t.replace(/ /g,'\xa0'), sg=70, al2=A-sg; // la cantidad no se separa de su unidad al final del renglón
  p.pag(); titulo('Día por día','Los pesos son del alimento ya cocido, salvo avena, soya y polvos.');
  for (const x of dias) {
    const b=x.m.map(m=>({m,n:p.parte(plato(m),10,al2-64,1),l:m.items.length?p.parte(may(m.items.map(([i,g])=>FOODS[i].n+'\xa0'+fijo(qty(i,g))).join(', '))+'.',9.5,al2-5):[],h:m.none?[]:p.parte(m.r.h,9,al2-5)})), h=30+b.reduce((a,q)=>a+q.n.length*12+q.l.length*11.5+q.h.length*11+5,0);
    p.cabe(h); p.fondo(M,p.y,A,19,.93); p.txt(M+5,p.y+13,x.d,11,1); p.der(W-M-5,p.y+13,num(suma(x.m,'k'))+' kcal, '+num(suma(x.m,'p'))+' g de proteína',9.5,0,.25); p.y+=32;
    for (const q of b) { p.txt(M+5,p.y,q.m.label,9.5,0,.35); if (!q.m.none) p.der(W-M-5,p.y,num(q.m.k)+' kcal',9,0,.35); q.n.forEach(t=>{ p.txt(M+sg,p.y,t,10,1); p.y+=12; }); q.l.forEach(t=>{ p.txt(M+sg,p.y,t,9.5); p.y+=11.5; }); q.h.forEach(t=>{ p.txt(M+sg,p.y,t,9,0,.38); p.y+=11; }); p.y+=5; }
    p.y+=1;
  }
  // 3. lista del súper, en dos columnas; una sección solo se corta si no cabe entera en una columna
  p.pag(); titulo('Lista del súper',may(rango)+'.'); const y0=p.y, cl=(A-24)/2, tope=p.H-M-20; let col=0;
  const salta=()=>{ if (col) { p.pag(); titulo('Lista del súper','Continúa.'); col=0; } else { col=1; p.y=y0; } }, cabeza=t=>{ const X=M+col*(cl+24); p.txt(X,p.y+12,t,11.5,1); p.y+=17; p.raya(X,p.y,X+cl,.6); p.y+=6; };
  for (const [a,l] of lista) { const f=l.map(x=>({...x,n:p.parte(x.n,10,cl-20-p.mide(x.q,9.5)-10)})), alto=x=>x.n.length*12+7, tot=26+f.reduce((s,x)=>s+alto(x),0);
    if (p.y+tot>tope&&(tot<=tope-y0||p.y+60>tope)&&p.y>y0) salta(); cabeza(a);
    for (const x of f) { if (p.y+alto(x)>tope) { salta(); cabeza(a+' (sigue)'); } const X=M+col*(cl+24); p.caja(X,p.y+1.5,9); x.n.forEach((t,j)=>p.txt(X+17,p.y+10+j*12,t,10)); p.der(X+cl,p.y+10,x.q,9.5,0,.25); p.y+=alto(x); } p.y+=9; }
  return p.fin();
}
