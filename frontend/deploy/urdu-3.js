// ---------- PDF report download ----------
(function(){
  const UR=document.documentElement.lang==="ur";
  const L=(en,ur)=>UR?ur:en;
  const btn=document.createElement("button");
  btn.type="button";btn.className="ghost no-print";btn.id="pdfBtn";
  btn.textContent="⬇ "+L("Download PDF report","PDF رپورٹ ڈاؤن لوڈ کریں");
  const printBtn=document.getElementById("printBtn");
  if(printBtn)printBtn.after(btn);
  btn.onclick=()=>{
    if(!lastResult)run(false);
    if(!lastResult)return;
    const r=lastResult,a=analyzeIntelligence(currentHeirs(),estateState,r);
    const rows=r.shares.map(s=>`<tr><td>${s.label}</td><td>${s.count}</td><td>${s.each}</td>
      <td>${(s.each.toNumber()*100).toFixed(2)}%</td><td>${fmt(s.each.toNumber()*r.distributable)}</td>
      <td>${s.basis}<br><i>${s.reference}</i></td></tr>`).join("");
    const trace=r.trace.map(t=>`<li><b>${t.rule}</b>, ${t.derivation} <i>(${t.reference})</i></li>`).join("");

    // Evidence according to THIS case only (not a generic list)
    const keys=new Set(r.shares.map(s=>s.key));
    const has=(...ks)=>ks.some(k=>keys.has(k));
    const rules=r.trace.map(t=>t.rule);
    const adj=r.adjustments;
    const ev=[];
    if(has("sons","daughters","sonsSons","sonsDaughters","father","mother","paternalGrandfather"))
      ev.push(L("<b>Qur'an 4:11</b>, children/descendants and parents: son receives the share of two daughters; daughter 1/2, two or more 2/3; each parent 1/6 with a child, mother 1/3 otherwise (grandfather stands in father's place in Hanafi fara'id).",
                "<b>قرآن 4:11</b>, اولاد اور والدین: بیٹے کو دو بیٹیوں کے برابر؛ بیٹی 1/2، دو یا زیادہ 2/3؛ بچے کے ساتھ ہر والدین 1/6، ورنہ والدہ 1/3 (حنفی فرائض میں دادا والد کی جگہ)۔"));
    if(has("husband","wives","maternalBrothers","maternalSisters"))
      ev.push(L("<b>Qur'an 4:12</b>, spouses and maternal siblings: husband 1/2 or 1/4, wives 1/4 or 1/8 (reduced by a descendant); maternal siblings 1/6, or 1/3 shared equally.",
                "<b>قرآن 4:12</b>, شریکِ حیات اور ماں شریک بہن بھائی: شوہر 1/2 یا 1/4، بیویاں 1/4 یا 1/8 (اولاد سے کم)؛ ماں شریک 1/6 یا مشترکہ 1/3 برابر۔"));
    if(has("fullBrothers","fullSisters","paternalBrothers","paternalSisters"))
      ev.push(L("<b>Qur'an 4:176</b>, kalala siblings: full/paternal sister 1/2, two or more 2/3, brothers and sisters share 2:1.",
                "<b>قرآن 4:176</b>, کلالہ بہن بھائی: حقیقی/باپ شریک بہن 1/2، دو یا زیادہ 2/3، بھائی بہن 2:1 میں شریک۔"));
    if(rules.includes("RESIDUE-ALLOCATED")||rules.includes("باقی کی تقسیم"))
      ev.push(L("<b>Sahih al-Bukhari 6732 · Sahih Muslim 1615</b>, fixed shares first, residue to the closest male relative (asabah).",
                "<b>صحیح بخاری 6732 · صحیح مسلم 1615</b>, پہلے مقررہ حصے، باقی قریب ترین مرد رشتہ دار (عصبہ) کو۔"));
    if(rules.some(x=>x.includes("SISTERS-WITH-DAUGHTERS")||x.includes("عصبہ مع الغیر")))
      ev.push(L("<b>Sahih al-Bukhari 6736</b>, sisters take the residue alongside daughters (asabah ma'a al-ghayr).",
                "<b>صحیح بخاری 6736</b>, بہنیں بیٹیوں کے ساتھ باقی لیتی ہیں (عصبہ مع الغیر)۔"));
    if(r.shares.some(s=>(s.key==="paternalGrandmother"||s.key==="maternalGrandmother")
        &&s.status==="eligible"&&s.group.cmp(F(0))>0))
      ev.push(L("<b>Grandmother's sixth</b>, classical Hanafi fara'id (al-Sirajiyyah), on the hadith of the grandmother's sixth; eligible grandmothers share 1/6. Juristic principle, not a direct verse.",
                "<b>دادی/نانی کا چھٹا حصہ</b>, کلاسیکی حنفی فرائض، دادی کے چھٹے حصے کی حدیث کی بنیاد پر؛ اہل دادی نانی مل کر 1/6 لیتی ہیں۔ فقہی اصول، براہِ راست آیت نہیں۔"));
    if(estateState.bequest>0)
      ev.push(L("<b>Sahih al-Bukhari 2742 · Sahih Muslim 1628</b>, bequest limited to one-third of the estate after funeral costs and debts.",
                "<b>صحیح بخاری 2742 · صحیح مسلم 1628</b>, وصیت تکفین اور قرض کے بعد ترکہ کے ایک تہائی تک محدود۔"));
    if(adj.includes("UMARIYYATAYN")||adj.includes("عمریتین"))
      ev.push(L("<b>Al-Umariyyatayn</b>, Qur'an 4:11 with the ruling of Umar ibn al-Khattab, followed by the Hanafi school: mother takes 1/3 of the remainder after the spouse.",
                "<b>عمریتین</b>, قرآن 4:11 مع فیصلہ عمر بن خطابؓ، حنفی مسلک کے مطابق: والدہ شریکِ حیات کے بعد باقی کا 1/3 لیتی ہے۔"));
    if(adj.includes("AWL")||adj.includes("عول"))
      ev.push(L("<b>Awl</b>, classical Hanafi fara'id juristic principle (not a direct verse): fixed shares exceeded the estate, so each was reduced in the same proportion.",
                "<b>عول</b>, کلاسیکی حنفی فرائض کا فقہی اصول (براہِ راست آیت نہیں): مقررہ حصے ترکہ سے بڑھ گئے، اس لیے ہر حصہ اسی تناسب سے کم ہوا۔"));
    if(adj.includes("RADD")||adj.includes("رد"))
      ev.push(L("<b>Radd</b>, classical Hanafi fara'id juristic principle (not a direct verse): surplus returned to fixed-share heirs except the spouse.",
                "<b>رد</b>, کلاسیکی حنفی فرائض کا فقہی اصول (براہِ راست آیت نہیں): اضافی شریکِ حیات کے سوا مقررہ ورثا کو واپس۔"));
    const evidenceHtml=ev.length
      ?`<h2>${L("Evidence for this case","اس مسئلے کے دلائل")}</h2><ul>${ev.map(e=>`<li>${e}</li>`).join("")}</ul>`:"";

    const html=`<!DOCTYPE html><html lang="${UR?"ur":"en"}" dir="${UR?"rtl":"ltr"}"><head><meta charset="utf-8">
    <title>Miraas AI Report</title><style>
    body{font-family:Georgia,serif;color:#1a1a1a;max-width:820px;margin:36px auto;padding:0 28px;line-height:1.6}
    h1{text-align:center;margin-bottom:2px}h2{border-bottom:2px solid #b8860b;padding-bottom:5px;margin-top:30px}
    .sub{text-align:center;color:#666}table{width:100%;border-collapse:collapse;font-size:14px}
    th,td{border:1px solid #ddd;padding:8px;text-align:start}th{background:#faf3e0}
    .foot{margin-top:34px;color:#666;font-size:12.5px;text-align:center}</style></head><body>
    <h1>Miraas AI, میراث</h1><p class="sub">${L("Islamic inheritance report (Hanafi subset)","اسلامی وراثت رپورٹ (حنفی مسلک)")} · ${new Date().toLocaleDateString(UR?"ur-PK":"en-PK")}</p>
    <h2>${L("Distribution","تقسیم")}</h2>
    <p>${L("Gross estate","کل ترکہ")}: PKR ${fmt(r.breakdown?r.breakdown.gross:r.distributable)} · ${L("Distributable","قابلِ تقسیم")}: PKR ${fmt(r.distributable)}</p>
    <table><tr><th>${L("Heir","وارث")}</th><th>${L("Count","تعداد")}</th><th>${L("Each share","ہر ایک کا حصہ")}</th><th>%</th><th>${L("Amount (PKR)","رقم (روپے)")}</th><th>${L("Basis · Reference","بنیاد · حوالہ")}</th></tr>${rows}</table>
    ${a.namedCases.length?`<h2>${L("Named case","مشہور مسئلہ")}</h2><p><b>${a.namedCases[0].name}</b>, ${a.namedCases[0].detail}</p>`:""}
    <h2>${L("Summary","خلاصہ")}</h2><p>${a.summary.romanUrdu}</p>
    ${evidenceHtml}
    <h2>${L("Reasoning trace","استدلال")}</h2><ol>${trace}</ol>
    <p class="foot">${L("Preliminary educational guidance only. Please verify with a qualified scholar and legal adviser before distributing property. Prepared by Muhammad Adnan.",
      "صرف تعلیمی رہنمائی، تقسیم سے پہلے عالم اور قانونی مشیر سے تصدیق کریں۔ محمد عدنان۔")}</p>
    <script>window.onload=()=>setTimeout(()=>window.print(),350)<\/script></body></html>`;
    const w=window.open("","_blank");
    if(w){w.document.write(html);w.document.close();}
    else{const blob=new Blob([html],{type:"text/html"});
      const aEl=document.createElement("a");aEl.href=URL.createObjectURL(blob);
      aEl.download="Miraas_AI_Report.html";aEl.click();}
  };
})();

