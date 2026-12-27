// ---------- Coloured PDF report (app colours) + mic removed ----------
(function(){
  const DARK="0.043 0.082 0.070", GOLD="0.961 0.651 0.137", TEAL="0.176 0.831 0.749",
        INK="0.10 0.14 0.12", MUTED="0.38 0.45 0.42", LIGHT="0.945 0.973 0.957",
        ALT="0.918 0.949 0.933", WHITE="1 1 1", AMBER="0.72 0.38 0.05", LINE="0.78 0.86 0.82";
  const esc=s=>String(s).replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)")
    .replace(/[^\x20-\x7E]/g,"").replace(/\s+/g," ").trim();
  const wrap=(text,width)=>{const words=esc(text).split(" ");const out=[];let line="";
    for(const w of words){if((line+" "+w).trim().length>width){if(line)out.push(line.trim());line=w;}else line+=" "+w;}
    if(line.trim())out.push(line.trim());return out.length?out:[""];};
  function buildPdf(r){
    const pages=[];let ops=[],y=0;
    const rect=(x,yy,w,h,c)=>ops.push(`${c} rg ${x} ${yy} ${w} ${h} re f`);
    const line=(x1,y1,x2,y2,c,w=1)=>ops.push(`${c} RG ${w} w ${x1} ${y1} m ${x2} ${y2} l S`);
    const circle=(cx,cy,rad,c)=>{const k=0.5523*rad;ops.push(
      `${c} rg ${cx-rad} ${cy} m ${cx-rad} ${cy+k} ${cx-k} ${cy+rad} ${cx} ${cy+rad} c `+
      `${cx+k} ${cy+rad} ${cx+rad} ${cy+k} ${cx+rad} ${cy} c `+
      `${cx+rad} ${cy-k} ${cx+k} ${cy-rad} ${cx} ${cy-rad} c `+
      `${cx-k} ${cy-rad} ${cx-rad} ${cy-k} ${cx-rad} ${cy} c f`);};
    const sector=(cx,cy,rad,a0,a1,c)=>{let d=`${c} rg ${cx} ${cy} m `;
      const steps=Math.max(2,Math.ceil(Math.abs(a1-a0)/0.12));
      for(let i=0;i<=steps;i++){const a=a0+(a1-a0)*i/steps;
        d+=`${(cx+rad*Math.cos(a)).toFixed(1)} ${(cy+rad*Math.sin(a)).toFixed(1)} l `;}
      ops.push(d+"h f");};
    const text=(x,yy,s,size=11,bold=false,c=INK)=>ops.push(
      `BT /${bold?"F2":"F1"} ${size} Tf ${c} rg ${x} ${yy} Td (${esc(s)}) Tj ET`);
    const textR=(x,yy,s,size=11,bold=false,c=INK)=>{
      const w=esc(s).length*size*(bold?0.58:0.52);text(x-w,yy,s,size,bold,c);};
    function footer(){
      line(42,44,553,44,LINE,0.7);
      text(42,32,"Preliminary educational guidance - verify with a qualified scholar and legal adviser.",7.5,false,MUTED);
      text(42,21,"Prepared by Muhammad Adnan - Miraas AI",7.5,true,MUTED);
      textR(553,21,"Page "+(pages.length+1),7.5,false,MUTED);
    }
    function newPage(first){
      if(ops.length){footer();pages.push(ops.join("\n"));}
      ops=[];
      if(first){
        rect(0,740,595,102,DARK);rect(0,736,595,4,GOLD);
        // icon motif: gold scales in a rounded-style badge
        rect(42,756,64,64,"0.10 0.16 0.14");rect(42,756,64,3,GOLD);
        circle(74,812,4,GOLD);line(74,808,74,772,GOLD,2.4);
        line(52,802,96,802,GOLD,2.4);line(62,766,86,766,GOLD,2.4);
        line(52,802,44,786,TEAL,1.6);line(52,802,60,786,TEAL,1.6);
        line(96,802,88,786,TEAL,1.6);line(96,802,104,786,TEAL,1.6);
        sector(52,786,9,Math.PI,2*Math.PI,GOLD);sector(96,786,9,Math.PI,2*Math.PI,GOLD);
        text(122,802,"Miraas AI",31,true,GOLD);
        text(122,780,"Islamic Inheritance Report  |  Hanafi fara'id",12.5,false,TEAL);
        text(122,761,"Exact fractional shares with basis and reference",9.5,false,"0.75 0.82 0.79");
        textR(553,800,new Date().toLocaleDateString("en-PK",{day:"numeric",month:"short",year:"numeric"}),10,false,WHITE);
        textR(553,778,"Inheritance Report",9,true,GOLD);
        y=708;
      }else{
        rect(0,806,595,36,DARK);rect(0,803,595,3,GOLD);
        text(42,818,"Miraas AI",14,true,GOLD);
        textR(553,818,"Inheritance Report",9,false,TEAL);
        y=776;
      }
    }
    const ensure=h=>{if(y-h<58)newPage(false);};
    newPage(true);
    // Case summary
    const heirSummary=r.shares.map(s=>{
      const n=/[\u0600-\u06FF]/.test(s.label)?s.key.replace(/([a-z])([A-Z])/g,"$1 $2"):s.label;
      return n+(s.count>1?" x"+s.count:"");}).join(", ");
    text(42,y,"Case summary",15,true,TEAL);y-=20;
    // family summary chips
    {let cx=42;
     r.shares.forEach(sh=>{
       const n=/[\u0600-\u06FF]/.test(sh.label)?sh.key.replace(/([a-z])([A-Z])/g,"$1 $2"):sh.label;
       const label=n+(sh.count>1?" x"+sh.count:"");
       const w=label.length*5.6+22;
       if(cx+w>553){cx=42;y-=26;}
       rect(cx,y-5,w,19,sh.status==="excluded"?"0.96 0.90 0.82":"0.90 0.96 0.93");
       circle(cx+10,y+4.5,3.2,sh.status==="excluded"?AMBER:TEAL);
       text(cx+17,y+1,label,9,true,INK);cx+=w+8;
     });
     y-=34;}
    // donut chart of shares
    {const palette=[GOLD,TEAL,"0.85 0.55 0.20","0.20 0.65 0.55","0.98 0.80 0.35",
        "0.35 0.80 0.70","0.75 0.45 0.15","0.15 0.50 0.45","0.90 0.65 0.25","0.45 0.75 0.65"];
     const parts=r.shares.map(sh=>({sh,v:sh.each.toNumber()*sh.count}))
       .filter(x=>x.v>0.0005);
     if(r.unallocated&&r.unallocated.toNumber()>0.0005)
       parts.push({sh:{label:"Unallocated",key:"unallocated",count:1},v:r.unallocated.toNumber()});
     if(parts.length){
       ensure(168);
       text(42,y,"Share distribution",15,true,TEAL);y-=14;
       const cx=140,cy=y-72,rad=66;let ang=Math.PI/2;
       parts.forEach((pt,i)=>{const sweep=pt.v*Math.PI*2;
         sector(cx,cy,rad,ang-sweep,ang,palette[i%palette.length]);ang-=sweep;});
       circle(cx,cy,36,WHITE);
       text(cx-30,cy+2,"PKR",9,true,MUTED);
       const amt=fmt(r.distributable);
       text(cx-amt.length*3.4,cy-13,amt,11,true,INK);
       let ly=y-22;
       parts.slice(0,9).forEach((pt,i)=>{
         const n=/[\u0600-\u06FF]/.test(pt.sh.label)?pt.sh.key.replace(/([a-z])([A-Z])/g,"$1 $2"):pt.sh.label;
         circle(238,ly+3,5,palette[i%palette.length]);
         text(250,ly,n+(pt.sh.count>1?" x"+pt.sh.count:""),10.5,true,INK);
         textR(553,ly,(pt.v*100).toFixed(1)+"%",10.5,false,MUTED);
         ly-=19;
       });
       y=cy-rad-20;
     }}
    // Estate box
    if(r.breakdown){
      const b=r.breakdown;
      const rows=[["Gross estate",b.gross],["Funeral expenses",-b.funeral],
        ["Debts"+(b.mahr?" (incl. unpaid mahr PKR "+fmt(b.mahr)+")":""),-b.debts],
        ["Bequest applied (max 1/3)",-b.bequestApplied]];
      ensure(34+rows.length*16+24);
      rect(42,y-8,511,26,DARK);
      text(54,y,"ESTATE SUMMARY",10.5,true,GOLD);y-=8;
      const boxTop=y;
      rows.forEach(([k,v],i)=>{
        rect(42,y-16,511,16,i%2?ALT:LIGHT);
        text(54,y-12,k,10,false,INK);
        textR(541,y-12,(v<0?"- ":"")+"PKR "+fmt(Math.abs(v)),10,false,INK);
        y-=16;
      });
      rect(42,y-22,511,22,"0.98 0.90 0.72");
      text(54,y-15,"Distributable estate",11,true,INK);
      textR(541,y-15,"PKR "+fmt(r.distributable),11.5,true,AMBER);
      y-=38;
    }
    // Distribution table
    ensure(60);
    text(42,y,"Distribution of shares",15,true,TEAL);y-=10;
    const cols=[[42,168],[210,66],[276,62],[338,104],[442,111]];
    const head=["Heir","Share","Percent","Amount (PKR)","Share bar"];
    rect(42,y-20,511,20,DARK);
    head.forEach((h,i)=>text(cols[i][0]+8,y-14,h,9.5,true,GOLD));
    y-=20;
    const pdfName=s=>/[\u0600-\u06FF]/.test(s.label)?
      s.key.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase()):s.label;
    const pdfText=t=>/[\u0600-\u06FF]/.test(String(t))?
      "Calculated under Hanafi fara'id; see case evidence below.":String(t);
    r.shares.forEach((s,idx)=>{
      const pct=s.each.toNumber()*100;
      const zero=s.status==="excluded"||s.each.toNumber()===0;
      const basisLines=wrap((zero?"Reason: "+pdfText(s.reason||s.basis):pdfText(s.basis))+
        "  |  "+pdfText(s.reference),104);
      const rowH=21+basisLines.length*10+4;
      ensure(rowH+6);
      rect(42,y-rowH,511,rowH,idx%2?ALT:WHITE);
      line(42,y-rowH,553,y-rowH,LINE,0.6);
      text(50,y-15,pdfName(s)+(s.count>1?"  x"+s.count:"")+(s.status==="excluded"?" (excluded)":""),10.5,true,zero?AMBER:INK);
      text(218,y-15,String(s.each),10.5,true,INK);
      text(284,y-15,pct.toFixed(2)+"%",10,false,INK);
      textR(434,y-15,fmt(s.each.toNumber()*r.distributable),10,false,INK);
      rect(450,y-17,92,8,"0.86 0.91 0.88");
      if(pct>0)rect(450,y-17,Math.max(2,92*Math.min(100,pct)/100),8,idx%2?TEAL:GOLD);
      basisLines.forEach((l,i)=>text(50,y-28-i*10,l,8,false,zero?AMBER:MUTED));
      y-=rowH;
    });
    if(r.unallocated&&r.unallocated.toNumber()>0){
      ensure(30);y-=8;
      rect(42,y-20,511,20,"0.98 0.90 0.72");
      text(50,y-14,"Unallocated surplus: "+r.unallocated+": scholarly review required",10,true,AMBER);
      y-=30;
    }
    if(r.adjustments&&r.adjustments.length){
      ensure(30);y-=6;
      wrap("Adjustment: "+r.adjustments.join(", ")+" (classical Hanafi fara'id principle)",96)
        .forEach(l=>{text(42,y,l,9.5,true,AMBER);y-=13;});
    }
    // Evidence
    const keys=new Set(r.shares.map(s=>s.key));
    const has=(...ks)=>ks.some(k=>keys.has(k));
    const ev=[];
    if(has("sons","daughters","sonsSons","sonsDaughters","father","mother","paternalGrandfather"))
      ev.push("Qur'an 4:11: children/descendants and parents; son receives the share of two daughters, each parent 1/6 with a child, mother 1/3 otherwise.");
    if(has("husband","wives","maternalBrothers","maternalSisters"))
      ev.push("Qur'an 4:12: spouses and maternal siblings; husband 1/2 or 1/4, wives 1/4 or 1/8, maternal siblings 1/6 or 1/3 shared.");
    if(has("fullBrothers","fullSisters","paternalBrothers","paternalSisters"))
      ev.push("Qur'an 4:176: kalala siblings; sister 1/2, two or more sisters 2/3, brothers and sisters share 2:1.");
    if(r.shares.some(s=>String(s.reference).includes("6732")))
      ev.push("Sahih al-Bukhari 6732; Sahih Muslim 1615: fixed shares first, residue to the closest male relative.");
    if(r.shares.some(s=>String(s.reference).includes("6736")))
      ev.push("Sahih al-Bukhari 6736: sisters take the residue alongside daughters.");
    if(r.shares.some(s=>(s.key==="paternalGrandmother"||s.key==="maternalGrandmother")&&s.status==="eligible"&&s.group.cmp(F(0))>0))
      ev.push("Grandmother's sixth: classical Hanafi fara'id on the hadith of the grandmother's sixth; juristic principle, not a direct verse.");
    if(typeof estateState!=="undefined"&&estateState.bequest>0)
      ev.push("Sahih al-Bukhari 2742; Sahih Muslim 1628: bequest limited to one-third after funeral costs and debts.");
    if(r.adjustments.some(x=>/UMARIYYATAYN/.test(x)))
      ev.push("Al-Umariyyatayn: Qur'an 4:11 with the ruling of Umar ibn al-Khattab, followed by the Hanafi school.");
    if(r.adjustments.some(x=>/AWL/.test(x)))
      ev.push("Awl: classical Hanafi fara'id juristic principle, not a direct verse.");
    if(r.adjustments.some(x=>/RADD/.test(x)))
      ev.push("Radd: classical Hanafi fara'id juristic principle, not a direct verse.");
    if(!ev.length)ev.push("Classical Hanafi fara'id principles for this case.");
    ensure(50);y-=14;
    text(42,y,"Evidence (this case)",15,true,TEAL);y-=8;
    line(42,y,553,y,GOLD,1.4);y-=16;
    ev.forEach(e=>{
      const ls=wrap(e,100);ensure(ls.length*12+6);
      rect(42,y-3,5,5,GOLD);
      ls.forEach((l,i)=>{text(56,y,l,9.5,false,INK);y-=12;});
      y-=4;
    });
    footer();pages.push(ops.join("\n"));
    // Assemble PDF
    let objs=[];const add=s=>{objs.push(s);return objs.length;};
    const f1=add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
    const f2=add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
    const contentIds=pages.map(p=>add(`<< /Length ${p.length} >>\nstream\n${p}\nendstream`));
    const pageIds=pages.map((_,i)=>add(
      `<< /Type /Page /Parent PAGES /MediaBox [0 0 595 842] /Contents ${contentIds[i]} 0 R `+
      `/Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> >>`));
    const pagesId=objs.length+1;
    objs=objs.map(o=>o.replace("PAGES",pagesId+" 0 R"));
    objs.push(`<< /Type /Pages /Kids [${pageIds.map(id=>id+" 0 R").join(" ")}] /Count ${pageIds.length} >>`);
    const catalogId=add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
    let pdf="%PDF-1.4\n";const offsets=[];
    objs.forEach((o,i)=>{offsets[i]=pdf.length;pdf+=`${i+1} 0 obj\n${o}\nendobj\n`;});
    const xref=pdf.length;
    pdf+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`;
    offsets.forEach(off=>{pdf+=String(off).padStart(10,"0")+" 00000 n \n";});
    pdf+=`trailer\n<< /Size ${objs.length+1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Blob([pdf],{type:"application/pdf"});
  }
  function downloadColouredReport(){
    if(typeof run==="function"&&!lastResult){try{run(false);}catch(e){}}
    const r=lastResult;
    if(!r){alert(document.documentElement.lang==="ur"?"پہلے حساب کریں":"Calculate first");return;}
    const blob=buildPdf(r);
    if(window.MiraasAndroid&&window.MiraasAndroid.savePdf){
      blob.arrayBuffer().then(buf=>{let bin="";const bytes=new Uint8Array(buf);
        for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));
        window.MiraasAndroid.savePdf(btoa(bin),("Miraas_AI_Report_"+new Date().toISOString().slice(0,10)+".pdf"));});
      return;
    }
    if(window.miraasDesktop&&window.miraasDesktop.savePdf){
      blob.arrayBuffer().then(buf=>window.miraasDesktop.savePdf(new Uint8Array(buf),("Miraas_AI_Report_"+new Date().toISOString().slice(0,10)+".pdf")));
      return;
    }
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download=("Miraas_AI_Report_"+new Date().toISOString().slice(0,10)+".pdf");
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  }
  window.downloadMiraasReport=downloadColouredReport;
  window.buildMiraasPdf=buildPdf;
  document.querySelectorAll("#pdfBtn").forEach(b=>b.onclick=downloadColouredReport);
  // Mic removed from chatbot (speaker kept)
  const killMic=()=>document.querySelectorAll(
    "#chatMic,.chat-mic,[data-action='mic'],button[aria-label*='mic' i],button[title*='voice input' i]")
    .forEach(el=>el.remove());
  killMic();
  new MutationObserver(killMic).observe(document.body,{childList:true,subtree:true});
})();