// ---------- Portal nav + scroll reveal ----------
(function(){
  const UR=document.documentElement.lang==="ur";
  const L=(en,ur)=>UR?ur:en;
  const cards=[...document.querySelectorAll("main .card")];
  const ids=["familyCard","estateCard","wordsCard","treeCard","resultCard","intelCard","reasonCard","verifyCard"];
  cards.forEach((c,i)=>{if(ids[i])c.id=ids[i];});
  const nav=document.createElement("div");nav.id="portalNav";
  [[L("Family","خاندان"),"familyCard"],[L("Estate","ترکہ"),"estateCard"],
   [L("Result","نتیجہ"),"resultCard"],[L("Intelligence","ذہانت"),"intelCard"],
   [L("Reasoning","استدلال"),"reasonCard"]].forEach(([label,id])=>{
    const a=document.createElement("a");a.href="#"+id;a.textContent=label;a.dataset.target=id;nav.appendChild(a);});
  document.body.appendChild(nav);
  const io=new IntersectionObserver(es=>es.forEach(e=>{
    if(e.isIntersecting){e.target.classList.add("reveal");
      nav.querySelectorAll("a").forEach(a=>a.classList.toggle("active",a.dataset.target===e.target.id));}
  }),{threshold:.12});
  document.querySelectorAll(".card,.hero").forEach(el=>io.observe(el));
  setTimeout(()=>document.querySelectorAll(".card,.hero").forEach(el=>el.classList.add("reveal")),1200);
})();

// ---------- Describe-in-words optional + wasiyat condition ----------
(function(){
  const UR=document.documentElement.lang==="ur";
  const L=(en,ur)=>UR?ur:en;
  // Describe in words: collapsed by default, tap heading to open
  const nl=document.getElementById("nl");
  if(nl){
    const card=nl.closest(".card"), head=card.querySelector("h2");
    const body=[...card.children].filter(el=>el!==head);
    body.forEach(el=>el.style.display="none");
    head.style.cursor="pointer";
    head.innerHTML+=` <span class="small">(${L("optional, tap to open","اختیاری، کھولنے کے لیے دبائیں")})</span>`;
    let open=false;
    head.onclick=()=>{open=!open;body.forEach(el=>el.style.display=open?"":"none");};
  }
  // Wasiyat (bequest) condition
  const estate=document.getElementById("estate");
  if(estate){
    const box=document.createElement("div");
    box.innerHTML=`<label class="row"><span>${L("Bequest (wasiyat) is for an heir","وصیت کسی وارث کے حق میں ہے")}</span>
      <input type="checkbox" id="bequestHeir"></label>
      <p class="small" id="wasiyatNote">${L("Wasiyat limit: maximum 1/3 of the estate after funeral costs and debts, for a non-heir. For an heir, the other heirs' consent after death is required.",
      "وصیت کی حد: تکفین اور قرض کے بعد ترکہ کا زیادہ سے زیادہ 1/3، غیر وارث کے لیے۔ وارث کے حق میں ہو تو باقی ورثا کی رضامندی ضروری ہے۔")}</p>`;
    estate.after(box);
    const cb=box.querySelector("#bequestHeir"), note=box.querySelector("#wasiyatNote");
    cb.onchange=()=>{note.innerHTML=cb.checked
      ?"<b>"+L("Condition: this wasiyat needs the other heirs' consent after death; without consent it is not applied.",
                "شرط: اس وصیت کے لیے باقی ورثا کی رضامندی ضروری ہے؛ رضامندی کے بغیر لاگو نہیں ہوگی۔")+"</b>"
      :L("Wasiyat limit: maximum 1/3 of the estate after funeral costs and debts, for a non-heir.",
         "وصیت کی حد: تکفین اور قرض کے بعد ترکہ کا زیادہ سے زیادہ 1/3، غیر وارث کے لیے۔");};
  }
})();

// ---------- Verify / Reasoning / Intelligence removed from UI ----------
(function(){
  ["intelligence","graph","trace","verifyInputs"].forEach(id=>{
    const el=document.getElementById(id);
    const card=el&&el.closest(".card");
    if(card)card.style.display="none";
  });
  document.querySelectorAll('#portalNav a[data-target="intelCard"],#portalNav a[data-target="reasonCard"]')
    .forEach(a=>a.style.display="none");
})();