(function(){
 // remove hidden Dark toggle completely
 var d=document.getElementById('darkBtn'); if(d){d.remove();}
 // aria labels for inputs + steppers
 function labelAll(){
  document.querySelectorAll('input,select,textarea').forEach(function(el){
   if(el.getAttribute('aria-label'))return;
   var lab=el.closest('label'); var txt=lab?lab.innerText.trim():'';
   if(!txt){var prev=el.previousElementSibling; txt=prev?prev.innerText.trim():'';}
   if(!txt&&el.placeholder)txt=el.placeholder;
   if(txt)el.setAttribute('aria-label',txt.slice(0,80));
   if(el.type==='number'||/e-/.test(el.id||''))el.setAttribute('inputmode','numeric');
  });
  document.querySelectorAll('button').forEach(function(b){
   var t=b.innerText.trim();
   if(t==='−'||t==='-'||t==='+'){
     var row=b.closest('div,label,li,tr'); var name=row?row.innerText.replace(/[−+0-9]/g,'').trim().split('\n')[0]:'';
     b.setAttribute('aria-label',(t==='+'?'Increase ':'Decrease ')+name);
   }
  });
 }
 // example hint under Family heading (first-screen clarity)
 function hint(){
  var h=document.getElementById('hFamily'); if(!h||document.querySelector('.example-hint'))return;
  var ur=document.documentElement.dir==='rtl'||/[\u0600-\u06FF]/.test(h.innerText)&&h.innerText.indexOf('Family')<0;
  var p=document.createElement('p');p.className='example-hint';
  p.textContent=ur?'مثال پہلے سے بھری ہے، اپنے ورثا کے مطابق تعداد بدلیں۔':'Example loaded, change the counts to your family.';
  h.after(p);
 }
 // case-specific evidence: show only rows relevant to current result
 function filterEvidence(){
  var res=document.getElementById('result'); if(!res)return;
  var txt=res.innerText||''; if(txt.trim()===', '||txt.trim()==='')return;
  var bequest=0; var b=document.getElementById('e-bequest'); if(b)bequest=parseFloat(String(b.value).replace(/,/g,''))||0;
  var keep={
   '4:11':/4:11/.test(txt),'4:12':/4:12/.test(txt),'4:176':/4:176/.test(txt),
   '6732':/Residue|باقی|عصبہ/.test(txt),
   '6736':/6736|ma'a al-ghayr|مع الغیر/.test(txt),
   '2742':bequest>0,
   'Awl and Radd':/Awl|Radd|عول|رد/.test(txt)
  };
  document.querySelectorAll('section.card .row, section.card p.small').forEach(function(row){
   var t=row.innerText||'';
   for(var k in keep){ if(t.indexOf(k)>-1){ row.style.display=keep[k]?'':'none'; break; } }
  });
 }
 var obs=new MutationObserver(function(){labelAll();filterEvidence();});
 obs.observe(document.body,{childList:true,subtree:true});
 labelAll();hint();filterEvidence();
 document.addEventListener('click',function(){setTimeout(function(){labelAll();filterEvidence();},350);});
})();