// ---------- PDF direct download (no popup needed) ----------
(function(){
  function makePdf(lines){
    const esc=s=>s.replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)")
      .replace(/[^\x20-\x7E]/g,"");
    const perPage=46,pages=[];
    for(let i=0;i<lines.length;i+=perPage)pages.push(lines.slice(i,i+perPage));
    if(!pages.length)pages.push(["Miraas AI"]);
    let objs=[],offsets=[];
    const add=s=>{objs.push(s);return objs.length;};
    const fontId=add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
    const pageIds=[];
    const contentIds=pages.map(page=>{
      let stream="BT /F1 13 Tf 48 800 Td 16 TL ";
      page.forEach((line,i)=>{stream+=(i?"T* ":"")+`(${esc(line)}) Tj `;});
      stream+="ET";
      return add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    });
    pages.forEach((_,i)=>{
      pageIds.push(add(`<< /Type /Page /Parent PAGES /MediaBox [0 0 595 842] /Contents ${contentIds[i]} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>`));
    });
    const pagesId=objs.length+1;
    objs=objs.map(o=>o.replace("PAGES",pagesId+" 0 R"));
    objs.push(`<< /Type /Pages /Kids [${pageIds.map(id=>id+" 0 R").join(" ")}] /Count ${pageIds.length} >>`);
    const catalogId=add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
    let pdf="%PDF-1.4\n";
    objs.forEach((o,i)=>{offsets[i]=pdf.length;pdf+=`${i+1} 0 obj\n${o}\nendobj\n`;});
    const xref=pdf.length;
    pdf+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`;
    offsets.forEach(off=>{pdf+=String(off).padStart(10,"0")+" 00000 n \n";});
    pdf+=`trailer\n<< /Size ${objs.length+1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Blob([pdf],{type:"application/pdf"});
  }
  const wrap=(text,width)=>{const words=String(text).split(/\s+/);const out=[];let line="";
    for(const w of words){if((line+" "+w).trim().length>width){out.push(line.trim());line=w;}else line+=" "+w;}
    if(line.trim())out.push(line.trim());return out;};
  const btn=document.getElementById("pdfBtn");
  if(!btn)return;
  btn.onclick=()=>{
    if(!lastResult)run(false);
    if(!lastResult)return;
    const r=lastResult;
    const lines=["Miraas AI - Inheritance Report","Date: "+new Date().toLocaleDateString("en-PK"),""];
    if(r.breakdown)lines.push(`Gross estate: PKR ${fmt(r.breakdown.gross)}`,
      `Distributable: PKR ${fmt(r.distributable)}`,"");
    lines.push("DISTRIBUTION","");
    r.shares.forEach(s=>{
      lines.push(`${s.label} x${s.count}: ${s.each} (${(s.each.toNumber()*100).toFixed(2)}%) - PKR ${fmt(s.each.toNumber()*r.distributable)}`);
      wrap((s.status==="excluded"?"Reason: "+s.reason:s.basis)+" | "+s.reference,92)
        .forEach(l=>lines.push("   "+l));
    });
    if(r.unallocated.toNumber()>0)lines.push(`Unallocated surplus: ${r.unallocated}: scholarly review required`);
    lines.push("","EVIDENCE (this case)","");
    const refs=[...new Set(r.shares.map(s=>s.reference).filter(Boolean))];
    refs.forEach(ref=>wrap(ref,92).forEach(l=>lines.push("- "+l)));
    if(r.adjustments.length)lines.push("Adjustment: "+r.adjustments.join(", ")+" (classical Hanafi fara'id principle)");
    lines.push("","Preliminary educational guidance only - verify with a qualified",
      "scholar and legal adviser before distributing property.",
      "Prepared by Muhammad Adnan - Miraas AI");
    const a=document.createElement("a");
    a.href=URL.createObjectURL(makePdf(lines));
    a.download=("Miraas_AI_Report_"+new Date().toISOString().slice(0,10)+".pdf");
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  };
})();


// ---------- Saved cases (localStorage) ----------
(function(){
  const UR=document.documentElement.lang==="ur";
  const L=(en,ur)=>UR?ur:en;
  const KEY="miraasSavedCases";
  const card=document.createElement("section");card.className="card no-print";
  card.innerHTML=`<h2>${L("Saved cases","محفوظ کیسز")}</h2>
    <p><button class="ghost" id="saveCaseBtn" type="button">💾 ${L("Save case","کیس محفوظ کریں")}</button></p>
    <div id="savedCases"></div>`;
  const main=document.querySelector("main");
  const footer=main.querySelector("footer");
  main.insertBefore(card,footer);
  const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||[]}catch(e){return[]}};
  const store=cases=>localStorage.setItem(KEY,JSON.stringify(cases));
  function render(){
    const cases=load(), box=card.querySelector("#savedCases");
    if(!cases.length){box.innerHTML=`<p class="small">${L("No saved cases yet.","ابھی کوئی کیس محفوظ نہیں۔")}</p>`;return;}
    box.innerHTML=cases.map((c,i)=>`<div class="row"><span>${c.label}</span><span>
      <button class="ghost" data-load="${i}" type="button">${L("Load","کھولیں")}</button>
      <button class="ghost" data-del="${i}" type="button">${L("Delete","حذف کریں")}</button></span></div>`).join("");
    box.querySelectorAll("[data-load]").forEach(b=>b.onclick=()=>{
      const c=load()[Number(b.dataset.load)];if(!c)return;
      FIELDS.forEach(([k])=>state[k]=c.state[k]||0);
      ESTATE.forEach(([k])=>estateState[k]=c.estate[k]||0);
      renderInputs();run(false);window.scrollTo({top:0,behavior:"smooth"});});
    box.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{
      const cases2=load();cases2.splice(Number(b.dataset.del),1);store(cases2);render();});
  }
  card.querySelector("#saveCaseBtn").onclick=()=>{
    const cases=load();
    cases.unshift({label:new Date().toLocaleString(UR?"ur-PK":"en-PK"),
      state:{...state},estate:{...estateState}});
    store(cases.slice(0,30));render();};
  render();
})();


// ---------- Munasakhat UI (optional, collapsible) ----------
(function(){
  const UR=document.documentElement.lang==="ur";
  const L=(en,ur)=>UR?ur:en;
  const SECOND=[["husband",L("Husband","شوہر"),1],["wives",L("Wives","بیویاں"),4],
    ["father",L("Father","والد"),1],["mother",L("Mother","والدہ"),1],
    ["sons",L("Sons","بیٹے"),20],["daughters",L("Daughters","بیٹیاں"),20],
    ["fullBrothers",L("Full brothers","حقیقی بھائی"),20],
    ["fullSisters",L("Full sisters","حقیقی بہنیں"),20]];
  const secondState={};SECOND.forEach(([k])=>secondState[k]=0);
  const card=document.createElement("section");card.className="card no-print";
  card.innerHTML=`<h2 style="cursor:pointer" id="munHead">${L("Munasakhat (second death)","مناسخہ (دوسری وفات)")}
    <span class="small">(${L("optional, tap to open","اختیاری، کھولنے کے لیے دبائیں")})</span></h2>
    <div id="munBody" style="display:none">
    <p class="small">${L("Simplified: one heir dies before division; that one person's share is redistributed among their own heirs below. No debts/wasiyat at the second stage. Scholarly review required.",
      "سادہ صورت: ایک وارث تقسیم سے پہلے وفات پا جائے؛ اس ایک فرد کا حصہ اس کے اپنے ورثا میں دوبارہ تقسیم ہوتا ہے۔ دوسرے مرحلے میں قرض/وصیت شامل نہیں۔ عالم کی جانچ ضروری ہے۔")}</p>
    <label class="small">${L("Who died second?","دوسری وفات کس کی ہوئی؟")}<br>
    <select id="munWho" style="width:100%;padding:11px;border-radius:12px;margin-top:5px"></select></label>
    <h3>${L("Second deceased's heirs","دوسرے مرحوم کے ورثا")}</h3>
    <div id="munFamily"></div>
    <p><button class="ghost" id="munCalc" type="button">${L("Calculate Munasakhat","مناسخہ معلوم کریں")}</button></p>
    <div id="munOut"></div></div>`;
  const main=document.querySelector("main");
  main.insertBefore(card,main.querySelector("footer"));
  const body=card.querySelector("#munBody"),who=card.querySelector("#munWho");
  function refreshWho(){
    if(!lastResult)run(false);
    const opts=(lastResult?lastResult.shares:[])
      .filter(s=>s.status==="eligible"&&s.each.cmp(F(0))>0);
    who.innerHTML=opts.map(s=>`<option value="${s.key}">${s.label}, ${s.each} (${(s.each.toNumber()*100).toFixed(1)}%)</option>`).join("");
  }
  function renderSecond(){
    card.querySelector("#munFamily").innerHTML=SECOND.map(([k,label])=>
      `<div class="row"><span>${label}</span><span class="stepper">
       <button type="button" data-mdec="${k}">−</button><b>${secondState[k]}</b>
       <button type="button" data-minc="${k}">+</button></span></div>`).join("");
    card.querySelectorAll("[data-minc],[data-mdec]").forEach(b=>b.onclick=()=>{
      const k=b.dataset.minc||b.dataset.mdec,d=b.dataset.minc?1:-1;
      const max=SECOND.find(x=>x[0]===k)[2];
      secondState[k]=Math.min(max,Math.max(0,secondState[k]+d));
      if(k==="husband"&&secondState.husband)secondState.wives=0;
      if(k==="wives"&&secondState.wives)secondState.husband=0;
      renderSecond();});
  }
  renderSecond();
  let open=false;
  card.querySelector("#munHead").onclick=()=>{open=!open;
    body.style.display=open?"":"none";if(open)refreshWho();};
  card.querySelector("#munCalc").onclick=()=>{
    const out=card.querySelector("#munOut");
    try{
      refreshWho();
      const second={...secondState,husband:!!secondState.husband,
        father:!!secondState.father,mother:!!secondState.mother};
      const r=munasakhatMiraas(currentHeirs(),who.value,second,estateState);
      out.innerHTML=r.warnings.map(w=>`<div class="warn">${w}</div>`).join("")+
        `<table><tr><th>${L("Heir","وارث")}</th><th>${L("Final share","حتمی حصہ")}</th><th>%</th><th>${L("Basis · Reference","بنیاد · حوالہ")}</th></tr>`+
        r.finalShares.map(s=>`<tr><td><b>${s.label}</b>${s.count>1?" × "+s.count:""}${s.status==="excluded"?" ("+L("excluded","محروم")+")":""}</td>
          <td>${s.each}</td><td>${(s.each.toNumber()*100).toFixed(2)}%</td>
          <td class="small">${s.status==="excluded"||s.each.cmp(F(0))===0?"<b>"+L("Reason: ","وجہ: ")+"</b>"+(s.reason||s.basis):s.basis}<br><span class="ref">${s.reference}</span></td></tr>`).join("")+
        (r.unallocated.cmp(F(0))>0?`<tr><td><b>${L("Unallocated surplus","غیر تقسیم شدہ اضافی")}</b></td><td>${r.unallocated}</td><td>${(r.unallocated.toNumber()*100).toFixed(2)}%</td><td class="small">${L("Scholarly review required","عالم کی جانچ ضروری")}</td></tr>`:"")+
        `</table>`;
    }catch(e){out.innerHTML=`<div class="warn"><b>${L("Calculation refused.","حساب روک دیا گیا۔")}</b> ${e.message}</div>`;}
  };
})();