(function(){
 var ur=function(){return document.documentElement.dir==='rtl'||document.documentElement.lang==='ur';};
 function toast(msg){var t=document.querySelector('.miraas-toast');if(!t){t=document.createElement('div');t.className='miraas-toast';t.setAttribute('role','status');document.body.appendChild(t);}t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove('show')},2200);}
 // preset clarity
 var tips={'umari':'Husband + mother + father','awl':'Fixed shares exceed the estate','radd':'Surplus returns to fixed-share heirs','family':'Wife, 2 sons, 1 daughter, mother'};
 document.querySelectorAll('[data-preset]').forEach(function(b){var k=b.getAttribute('data-preset');if(tips[k]){b.title=tips[k];b.setAttribute('aria-label',b.textContent.trim()+', '+tips[k]);}});
 // estate message element
 function estateMsg(){var m=document.getElementById('estateMsg');if(m)return m;var e=document.getElementById('estate');if(!e)return null;m=document.createElement('div');m.id='estateMsg';m.className='estate-msg';m.setAttribute('role','alert');e.after(m);return m;}
 function validateEstate(){
  var inputs=[].slice.call(document.querySelectorAll('#estate input'));var bad=false,total=0,deduct=0;
  inputs.forEach(function(i){var v=parseFloat(String(i.value).replace(/,/g,''));var invalid=i.value!==''&&(isNaN(v)||v<0);i.classList.toggle('invalid',invalid);if(invalid)bad=true;
   if(!isNaN(v)&&v>0){if(/funeral|debts|mahr|bequest/.test(i.id))deduct+=v;else total+=v;}});
  var m=estateMsg();if(!m)return !bad;
  if(bad){m.textContent=ur()?'رقم درست کریں، منفی یا غلط رقم نہیں ہو سکتی۔':'Fix the highlighted amount, negative or invalid values are not allowed.';m.classList.add('show');return false;}
  if(total-deduct<=0){m.textContent=ur()?'ترکہ صفر ہے، حصے دکھائے جائیں گے، رقمیں PKR 0 ہوں گی۔':'Estate is PKR 0, shares will show, amounts will be PKR 0.';m.classList.add('show');}
  else m.classList.remove('show');
  return true;
 }
 document.addEventListener('input',function(e){if(e.target.closest&&e.target.closest('#estate'))validateEstate();});
 var calc=document.getElementById('calcBtn');
 if(calc)calc.addEventListener('click',function(e){
   if(!validateEstate()){e.preventDefault();e.stopImmediatePropagation();var bad=document.querySelector('#estate input.invalid');if(bad)bad.focus();return;}
   setTimeout(replayTree,60);var m=document.getElementById('estateMsg');if(m&&m.classList.contains('show'))toast(m.textContent);
 },true);
 function replayTree(){var t=document.getElementById('tree');if(!t)return;t.classList.add('replay');void t.offsetWidth;requestAnimationFrame(function(){t.classList.remove('replay');});}
 // Enter flow
 document.addEventListener('keydown',function(e){
  if(e.key!=='Enter')return;var el=e.target;
  if(el.closest&&el.closest('#estate')){e.preventDefault();if(calc)calc.click();}
  else if(el.closest&&el.closest('#wizardStep1')&&el.tagName==='INPUT'&&el.type!=='checkbox'){e.preventDefault();var n=document.getElementById('wizardNext');if(n)n.click();}
 });
 // focus management on step change
 var lastStep='';
 function focusStep(){var a=document.querySelector('.wizard-step.active');if(!a||a.id===lastStep)return;lastStep=a.id;var h=a.querySelector('h2');if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}}
 new MutationObserver(focusStep).observe(document.body,{attributes:true,subtree:true,attributeFilter:['class']});
 // count-up amounts and percents in result table (final values exact)
 var animating=false,lastSig='';
 function countUp(){
  if(animating||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var cells=[].slice.call(document.querySelectorAll('#result td')).filter(function(td){return /^[\d,]+$/.test(td.textContent.trim())||/^\d+\.\d+%$/.test(td.textContent.trim());});
  if(!cells.length)return;var sig=cells.map(function(c){return c.textContent}).join('|');if(sig===lastSig)return;lastSig=sig;animating=true;
  var data=cells.map(function(td){var txt=td.textContent.trim();return{td:td,txt:txt,val:parseFloat(txt.replace(/,/g,'')),pct:txt.endsWith('%')};});
  var start=performance.now(),dur=650;
  function frame(now){var p=Math.min(1,(now-start)/dur);var e=1-Math.pow(1-p,3);
   data.forEach(function(d){var v=d.val*e;d.td.textContent=d.pct?v.toFixed(2)+'%':Math.round(v).toLocaleString('en-US');});
   if(p<1)requestAnimationFrame(frame);else{data.forEach(function(d){d.td.textContent=d.txt;});animating=false;}}
  requestAnimationFrame(frame);
 }
 var res=document.getElementById('result');
 if(res)new MutationObserver(function(){clearTimeout(res._cu);res._cu=setTimeout(countUp,80);}).observe(res,{childList:true,subtree:true});
 // chatbot welcome: keep API mention only in Settings
 function cleanWelcome(){document.querySelectorAll('#chatMsgs *, .chat-msgs *, [id*=chat] *').forEach(function(el){
   if(el.children.length===0&&/LLM key|API key/.test(el.textContent)&&/Assalamu|السلام/.test(el.textContent)){
     el.textContent=ur()?'السلام علیکم۔ زندہ ورثا بتائیں، مثلاً ”بیوی، 2 بیٹے، 1 بیٹی“، یا عول/رد/حجب پوچھیں۔':'Assalamu alaikum. Describe the surviving family, e.g. “wife, 2 sons, 1 daughter”, or ask about Awl, Radd or Hajb.';
   }});}
 cleanWelcome();new MutationObserver(cleanWelcome).observe(document.body,{childList:true,subtree:true});
 validateEstate();
})();