// ---------- Module order (laptop grid) ----------
(function(){
  document.querySelectorAll("main .card").forEach(card=>{
    const t=card.textContent;
    if(/Munasakhat|مناسخہ/.test(t))card.style.order="9";
    if(/Saved cases|محفوظ کیسز|Save case/.test(t))card.style.order="10";
  });
})();

// ---------- Module order by heading ----------
(function(){
  const map=[[/^Family$|^خاندان$/,1],[/Estate|ترکہ/,2],[/Describe|الفاظ/,3],
    [/Family tree|خاندانی شجرہ/,5],[/Distribution|تقسیم$/,6],
    [/evidence|دلائل/,7],[/Munasakhat|مناسخہ/,9],
    [/Saved|محفوظ/,10],[/Intelligence|ذہانت/,20],[/Reasoning|استدلال/,21],[/Verify|جانچیں/,22]];
  document.querySelectorAll("main .card").forEach(card=>{
    const h=card.querySelector("h2"); if(!h)return;
    for(const [re,order] of map){ if(re.test(h.textContent.trim())){card.style.order=order;break;} }
  });
  const calc=document.querySelector(".calc-bar"); if(calc)calc.style.order="4";
})();

// ---------- Saved cases removed ----------
(function(){
  document.querySelectorAll("main .card").forEach(card=>{
    if(/Saved cases|محفوظ کیسز|Save case|کیس محفوظ/.test(card.textContent))card.style.display="none";
  });
  document.querySelectorAll("#saveCaseBtn,.save-case").forEach(el=>el.style.display="none");
})();

// ---------- Download PDF report button (top bar + result) ----------
(function(){
  function makePdf(lines){
    const esc=s=>String(s).replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)").replace(/[^\x20-\x7E]/g,"");
    const perPage=46,pages=[];
    for(let i=0;i<lines.length;i+=perPage)pages.push(lines.slice(i,i+perPage));
    if(!pages.length)pages.push(["Miraas AI"]);
    let objs=[];const add=s=>{objs.push(s);return objs.length;};
    const fontId=add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
    const contentIds=pages.map(page=>{
      let stream="BT /F1 13 Tf 48 800 Td 16 TL ";
      page.forEach((line,i)=>{stream+=(i?"T* ":"")+`(${esc(line)}) Tj `;});
      stream+="ET";
      return add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    });
    const pageIds=pages.map((_,i)=>add(`<< /Type /Page /Parent PAGES /MediaBox [0 0 595 842] /Contents ${contentIds[i]} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>`));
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
  const wrap=(text,width)=>{const words=String(text).split(/\s+/);const out=[];let line="";
    for(const w of words){if((line+" "+w).trim().length>width){out.push(line.trim());line=w;}else line+=" "+w;}
    if(line.trim())out.push(line.trim());return out;};
  function downloadReport(){
    if(typeof run==="function"&&!lastResult){try{run(false);}catch(e){}}
    const r=lastResult;
    if(!r){alert(document.documentElement.lang==="ur"?"پہلے حساب کریں":"Calculate first");return;}
    const lines=["Miraas AI - Inheritance Report","Date: "+new Date().toLocaleDateString("en-PK"),""];
    if(r.breakdown)lines.push(`Gross estate: PKR ${fmt(r.breakdown.gross)}`,`Distributable: PKR ${fmt(r.distributable)}`,"");
    lines.push("DISTRIBUTION","");
    const pdfName=s=>/[\x00-\x7F]/.test(s.label)&&!/[\u0600-\u06FF]/.test(s.label)?s.label:
      s.key.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
    const pdfText=t=>/[\u0600-\u06FF]/.test(String(t))?
      "Calculated under Hanafi fara'id; see case evidence below.":String(t);
    r.shares.forEach(s=>{
      lines.push(`${pdfName(s)} x${s.count}: ${s.each} (${(s.each.toNumber()*100).toFixed(2)}%) - PKR ${fmt(s.each.toNumber()*r.distributable)}`);
      wrap((s.status==="excluded"||s.each.toNumber()===0?"Reason: "+pdfText(s.reason||s.basis):pdfText(s.basis))+" | "+pdfText(s.reference),92).forEach(l=>lines.push("   "+l));
    });
    if(r.unallocated&&r.unallocated.toNumber()>0)lines.push(`Unallocated surplus: ${r.unallocated}: scholarly review required`);
    lines.push("","EVIDENCE (this case)","");
    const pdfKeys=new Set(r.shares.map(s=>s.key));
    const pdfHas=(...ks)=>ks.some(k=>pdfKeys.has(k));
    const pdfEv=[];
    if(pdfHas("sons","daughters","sonsSons","sonsDaughters","father","mother","paternalGrandfather"))
      pdfEv.push("Qur'an 4:11 - children/descendants and parents; son receives the share of two daughters, each parent 1/6 with a child, mother 1/3 otherwise.");
    if(pdfHas("husband","wives","maternalBrothers","maternalSisters"))
      pdfEv.push("Qur'an 4:12 - spouses and maternal siblings; husband 1/2 or 1/4, wives 1/4 or 1/8, maternal siblings 1/6 or 1/3 shared.");
    if(pdfHas("fullBrothers","fullSisters","paternalBrothers","paternalSisters"))
      pdfEv.push("Qur'an 4:176 - kalala siblings; sister 1/2, two or more sisters 2/3, brothers and sisters share 2:1.");
    if(r.shares.some(s=>String(s.reference).includes("6732")))
      pdfEv.push("Sahih al-Bukhari 6732; Sahih Muslim 1615 - fixed shares first, residue to the closest male relative.");
    if(r.shares.some(s=>String(s.reference).includes("6736")))
      pdfEv.push("Sahih al-Bukhari 6736 - sisters take the residue alongside daughters.");
    if(r.shares.some(s=>(s.key==="paternalGrandmother"||s.key==="maternalGrandmother")&&s.status==="eligible"&&s.group.cmp(F(0))>0))
      pdfEv.push("Grandmother's sixth - classical Hanafi fara'id on the hadith of the grandmother's sixth; juristic principle, not a direct verse.");
    if(typeof estateState!=="undefined"&&estateState.bequest>0)
      pdfEv.push("Sahih al-Bukhari 2742; Sahih Muslim 1628 - bequest limited to one-third after funeral costs and debts.");
    if(r.adjustments.some(x=>/UMARIYYATAYN|عمریتین/.test(x)))
      pdfEv.push("Al-Umariyyatayn - Qur'an 4:11 with the ruling of Umar ibn al-Khattab, followed by the Hanafi school.");
    if(r.adjustments.some(x=>/AWL|عول/.test(x)))
      pdfEv.push("Awl - classical Hanafi fara'id juristic principle, not a direct verse.");
    if(r.adjustments.some(x=>/RADD|رد/.test(x)))
      pdfEv.push("Radd - classical Hanafi fara'id juristic principle, not a direct verse.");
    if(!pdfEv.length)pdfEv.push("Classical Hanafi fara'id principles for this case.");
    pdfEv.forEach(ref=>wrap(ref,92).forEach(l=>lines.push("- "+l)));
    if(r.adjustments&&r.adjustments.length)lines.push("Adjustment: "+r.adjustments.join(", ")+" (classical Hanafi fara'id principle)");
    lines.push("","Preliminary educational guidance only - verify with a qualified","scholar and legal adviser before distributing property.","Prepared by Muhammad Adnan - Miraas AI");
    const blob=makePdf(lines);
    if(window.MiraasAndroid&&window.MiraasAndroid.savePdf){
      blob.arrayBuffer().then(buf=>{let bin="";const bytes=new Uint8Array(buf);
        for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));
        window.MiraasAndroid.savePdf(btoa(bin),("Miraas_AI_Report_"+new Date().toISOString().slice(0,10)+".pdf"));});
      return;
    }
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download=("Miraas_AI_Report_"+new Date().toISOString().slice(0,10)+".pdf");
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  }
  const ur=document.documentElement.lang==="ur";
  const btn=document.createElement("button");
  btn.id="pdfBtn";btn.type="button";
  btn.textContent=ur?"⬇ PDF رپورٹ":"⬇ Download PDF report";
  btn.style.cssText="background:#f5a623;color:#111;font-weight:800;border:none;border-radius:12px;padding:11px 18px;cursor:pointer;font-size:14px;margin-inline-start:10px";
  btn.onclick=downloadReport;
  btn.style.cssText+=";display:block;margin:26px auto 10px;padding:16px 34px;font-size:16px;border-radius:14px";
  (document.querySelector("main")||document.body).appendChild(btn);
  window.downloadMiraasReport=downloadReport;
})();

// ---------- Dashboard order + download last ----------
(function(){
  const map=[[/^Family$|^خاندان$/,1],[/Estate|ترکہ/,2],[/Describe|الفاظ/,3],
    [/Family tree|خاندانی/,6],[/Distribution|تقسیم/,5],[/evidence|دلائل/,7],
    [/Munasakhat|مناسخہ/,9]];
  document.querySelectorAll("main .card").forEach(card=>{
    const h=card.querySelector("h2");if(!h)return;
    for(const [re,o] of map){if(re.test(h.textContent.trim())){card.style.order=o;break;}}
  });
  const calc=document.querySelector(".calc-bar");if(calc)calc.style.order="4";
  const pdf=document.getElementById("pdfBtn");
  if(pdf){pdf.style.order="99";pdf.style.gridColumn="1/-1";}
})();