(function(){
 var ur=function(){return document.documentElement.dir==='rtl'||document.documentElement.lang==='ur';};
 var T=function(en,urdu){return ur()?urdu:en;};
 var fmt=function(n){return Math.round(n).toLocaleString('en-US');};
 // ---------- 1. Scholar review status (honest, not verified) ----------
 function addScholar(){
  var res=document.getElementById('result');if(!res||document.getElementById('scholarNote'))return;
  var d=document.createElement('div');d.id='scholarNote';d.className='scholar-note';
  d.innerHTML='<span>'+T('Scholar review is still pending. Please get the result checked by a qualified scholar before dividing property.','عالم سے تصدیق ابھی باقی ہے۔ جائیداد تقسیم کرنے سے پہلے کسی مستند عالم سے نتیجہ ضرور چیک کروائیں۔')+'</span>';
  var b=document.createElement('button');b.type='button';b.className='ghost';b.id='scholarBtn';
  b.textContent=T('Review pack summary','تصدیق پیک کا خلاصہ');
  var panel=document.createElement('div');panel.className='scholar-panel';panel.id='scholarPanel';
  panel.textContent=T('A review pack is ready for a scholar. It has the rules with references and 44 worked examples from the engine. Every total was checked. The pack also lists the points that need a scholar decision, like the grandfather view and the simplified distant relatives. Until a scholar reviews it, this app gives preliminary guidance only.','عالم کے لیے تصدیق پیک تیار ہے۔ اس میں حوالوں کے ساتھ قواعد اور انجن کی 44 مثالیں ہیں۔ ہر مجموعہ چیک کیا گیا ہے۔ جن باتوں پر عالم کی رائے چاہیے وہ بھی لکھی ہیں، مثلاً دادا کا مسئلہ اور دور کے رشتہ داروں کی سادہ تقسیم۔ جب تک عالم تصدیق نہ کرے، یہ ایپ صرف ابتدائی رہنمائی دیتی ہے۔');
  b.onclick=function(){panel.classList.toggle('show');};
  d.appendChild(b);res.after(panel);res.after(d);
 }
 // ---------- 2. Property assets ----------
 var applied=0;
 function assetRows(){return [].slice.call(document.querySelectorAll('.asset-row'));}
 function assetData(){return assetRows().map(function(r){
   var name=r.querySelector('.asset-name').value.trim();
   var val=parseFloat(r.querySelector('.asset-value').value)||0;
   return {name:name||T('Asset','اثاثہ'),value:Math.max(0,val)};
 }).filter(function(a){return a.value>0;});}
 function syncAssets(){
  var total=assetData().reduce(function(s,a){return s+a.value;},0);
  var other=document.getElementById('e-other');
  if(other){
   var cur=parseFloat(String(other.value).replace(/,/g,''))||0;
   other.value=Math.max(0,cur-applied+total);
   other.dispatchEvent(new Event('input',{bubbles:true}));
   applied=total;
  }
  var t=document.getElementById('assetsTotal');
  if(t)t.textContent=total>0?T('Assets total: PKR ','اثاثوں کا مجموعہ: روپے ')+fmt(total):'';
  return total;
 }
 function addAssetRow(name,value){
  var box=document.getElementById('assetRows');if(!box)return;
  var row=document.createElement('div');row.className='asset-row';
  row.innerHTML='<input type="text" class="asset-name" placeholder="'+T('House, land, gold, vehicle','گھر، زمین، سونا، گاڑی')+'" aria-label="'+T('Asset name','اثاثے کا نام')+'">'
   +'<input type="number" class="asset-value" min="0" inputmode="numeric" placeholder="'+T('Value PKR','قیمت روپے')+'" aria-label="'+T('Asset value','اثاثے کی قیمت')+'">'
   +'<button type="button" class="ghost asset-remove" aria-label="'+T('Remove asset','اثاثہ ہٹائیں')+'">✕</button>';
  if(name)row.querySelector('.asset-name').value=name;
  if(value)row.querySelector('.asset-value').value=value;
  row.querySelector('.asset-remove').onclick=function(){row.remove();syncAssets();};
  row.addEventListener('input',syncAssets);
  box.appendChild(row);
 }
 function addAssets(){
  var estate=document.getElementById('estate');if(!estate||document.getElementById('assetsBox'))return;
  var box=document.createElement('div');box.id='assetsBox';box.className='assets-box';
  box.innerHTML='<h3>'+T('Property and assets (optional)','جائیداد اور اثاثے (اختیاری)')+'</h3>'
   +'<p class="hint">'+T('Add each asset with its value. The total is added to the estate and the result shows every heir share in each asset.','ہر اثاثہ اس کی قیمت کے ساتھ شامل کریں۔ مجموعہ ترکے میں شامل ہو جائے گا اور نتیجے میں ہر وارث کا حصہ ہر اثاثے میں نظر آئے گا۔')+'</p>'
   +'<div id="assetRows"></div><div class="assets-total" id="assetsTotal"></div>';
  var add=document.createElement('button');add.type='button';add.className='ghost';add.id='addAssetBtn';
  add.textContent=T('+ Add asset','+ اثاثہ شامل کریں');
  add.onclick=function(){addAssetRow();var rows=assetRows();if(rows.length)rows[rows.length-1].querySelector('.asset-name').focus();};
  box.appendChild(add);
  var msg=document.getElementById('estateMsg');
  if(msg)msg.after(box);else estate.after(box);
 }
 function heirRows(){
  var rows=[];
  document.querySelectorAll('#result table tr').forEach(function(tr){
   var c=[].slice.call(tr.querySelectorAll('td')).map(function(td){return td.innerText.replace(/\s+/g,' ').trim();});
   if(c.length>=4){var pct=parseFloat(c[2]);if(!isNaN(pct))rows.push({name:c[0],share:c[1],pct:pct,amount:c[3]});}
  });
  return rows;
 }
 function renderAssetResult(){
  var old=document.getElementById('assetResult');if(old)old.remove();
  var assets=assetData();var heirs=heirRows();
  var res=document.getElementById('result');
  if(!assets.length||!heirs.length||!res)return;
  var d=document.createElement('div');d.id='assetResult';d.className='asset-result';
  var html='<h3>'+T('Share in each asset','ہر اثاثے میں حصہ')+'</h3>';
  var esc=function(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');};
  assets.forEach(function(a){
   html+='<div class="asset-line"><b>'+esc(a.name)+'</b> · PKR '+fmt(a.value)+'<br>'
    +heirs.map(function(h){var f=h.share.split('/');var each=f.length===2?parseFloat(f[0])/parseFloat(f[1]):(parseFloat(h.share)||0);var m=h.name.match(/×\s*(\d+)/);var count=m?parseInt(m[1],10):1;return esc(h.name)+': PKR '+fmt(a.value*each*count);}).join(' · ')+'</div>';
  });
  d.innerHTML=html;
  res.after(d);
 }
 function init(){addScholar();addAssets();}
 init();
 var calc=document.getElementById('calcBtn');
 if(calc)calc.addEventListener('click',function(){syncAssets();setTimeout(function(){init();renderAssetResult();},250);},true);
 new MutationObserver(function(){init();}).observe(document.body,{childList:true,subtree:true});
 window.miraasAssetData=assetData;
})();