// ---------- Design 3, Step Wizard ----------
(function(){
  const UR=document.documentElement.lang==="ur";
  const L=(en,ur)=>UR?ur:en;
  const main=document.querySelector("main");
  if(!main)return;
  const portal=document.getElementById("portalNav");
  if(portal)portal.remove();
  const cardOf=id=>{const el=document.getElementById(id);return el?el.closest(".card"):null;};
  const byHeading=re=>[...main.querySelectorAll(".card")].find(c=>{
    const h=c.querySelector("h2");return h&&re.test(h.textContent);});
  const family=cardOf("hFamily")||cardOf("family");
  const estate=cardOf("estate");
  const words=cardOf("nl");
  const tree=cardOf("tree");
  const distribution=cardOf("result");
  const evidence=byHeading(/Qur'an & Hadith evidence|قرآن و حدیث/);
  const munasakhat=cardOf("munHead");
  const saved=cardOf("saveCaseBtn");
  if(saved)saved.remove();
  const printBtn=document.getElementById("printBtn");
  if(printBtn){const p=printBtn.closest("p");if(p)p.remove();else printBtn.remove();}
  document.querySelectorAll("#pdfBtn").forEach(b=>b.remove());
  const hidden=["intelligence","graph","verifyInputs"].map(cardOf).filter(Boolean);
  hidden.forEach(c=>c.style.display="none");

  const hero=main.querySelector(".hero");
  const nav=document.createElement("div");
  nav.className="wizard-nav no-print";nav.id="wizardNav";
  nav.setAttribute("role","tablist");
  const labels=[[L("Family","خاندان")],[L("Estate","ترکہ")],[L("Result","نتیجہ")]];
  nav.innerHTML=labels.map((x,i)=>
    `<button type="button" class="wizard-pill" data-step="${i+1}" role="tab">
       <span class="pill-num">${i+1}</span><span>${x[0]}</span></button>`).join("");
  const progress=document.createElement("div");
  progress.className="wizard-progress no-print";
  progress.innerHTML="<i></i>";
  const steps=[1,2,3].map(n=>{
    const d=document.createElement("div");
    d.className="wizard-step";d.dataset.step=n;d.id="wizardStep"+n;return d;
  });
  if(hero){hero.after(progress);hero.after(nav);}
  else{main.prepend(progress);main.prepend(nav);}
  let anchor=progress;
  steps.forEach(s=>{anchor.after(s);anchor=s;});

  const move=(card,step)=>{if(card)steps[step-1].appendChild(card);};
  move(family,1);move(words,1);
  move(estate,2);
  move(distribution,3);move(tree,3);move(evidence,3);move(munasakhat,3);
  hidden.forEach(c=>steps[2].appendChild(c));

  const actions=(step,cls="")=>{
    const d=document.createElement("div");
    d.className="wizard-actions no-print "+cls;steps[step-1].appendChild(d);return d;
  };
  const mkBtn=(text,cls)=>{
    const b=document.createElement("button");
    b.type="button";b.className=cls;b.textContent=text;return b;
  };
  const a1=actions(1,"center");
  const next=mkBtn(L("Next: Estate →","اگلا: ترکہ ←"),"wizard-next");
  next.id="wizardNext";a1.appendChild(next);

  const a2=actions(2);
  const back2=mkBtn(L("← Back","واپس →"),"wizard-back");back2.id="wizardBack2";
  a2.appendChild(back2);
  const calcBar=document.querySelector(".calc-bar");
  if(calcBar)a2.appendChild(calcBar);

  const a3=actions(3);
  const edit=mkBtn(L("Edit family","خاندان درست کریں"),"wizard-back");edit.id="wizardEdit";
  const back3=mkBtn(L("Back to Estate","ترکے پر واپس"),"wizard-back");back3.id="wizardBack3";
  a3.append(edit,back3);

  const footer=main.querySelector("footer");
  if(footer)steps[2].appendChild(footer);
  const download=mkBtn(L("⬇ Download PDF report","⬇ PDF رپورٹ ڈاؤن لوڈ کریں"),"wizard-download no-print");
  download.id="pdfBtn";
  download.onclick=()=>{
    if(typeof window.downloadMiraasReport==="function")window.downloadMiraasReport();
  };
  steps[2].appendChild(download);

  let current=1;
  function go(n,scroll=true){
    current=Math.min(3,Math.max(1,n));
    if(current===3&&typeof run==="function")run(false);
    steps.forEach((s,i)=>s.classList.toggle("active",i===current-1));
    nav.querySelectorAll(".wizard-pill").forEach((p,i)=>{
      p.classList.toggle("active",i===current-1);
      p.classList.toggle("done",i<current-1);
      p.setAttribute("aria-selected",i===current-1?"true":"false");
      p.querySelector(".pill-num").textContent=i<current-1?"✓":String(i+1);
    });
    progress.querySelector("i").style.width=(current/3*100)+"%";
    if(scroll)window.scrollTo({top:Math.max(0,nav.offsetTop-84),behavior:"smooth"});
  }
  nav.querySelectorAll(".wizard-pill").forEach(p=>
    p.onclick=()=>go(Number(p.dataset.step)));
  next.onclick=()=>go(2);
  back2.onclick=()=>go(1);
  edit.onclick=()=>go(1);
  back3.onclick=()=>go(2);
  const calcBtn=document.getElementById("calcBtn");
  if(calcBtn)calcBtn.addEventListener("click",()=>go(3));
  window.goWizardStep=go;
  go(1,false);
})();

// ---------- Dark option removed ----------
(function(){
  document.querySelectorAll("button,a").forEach(el=>{
    if(/^(☀|🌙)?\s*(Dark|Light|ڈارک|لائٹ)$/.test(el.textContent.trim()))el.style.display="none";
  });
  const t=document.getElementById("themeBtn");if(t)t.style.display="none";
})();

