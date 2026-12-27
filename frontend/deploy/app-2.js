// ---------- UI ----------
const FIELDS=[
 ["husband","Husband",0,1],["wives","Wives",0,4],["father","Father",0,1],["mother","Mother",0,1],
 ["paternalGrandfather","Paternal grandfather",0,1],
 ["paternalGrandmother","Paternal grandmother",0,1],
 ["maternalGrandmother","Maternal grandmother",0,1],
 ["sons","Sons",0,20],["daughters","Daughters",0,20],
 ["sonsSons","Son's sons",0,20],["sonsDaughters","Son's daughters",0,20],
 ["fullBrothers","Full brothers",0,20],["fullSisters","Full sisters",0,20],
 ["paternalBrothers","Paternal half-brothers",0,20],["paternalSisters","Paternal half-sisters",0,20],
 ["maternalBrothers","Maternal half-brothers",0,20],["maternalSisters","Maternal half-sisters",0,20],
 ["daughtersSons","Daughter's sons (dhawu al-arham)",0,20],["daughtersDaughters","Daughter's daughters",0,20],
 ["maternalGrandfather","Maternal grandfather",0,1],
 ["sistersSons","Sister's sons",0,20],["sistersDaughters","Sister's daughters",0,20],
 ["paternalAunts","Paternal aunts",0,20],["maternalUncles","Maternal uncles",0,20],
 ["maternalAunts","Maternal aunts",0,20]];
const ESTATE=[["cash","Cash"],["bank","Bank balances"],["land","Agricultural land"],
 ["residential","Residential property"],["commercial","Commercial property"],["gold","Gold"],
 ["other","Other assets"],["funeral","Funeral expenses"],["debts","Debts"],
 ["mahr","Unpaid mahr (debt)"],["bequest","Bequest (non-heir)"]];
const state={husband:0,wives:1,father:0,mother:1,paternalGrandfather:0,paternalGrandmother:0,maternalGrandmother:0,sons:2,daughters:1,sonsSons:0,sonsDaughters:0,fullBrothers:0,fullSisters:0,paternalBrothers:0,paternalSisters:0,maternalBrothers:0,maternalSisters:0,daughtersSons:0,daughtersDaughters:0,maternalGrandfather:0,sistersSons:0,sistersDaughters:0,paternalAunts:0,maternalUncles:0,maternalAunts:0};
const estateState={cash:1000000,bank:500000,land:0,residential:0,commercial:0,gold:0,other:0,funeral:50000,debts:0,mahr:0,bequest:0};
let lastResult=null, urdu=false;
const $=id=>document.getElementById(id);
const fmt=n=>Math.round(n).toLocaleString("en-PK");

function renderInputs(){
  $("family").innerHTML=FIELDS.map(([k,label])=>
   `<div class="row"><span>${label}</span><span class="stepper">
    <button type="button" data-dec="${k}">−</button><b id="v-${k}">${state[k]}</b>
    <button type="button" data-inc="${k}">+</button></span></div>`).join("");
  $("estate").innerHTML=ESTATE.map(([k,label])=>
   `<label>${label}<input type="number" min="0" id="e-${k}" value="${estateState[k]}"></label>`).join("");
  document.querySelectorAll("[data-inc],[data-dec]").forEach(b=>{
    const key=b.dataset.inc||b.dataset.dec, delta=b.dataset.inc?1:-1;
    let timer=null,held=false;
    b.onclick=()=>{if(!held)change(key,delta);};
    b.onpointerdown=()=>{held=false;timer=setTimeout(()=>{held=true;change(key,delta);
      timer=setInterval(()=>change(key,delta),140);},420);};
    const stop=()=>{clearTimeout(timer);clearInterval(timer);setTimeout(()=>held=false,50);};
    b.onpointerup=stop;b.onpointerleave=stop;b.onpointercancel=stop;
  });
  ESTATE.forEach(([k])=>$("e-"+k).oninput=e=>{estateState[k]=Math.max(0,Number(e.target.value)||0);whatIf();});
  $("otherRel").onchange=whatIf;
  ["impKilled","impReligion","impAdopted","impUnborn"].forEach(id=>{const el=$(id);if(el)el.onchange=()=>run(false);});
}
function change(k,d){
  const f=FIELDS.find(x=>x[0]===k);
  state[k]=Math.min(f[3],Math.max(f[2],state[k]+d));
  if(k==="husband"&&state.husband)state.wives=0;
  if(k==="wives"&&state.wives)state.husband=0;
  FIELDS.forEach(([key])=>{const el=$("v-"+key);if(el.textContent!=state[key]){el.textContent=state[key];el.classList.remove("pop");void el.offsetWidth;el.classList.add("pop");}});
  whatIf();
}
function currentHeirs(){return {...state,husband:!!state.husband,father:!!state.father,mother:!!state.mother,
  paternalGrandfather:!!state.paternalGrandfather,
  paternalGrandmother:!!state.paternalGrandmother,
  maternalGrandmother:!!state.maternalGrandmother,
  maternalGrandfather:!!state.maternalGrandfather,
  heirKilledDeceased:$("impKilled")?.checked||false,
  heirReligionDiffers:$("impReligion")?.checked||false,
  adoptedStepChildCounted:$("impAdopted")?.checked||false,
  unbornOrMissingHeir:$("impUnborn")?.checked||false,
  otherRelatives:$("otherRel").checked};}
function whatIf(){ if(lastResult) run(true); }
function run(isWhatIf){
  let r;
  try{ r=calculateMiraas(currentHeirs(),estateState); }
  catch(e){ $("result").innerHTML=`<div class="warn"><b>Calculation refused.</b> ${e.message}</div>`;
    $("trace").innerHTML="";$("graph").innerHTML="";return; }
  const prev=lastResult; lastResult=r;
  renderTree(r); renderResult(r); renderIntelligence(r); renderTrace(r); renderVerify(r);
  if(isWhatIf&&prev) renderDiff(prev,r); else $("diff").innerHTML="";
}
function renderTree(r){
  const UR=document.documentElement.lang==="ur";
  const L=(en,ur)=>UR?ur:en;
  const by={}; r.shares.forEach(s=>by[s.key]=s);
  const esc=t=>String(t||"").replace(/"/g,"&quot;");
  let nd=0;
  const node=(key,label,count)=>{
    if(!count)return "";
    const s=by[key], i=nd++;
    const excluded=s&&s.status==="excluded";
    const pct=s&&s.status==="eligible"?`<span class="pct">${(s.each.toNumber()*100).toFixed(1)}%</span>`:"";
    const cnt=count>1?`<span class="cnt">× ${count}</span>`:"";
    const title=excluded?` title="${esc(s.reason||s.basis)}"`:(s?` title="${esc(s.basis)}"`:"");
    return `<span class="node${excluded?" excluded":""}" style="--nd:${i}"${title}>${label}${cnt}${pct}${excluded?'<span class="x">✕</span>':""}</span>`;
  };
  const levels=[];
  const add=(title,items)=>{const h=items.join("");if(h)levels.push({title,html:h});};
  add(L("Grandparents","دادا دادی / نانی"),
    [node("paternalGrandfather",L("Grandfather","دادا"),state.paternalGrandfather),
     node("paternalGrandmother",L("Paternal grandmother","دادی"),state.paternalGrandmother),
     node("maternalGrandmother",L("Maternal grandmother","نانی"),state.maternalGrandmother)]);
  add(L("Parents","والدین"),
    [node("father",L("Father","والد"),state.father),node("mother",L("Mother","والدہ"),state.mother)]);
  levels.push({title:L("Deceased & spouse","مرحوم اور شریکِ حیات"),dead:true,html:
    node("husband",L("Husband","شوہر"),state.husband)+
    `<span class="node dead">✦ ${L("Deceased","مرحوم")}</span>`+
    node("wives",L("Wife","بیوی"),state.wives)});
  add(L("Siblings","بہن بھائی"),
    [node("fullBrothers",L("Full brother","حقیقی بھائی"),state.fullBrothers),
     node("fullSisters",L("Full sister","حقیقی بہن"),state.fullSisters),
     node("paternalBrothers",L("Paternal half-brother","باپ شریک بھائی"),state.paternalBrothers),
     node("paternalSisters",L("Paternal half-sister","باپ شریک بہن"),state.paternalSisters),
     node("maternalBrothers",L("Maternal half-brother","ماں شریک بھائی"),state.maternalBrothers),
     node("maternalSisters",L("Maternal half-sister","ماں شریک بہن"),state.maternalSisters)]);
  add(L("Children & son's children","اولاد اور پوتے پوتیاں"),
    [node("sons",L("Son","بیٹا"),state.sons),node("daughters",L("Daughter","بیٹی"),state.daughters),
     node("sonsSons",L("Son's son","پوتا"),state.sonsSons),
     node("sonsDaughters",L("Son's daughter","پوتی"),state.sonsDaughters)]);
  add(L("Dhawu al-arham","ذوو الارحام"),
    [node("daughtersSons",L("Daughter's son","نواسا"),state.daughtersSons),
     node("daughtersDaughters",L("Daughter's daughter","نواسی"),state.daughtersDaughters),
     node("maternalGrandfather",L("Maternal grandfather","نانا"),state.maternalGrandfather),
     node("sistersSons",L("Sister's son","بھانجا"),state.sistersSons),
     node("sistersDaughters",L("Sister's daughter","بھانجی"),state.sistersDaughters),
     node("paternalAunts",L("Paternal aunt","پھوپھی"),state.paternalAunts),
     node("maternalUncles",L("Maternal uncle","ماموں"),state.maternalUncles),
     node("maternalAunts",L("Maternal aunt","خالہ"),state.maternalAunts)]);
  const branch=d=>`<svg class="tree-branch" style="--d:${d}" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true">`+
    `<defs><linearGradient id="treeGrad" x1="0" y1="0" x2="0" y2="1">`+
    `<stop offset="0" stop-color="#f59e0b"/><stop offset="1" stop-color="#10b981"/></linearGradient></defs>`+
    `<path d="M100 0 V14 M100 14 C100 27 32 23 25 38 M100 14 V38 M100 14 C100 27 168 23 175 38"/>`+
    `<circle cx="25" cy="38" r="2.4"/><circle cx="100" cy="38" r="2.4"/><circle cx="175" cy="38" r="2.4"/></svg>`;
  $("tree").innerHTML=levels.map((lv,i)=>
    (i?branch(i-1):"")+
    `<div class="tree-level" style="--d:${i}"><div class="tree-title">${lv.title}</div>`+
    `<div class="tree-nodes">${lv.html}</div></div>`).join("");
}

function donutChart(r){
  const colors=["#f59e0b","#10b981","#f97316","#38bdf8","#a78bfa","#f472b6",
                "#facc15","#34d399","#fb7185","#60a5fa","#e879f9","#94a3b8"];
  const eligible=r.shares.filter(s=>s.status==="eligible"&&s.group.cmp(F(0))>0);
  if(!eligible.length)return "";
  const R=70,C=2*Math.PI*R;let offset=0;
  const segs=eligible.map((s,i)=>{
    const frac=s.group.toNumber(),len=frac*C;
    const seg=`<circle cx="90" cy="90" r="${R}" fill="none" stroke="${colors[i%colors.length]}"
      stroke-width="26" stroke-dasharray="${len} ${C-len}" stroke-dashoffset="${-offset}"
      transform="rotate(-90 90 90)"><title>${s.label}: ${s.group}</title></circle>`;
    offset+=len;return seg;}).join("");
  const legend=eligible.map((s,i)=>
    `<div class="legend"><i style="background:${colors[i%colors.length]}"></i>${s.label} · ${s.group} (${(s.group.toNumber()*100).toFixed(1)}%)</div>`).join("");
  const UR=document.documentElement.lang==="ur";
  return `<div class="donut-wrap"><svg class="donut" viewBox="0 0 180 180">${segs}
    <text x="90" y="88" text-anchor="middle" class="donut-num">${eligible.length}</text>
    <text x="90" y="108" text-anchor="middle" class="donut-cap">${UR?"حصوں کے گروہ":"share groups"}</text></svg>
    <div class="legend-box">${legend}</div></div>`;
}

function renderResult(r){
  const b=r.breakdown;
  let html=b?`<p class="small">Gross PKR ${fmt(b.gross)} − funeral ${fmt(b.funeral)} − debts ${fmt(b.debts)}
    − bequest ${fmt(b.bequestApplied)} = <b>distributable PKR ${fmt(b.distributable)}</b>
    ${r.adjustments.length?"· Adjustment: <b>"+r.adjustments.join(", ")+"</b>":""}</p>`:"";
  html+=donutChart(r);
  html+=r.warnings.map(w=>`<div class="warn">${w}</div>`).join("");
  html+=`<table><tr><th>Heir</th><th>Each share</th><th>%</th><th>Amount (PKR)</th><th></th><th>Basis · Reference</th></tr>`;
  for(const s of r.shares){
    const pct=s.each.toNumber()*100;
    html+=`<tr><td><b>${s.label}</b>${s.count>1?` × ${s.count}`:""}${s.status==="excluded"?" (excluded)":""}</td>
      <td>${s.each}</td><td>${pct.toFixed(2)}%</td><td>${fmt(s.each.toNumber()*r.distributable)}</td>
      <td><div class="bar"><i style="width:${Math.min(100,pct)}%"></i></div></td>
      <td class="small">${s.status==="excluded"||s.each.toNumber()===0?("<b>"+(document.documentElement.lang==="ur"?"وجہ: ":"Reason: ")+"</b>"+(s.reason||s.basis)):s.basis}<br><span class="ref">${s.reference}</span></td></tr>`;
  }
  if(r.unallocated.cmp(F(0))>0) html+=`<tr><td><b>Unallocated surplus</b></td><td>${r.unallocated}</td>
    <td>${(r.unallocated.toNumber()*100).toFixed(2)}%</td><td>${fmt(r.unallocated.toNumber()*r.distributable)}</td>
    <td></td><td class="small">Scholarly review required</td></tr>`;
  html+="</table><p class='small'>Preliminary educational guidance only. Please verify with a qualified scholar and legal adviser before distributing property.</p>";
  $("result").innerHTML=html;
}

function renderIntelligence(r){
  const a=analyzeIntelligence(currentHeirs(),estateState,r);
  let html="";
  if(a.namedCases.length)html+=a.namedCases.map(c=>
    `<div class="ok"><b>${c.name}</b>, ${c.detail}</div>`).join("");
  html+=a.alerts.map(x=>`<div class="warn"><b>Risk alert:</b> ${x}</div>`).join("");
  html+=`<p><b>Plain summary:</b> ${a.summary.romanUrdu}</p>`;
  html+=`<h3>Smart follow-up questions</h3>`+a.questions.map(q=>
    `<label class="row"><span>${q.severity==="high"?"<b>[High]</b> ":""}${q.question}
     <br><span class="small">${q.why}</span></span><input type="checkbox"></label>`).join("");
  if(a.sensitivity.length)html+=`<h3>Counterfactual sensitivity, one fact change, biggest impact first</h3>
    <table><tr><th>If this changed</th><th>Estate redistributed</th><th>Biggest mover</th></tr>`+
    a.sensitivity.map(x=>`<tr><td>${x.change}</td><td>${x.points}%</td>
      <td>${x.biggest}: ${x.from} → ${x.to}</td></tr>`).join("")+"</table>";
  $("intelligence").innerHTML=html;
}
function renderTrace(r){
  $("graph").innerHTML=r.trace.map(t=>`<span class="gchip">${t.rule}</span>`).join('<span class="arrow">→</span>');
  $("trace").innerHTML=r.trace.map(t=>`<li><b>${t.rule}</b>, ${t.derivation}<br><span class="ref">${t.reference}</span></li>`).join("");
}
function renderDiff(prev,r){
  const before={}; prev.shares.forEach(s=>before[s.key]=s.each.toString());
  const changes=r.shares.filter(s=>before[s.key]!==s.each.toString())
    .map(s=>`${s.label}: ${before[s.key]||", "} → ${s.each}`);
  prev.shares.filter(s=>!r.shares.find(x=>x.key===s.key))
    .forEach(s=>changes.push(`${s.label}: ${s.each} → removed`));
  $("diff").innerHTML=changes.length
    ?`<div class="ok"><b>What-if change:</b> ${changes.join("; ")}${r.adjustments.length?" · Adjustment now: "+r.adjustments.join(", "):""}</div>`
    :`<div class="ok"><b>What-if:</b> no share changed.</div>`;
}
function renderVerify(r){
  const saved={}; document.querySelectorAll("[id^=ver-]").forEach(i=>saved[i.id]=i.value);
  $("verifyInputs").innerHTML=r.shares.filter(s=>s.status==="eligible").map(s=>
   `<div class="row"><span>${s.label} (group %)</span>
    <input type="number" step="0.01" min="0" id="ver-${s.key}" style="width:130px" placeholder="${(s.group.toNumber()*100).toFixed(2)}"></div>`).join("");
  Object.entries(saved).forEach(([id,v])=>{const el=$(id); if(el)el.value=v;});
}
$("verifyBtn").onclick=()=>{
  if(!lastResult){$("verifyOut").innerHTML='<div class="warn">Calculate first.</div>';return;}
  const issues=[]; let enteredTotal=0;
  for(const s of lastResult.shares.filter(x=>x.status==="eligible")){
    const v=Number($("ver-"+s.key).value); const expected=s.group.toNumber()*100;
    if(!$("ver-"+s.key).value){issues.push(`${s.label}: not entered, possible omitted heir (expected ${expected.toFixed(2)}%).`);continue;}
    enteredTotal+=v;
    if(Math.abs(v-expected)>0.1)issues.push(`${s.label}: entered ${v}% but calculated ${expected.toFixed(2)}% (${s.group}).`);
  }
  if(enteredTotal>100.1)issues.push(`Entered total ${enteredTotal.toFixed(2)}% exceeds 100%.`);
  $("verifyOut").innerHTML=issues.length?`<div class="warn">${issues.join("<br>")}</div>`
    :'<div class="ok">Distribution matches the calculated shares.</div>';
};
// Natural-language extraction (rule-based; user must confirm before applying)
// Token-aware count assignment: handles "2 sons 1 daughter", "wife 1 son 2
// daughter 1", "wife, 2 sons" etc. A number between two heirs belongs to the
// trailing count of the first heir unless punctuation / plural form / an
// already-assigned count shows it is the leading count of the next heir.
const NUM={ek:1,one:1,do:2,two:2,teen:3,three:3,char:4,four:4,panch:5,five:5,
 "ایک":1,"دو":2,"تین":3,"چار":4,"پانچ":5};
const WORDS=[
 ["daughtersSons",/\b(daughter'?s sons?|nawasa|nawasay|nawase)\b|نواسا|نواسے/g],
 ["daughtersDaughters",/\b(daughter'?s daughters?|nawasi|nawasiyan)\b|نواسی|نواسیاں/g],
 ["sonsSons",/\b(son'?s sons?|pota|potay|potey)\b|پوتا|پوتے/g],
 ["sonsDaughters",/\b(son'?s daughters?|poti|potiyan)\b|پوتی|پوتیاں/g],
 ["maternalGrandfather",/\b(maternal grandfather|nana)\b|نانا/g],
 ["paternalGrandfather",/\b(paternal grandfather|grandfather|dada)\b|دادا/g],
 ["paternalGrandmother",/\b(paternal grandmother|dadi)\b|دادی/g],
 ["maternalGrandmother",/\b(maternal grandmother|nani)\b|نانی/g],
 ["paternalBrothers",/\b(paternal half[- ]?brothers?|baap sharik bhai)\b|باپ شریک بھائی/g],
 ["paternalSisters",/\b(paternal half[- ]?sisters?|baap sharik behen|baap sharik behn)\b|باپ شریک بہن/g],
 ["sistersSons",/\b(sister'?s sons?|bhanja|bhanjay)\b|بھانجا|بھانجے/g],
 ["sistersDaughters",/\b(sister'?s daughters?|bhanji|bhanjiyan)\b|بھانجی|بھانجیاں/g],
 ["paternalAunts",/\b(paternal aunts?|phuphi|phupiyan)\b|پھوپھی|پھوپھیاں/g],
 ["maternalUncles",/\b(maternal uncles?|mamu|mamoon|mamuoon)\b|ماموں/g],
 ["maternalAunts",/\b(maternal aunts?|khala|khalayen|khalayein)\b|خالہ|خالائیں/g],
 ["wives",/\b(biwi|wife|wives|begum)\b|بیوی|بیوہ/g],["husband",/\b(shohar|husband)\b|شوہر/g],
 ["sons",/\b(beta|betay|betey|son|sons)\b|بیٹا|بیٹے/g],
 ["daughters",/\b(beti|betiyan|daughter|daughters)\b|بیٹی|بیٹیاں/g],
 ["mother",/\b(maa|walida|mother)\b|ماں|والدہ/g],
 ["father",/\b(baap|walid|father)\b|باپ|والد/g],
 ["fullBrothers",/\b(bhai|brother|brothers)\b|بھائی/g],
 ["fullSisters",/\b(behen|behn|sister|sisters)\b|بہن/g]];
const SINGLE_HEIRS=["husband","father","mother","paternalGrandfather",
 "paternalGrandmother","maternalGrandmother","maternalGrandfather"];
function extractFamilyFacts(textIn){
  let text=String(textIn).toLowerCase()
    .replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
  if(/\b(nahi|nahin|not|no|never)\b|نہیں/.test(text))return "negation";
  // collect heir matches in WORDS priority order, masking matched spans
  const heirs=[];let masked=text;
  for(const [key,re] of WORDS){let m;re.lastIndex=0;
    while((m=re.exec(masked))){
      heirs.push({key,start:m.index,end:m.index+m[0].length,word:m[0],
        plural:/s$/.test(m[0])||/(betay|betey|betiyan|nawase|nawasiyan|potay|potey|potiyan|bhanjay|bhanjiyan|phupiyan)$/.test(m[0])||/یں$|یاں$|ے$/.test(m[0]),count:null});
      masked=masked.slice(0,m.index)+" ".repeat(m[0].length)+masked.slice(m.index+m[0].length);
      re.lastIndex=m.index+m[0].length;
    }}
  if(!heirs.length)return null;
  heirs.sort((a,b)=>a.start-b.start);
  // collect number tokens from the masked text (heir words removed)
  const nums=[];const numRe=/\b(\d+|ek|one|do|two|teen|three|char|four|panch|five)\b|ایک|دو|تین|چار|پانچ/g;
  let nm;while((nm=numRe.exec(masked))){
    const tok=nm[1]||nm[0];
    nums.push({value:/^\d+$/.test(tok)?Number(tok):(NUM[tok]||1),
      start:nm.index,end:nm.index+nm[0].length});}
  const punctBetween=(a,b)=>/[,;،؛۔]/.test(text.slice(a,b));
  for(const num of nums){
    const before=[...heirs].reverse().find(h=>h.end<=num.start);
    const after=heirs.find(h=>h.start>=num.end);
    let target=null;
    if(before&&after){
      const gap=text.slice(before.end,num.start);
      if(punctBetween(before.end,num.start)||/[a-z\u0600-\u06FF]/.test(gap))target=after;
      else if(punctBetween(num.end,after.start))target=before;
      else if(before.count!==null)target=after;
      else if(SINGLE_HEIRS.includes(before.key)&&num.value>1)target=after;
      else target=before;
    }else target=before||after;
    if(target&&target.count===null)target.count=num.value;
  }
  const found={};
  for(const h of heirs){
    const n=SINGLE_HEIRS.includes(h.key)?1:(h.count===null?1:h.count);
    found[h.key]=SINGLE_HEIRS.includes(h.key)?1:Math.max(found[h.key]||0,n);
  }
  return found;
}
let extracted=null;
$("parseBtn").onclick=()=>{
  const fam=extractFamilyFacts($("nl").value);
  if(fam==="negation"){
    $("nlOut").innerHTML='<div class="warn">Negation (nahi/not) detected. The extractor cannot tell who is absent, so it refuses rather than guessing. Remove the negation and mention only surviving heirs, or use the steppers above.</div>';return;}
  if(!fam){$("nlOut").innerHTML='<div class="warn">No family facts recognised. Please describe spouse, parents, sons, daughters, brothers or sisters.</div>';return;}
  extracted={...state};
  FIELDS.forEach(([k])=>extracted[k]=0);
  Object.assign(extracted,fam);
  const found=Object.entries(fam).map(([k,v])=>`${k}: ${v}`);
  const ambiguous=(extracted.fullBrothers||extracted.fullSisters)
    ?'<br><b>Follow-up:</b> brother/sister assumed <i>full</i> siblings. If they are maternal half-siblings, correct the counts after applying.':"";
  $("nlOut").innerHTML=`<div class="ok"><b>Extracted facts, confirm before calculating:</b><br>${found.join(", ")}<br><b>Note:</b> heirs not mentioned will be set to 0, confirm that is correct.${ambiguous}<br>
    <button class="ghost" id="applyNl" type="button">Confirm &amp; apply these facts</button></div>`;
  $("applyNl").onclick=()=>{Object.assign(state,extracted);
    FIELDS.forEach(([k])=>$("v-"+k).textContent=state[k]); run(false);};
};
document.querySelectorAll("[data-preset]").forEach(b=>b.onclick=()=>{
  const presets={umari:{husband:1,wives:0,father:1,mother:1,sons:0,daughters:0},
    awl:{husband:1,wives:0,father:0,mother:0,sons:0,daughters:0,fullSisters:2},
    radd:{husband:0,wives:0,father:0,mother:1,sons:0,daughters:1},
    family:{husband:0,wives:1,father:0,mother:1,sons:2,daughters:1}};
  FIELDS.forEach(([k])=>state[k]=0); Object.assign(state,presets[b.dataset.preset]);
  FIELDS.forEach(([k])=>$("v-"+k).textContent=state[k]); run(false);
});
$("calcBtn").onclick=()=>run(false);
$("printBtn").onclick=()=>window.print();
$("darkBtn").onclick=()=>document.body.classList.toggle("light");
renderInputs();


// ---------- Chatbot (LLM + tools + memory + voice; engine calculates) ----------
// The LLM only understands language and calls tools. All shares come from the
// symbolic engine via calculate_shares. API key + memory live only in
// sessionStorage (this browser tab session), never in code.
(function(){
  const isUr=()=>document.documentElement.lang==="ur";
  const L=(en,ur)=>isUr()?ur:en;
  const css=document.createElement("style");
  css.textContent=`
  #chatFab{position:fixed;bottom:22px;inset-inline-end:22px;z-index:60;width:60px;height:60px;border-radius:50%;border:none;background:var(--accent);color:#171717;font-size:26px;cursor:pointer;box-shadow:0 14px 34px rgba(245,158,11,.45);transition:transform .2s}
  #chatFab:hover{transform:scale(1.1) rotate(-6deg)}
  #chatPanel{position:fixed;bottom:94px;inset-inline-end:22px;z-index:60;width:min(390px,calc(100vw - 32px));height:min(600px,78vh);background:var(--card);border:1px solid var(--line);border-radius:22px;box-shadow:0 24px 60px rgba(0,0,0,.45);display:none;flex-direction:column;overflow:hidden}
  #chatPanel.open{display:flex;animation:fadeUp .35s ease both}
  #chatHead{padding:13px 16px;background:var(--chip);font-weight:800;display:flex;justify-content:space-between;align-items:center;gap:6px}
  #chatHead .headBtns{display:flex;gap:2px}
  #chatHead button{background:none;border:none;color:inherit;font-size:18px;cursor:pointer;padding:2px 6px;border-radius:8px}
  #chatHead button:hover{background:rgba(245,158,11,.18)}
  #chatSettings{padding:10px 14px;border-bottom:1px solid var(--line);display:none;flex-wrap:wrap;gap:7px;align-items:center;font-size:12.5px}
  #chatSettings.open{display:flex}
  #chatSettings select,#chatSettings input{padding:7px 9px;border:1px solid var(--line);border-radius:9px;background:var(--bg);color:var(--ink);font:inherit;font-size:12.5px}
  #chatSettings input{flex:1;min-width:110px}
  #chatSettings button{padding:7px 12px;border:1px solid var(--accent);background:none;color:var(--accent);border-radius:9px;cursor:pointer;font:inherit;font-size:12.5px;font-weight:700}
  #chatSettings button:hover{background:var(--accent);color:#171717}
  #chatSettings .note{flex-basis:100%;color:var(--muted);font-size:11.5px;line-height:1.45}
  #chatMsgs{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px}
  .msg{max-width:88%;padding:11px 14px;border-radius:16px;line-height:1.55;font-size:14px;animation:fadeUp .3s ease both;white-space:pre-line;word-break:break-word}
  .msg.bot{background:var(--chip);align-self:flex-start;border-end-start-radius:4px}
  .msg.me{background:var(--accent);color:#171717;align-self:flex-end;border-end-end-radius:4px;font-weight:600}
  .tool-line{align-self:flex-start;font-size:11.5px;color:var(--muted);border:1px dashed var(--line);border-radius:999px;padding:3px 10px}
  .typing span{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--muted);margin:0 2px;animation:blink 1s infinite}
  .typing span:nth-child(2){animation-delay:.2s}.typing span:nth-child(3){animation-delay:.4s}
  @keyframes blink{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-3px)}}
  #chatChips{display:flex;gap:7px;flex-wrap:wrap;padding:0 14px 10px}
  #chatChips button{background:none;border:1px solid var(--accent);color:var(--accent);border-radius:999px;padding:6px 12px;cursor:pointer;font:inherit;font-size:12.5px;transition:.2s}
  #chatChips button:hover{background:var(--accent);color:#171717}
  #chatForm{display:flex;gap:8px;padding:12px;border-top:1px solid var(--line);align-items:center}
  #chatInput{flex:1;padding:11px 14px;border:1px solid var(--line);border-radius:999px;background:var(--bg);color:var(--ink);font:inherit;min-width:0}
  #chatSend{background:var(--accent);border:none;border-radius:50%;width:44px;height:44px;font-size:18px;cursor:pointer;color:#171717;flex:none}
  #chatMic{background:none;border:1px solid var(--line);border-radius:50%;width:44px;height:44px;font-size:18px;cursor:pointer;flex:none}
  #chatMic.listening{border-color:#ef4444;animation:micPulse 1s ease-in-out infinite}
  @keyframes micPulse{0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,.55)}50%{box-shadow:0 0 0 9px rgba(239,68,68,0)}}`;
  document.head.appendChild(css);

  const fab=document.createElement("button");fab.id="chatFab";fab.type="button";fab.textContent="💬";
  fab.title=L("Miraas Assistant","میراث اسسٹنٹ");
  const panel=document.createElement("div");panel.id="chatPanel";
  panel.innerHTML=`<div id="chatHead"><span>💬 ${L("Miraas Assistant","میراث اسسٹنٹ")}</span>
      <span class="headBtns">
        <button id="chatSettingsBtn" type="button" aria-expanded="false" aria-controls="chatSettings" title="${L("Settings","ترتیبات")}">⚙</button>
        <button id="chatSpeaker" type="button" title="${L("Read replies aloud","جوابات آواز میں سنیں")}">🔇</button>
        <button id="chatClose" type="button">×</button>
      </span></div>
    <div id="chatSettings">
      <span>⚙ LLM</span>
      <select id="llmProvider" aria-label="LLM provider">
        <option value="gemini">Gemini</option><option value="groq">Groq</option><option value="openai">OpenAI</option>
      </select>
      <input id="llmKey" type="password" autocomplete="off" placeholder="${L("API key","API key")}">
      <button id="llmSave" type="button">${L("Save","محفوظ کریں")}</button>
      <button id="chatClearMemory" type="button">${L("Clear memory","یادداشت صاف کریں")}</button>
      <span class="note" id="llmNote">${L("Key + memory stay in your browser (session only), never sent anywhere except your chosen LLM provider. No key = symbolic assistant.",
        "Key اور یادداشت صرف آپ کے براؤزر میں رہتی ہے (session)، صرف منتخب LLM provider کو جاتی ہے۔ Key نہ ہو تو symbolic assistant چلے گا۔")}</span>
    </div>
    <div id="chatMsgs"></div><div id="chatChips"></div>
    <form id="chatForm">
      <button id="chatMic" type="button" title="${L("Speak","بولیں")}">🎤</button>
      <input id="chatInput" autocomplete="off" placeholder="${L("Ask or describe the family…","سوال پوچھیں یا خاندان بتائیں…")}">
      <button id="chatSend" type="submit">➤</button></form>`;
  document.body.append(fab,panel);
  const msgs=panel.querySelector("#chatMsgs"),input=panel.querySelector("#chatInput");

  // ---------- memory (browser session only) ----------
  const store={
    get(k,d){try{const v=sessionStorage.getItem(k);return v===null?d:JSON.parse(v);}catch(e){return d;}},
    set(k,v){try{sessionStorage.setItem(k,JSON.stringify(v));}catch(e){}},
    del(k){try{sessionStorage.removeItem(k);}catch(e){}}
  };
  let history=store.get("miraas_chat_history",[]);           // [{role,content}]
  let caseMemory=store.get("miraas_case_memory",null);       // {previous,current}
  let langPref=store.get("miraas_lang_pref",null);           // en | ur | roman
  let speakerOn=store.get("miraas_speaker",false);
  let provider=store.get("miraas_llm_provider","gemini");
  let apiKey=store.get("miraas_llm_key","");
  const providerSel=panel.querySelector("#llmProvider"),keyInput=panel.querySelector("#llmKey");
  providerSel.value=provider; if(apiKey)keyInput.value=apiKey;
  panel.querySelector("#llmSave").onclick=()=>{
    provider=providerSel.value;apiKey=keyInput.value.trim();
    store.set("miraas_llm_provider",provider);store.set("miraas_llm_key",apiKey);
    botReply(apiKey
      ?T(`LLM saved (${provider}). Key stays in your browser session only. Ask me anything, I will use tools and the engine for shares.`,
          `LLM محفوظ ہو گیا (${provider})۔ Key صرف آپ کے براؤزر session میں رہے گی۔ کچھ بھی پوچھیں، حصوں کے لیے tools اور engine استعمال ہوگا۔`,
          `LLM save ho gaya (${provider}). Key sirf aap ke browser session mein rahegi. Kuch bhi poochhen, shares ke liye tools aur engine use hoga.`)
      :T("Key cleared. Symbolic assistant is active.","Key صاف ہو گئی۔ Symbolic assistant فعال ہے۔","Key clear ho gayi. Symbolic assistant active hai."));
  };
  panel.querySelector("#chatClearMemory").onclick=()=>{
    history=[];caseMemory=null;langPref=null;speakerOn=false;updateSpeakerBtn();
    ["miraas_chat_history","miraas_case_memory","miraas_lang_pref","miraas_speaker"].forEach(k=>store.del(k));
    msgs.innerHTML="";
    botReply(T("Memory cleared, conversation, last case and language preference removed from this browser. (API key kept; clear it in ⚙ if you want.)",
      "یادداشت صاف ہو گئی، گفتگو، آخری کیس اور زبان کی ترجیح اس براؤزر سے ہٹا دی گئی۔ (API key برقرار ہے؛ چاہیں تو ⚙ سے صاف کریں۔)",
      "Memory clear ho gayi, conversation, last case aur language preference is browser se hata di. (API key reh gayi; chahen to ⚙ se clear karen.)"));
  };

  // ---------- language ----------
  function detectLang(text){
    if(/[\u0600-\u06FF]/.test(text))return "ur";
    if(/\b(hai|hain|kyun|kyon|agar|aur|beta|beti|biwi|shohar|maa|baap|bhai|behen|pehle|wala|wali|karo|karen|mujhe|mera|meri|kitna|kitne|hoga|hogi|chahiye|batao|samjhao|ek|do|teen)\b/i.test(text))return "roman";
    return "en";
  }
  function replyLang(){return isUr()?"ur":(langPref||"en");}
  function T(en,ur,roman){const l=replyLang();return l==="ur"?ur:(l==="roman"?(roman||en):en);}

  // ---------- chat UI ----------
  function add(text,who){const d=document.createElement("div");d.className="msg "+who;d.textContent=text;
    msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight;return d;}
  function toolLine(name){const d=document.createElement("div");d.className="tool-line";
    d.textContent="🔧 "+name;msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight;}
  function typing(){const t=add("","bot");t.classList.add("typing");
    t.innerHTML="<span></span><span></span><span></span>";return t;}
  function botReply(text){const t=typing();
    setTimeout(()=>{t.classList.remove("typing");t.textContent=text;
      msgs.scrollTop=msgs.scrollHeight;speak(text);},450);}
  function botNow(text){add(text,"bot");speak(text);}
  function saveHistory(userText,botText){
    history.push({role:"user",content:userText},{role:"assistant",content:botText});
    history=history.slice(-24); // last ~12 turns
    store.set("miraas_chat_history",history);
  }
  const chips=[L("Calculate","حساب کریں"),L("Why these shares?","یہ حصے کیوں؟"),"Awl",
    L("Example family","مثالی خاندان"),L("Help","مدد")];
  const chipBox=panel.querySelector("#chatChips");
  chips.forEach(c=>{const b=document.createElement("button");b.type="button";b.textContent=c;
    b.onclick=()=>handle(c);chipBox.appendChild(b);});
  let greeted=false;
  fab.onclick=()=>{panel.classList.toggle("open");if(panel.classList.contains("open"))closeSettings();
    if(panel.classList.contains("open")&&!greeted){greeted=true;
      if(history.length){history.forEach(m=>add(m.content,m.role==="user"?"me":"bot"));}
      else botReply(T("Assalamu alaikum. Describe the surviving family, e.g. “wife 1, son 2, daughter 1”, ask about Awl/Radd/Hajb, or add an LLM key in ⚙ for intelligent chat with tools, memory and voice.",
        "السلام علیکم۔ زندہ ورثا بتائیں، مثلاً ”بیوی 1، بیٹے 2، بیٹی 1“، عول/رد/حجب پوچھیں، یا ⚙ میں LLM key ڈال کر tools، memory اور voice کے ساتھ ذہین گفتگو کریں۔",
        "Assalamu alaikum. Zinda waris batayen, masalan “wife 1, son 2, daughter 1”, Awl/Radd/Hajb poochhen, ya ⚙ mein LLM key daal kar tools, memory aur voice ke saath intelligent chat karen."));}
    input.focus();};
  const settingsBox=panel.querySelector("#chatSettings"),settingsBtn=panel.querySelector("#chatSettingsBtn");
  const closeSettings=()=>{settingsBox.classList.remove("open");settingsBtn.setAttribute("aria-expanded","false");};
  settingsBtn.onclick=()=>{const open=settingsBox.classList.toggle("open");settingsBtn.setAttribute("aria-expanded",open?"true":"false");if(open)keyInput.focus();};
  panel.querySelector("#chatClose").onclick=()=>{closeSettings();panel.classList.remove("open");};
  panel.querySelector("#chatForm").onsubmit=e=>{e.preventDefault();
    const v=input.value.trim();if(!v)return;input.value="";handle(v);};

  // ---------- voice ----------
  const speakerBtn=panel.querySelector("#chatSpeaker");
  function updateSpeakerBtn(){speakerBtn.textContent=speakerOn?"🔊":"🔇";}
  updateSpeakerBtn();
  speakerBtn.onclick=()=>{speakerOn=!speakerOn;store.set("miraas_speaker",speakerOn);
    updateSpeakerBtn();if(!speakerOn&&window.speechSynthesis)speechSynthesis.cancel();};
  function speak(text){
    if(!speakerOn||!window.speechSynthesis)return;
    try{
      speechSynthesis.cancel();
      const clean=String(text).replace(/🔧[^\n]*/g,"").replace(/[*_#>`]/g,"").slice(0,900);
      const u=new SpeechSynthesisUtterance(clean);
      const wantUr=replyLang()!=="en";
      u.lang=wantUr?"ur-PK":"en-US";
      const voices=speechSynthesis.getVoices()||[];
      const v=voices.find(x=>x.lang&&x.lang.toLowerCase().startsWith(wantUr?"ur":"en"));
      if(v)u.voice=v;
      speechSynthesis.speak(u);
    }catch(e){}
  }
  const micBtn=panel.querySelector("#chatMic");
  micBtn.onclick=()=>{
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){botReply(T("Voice input is not supported in this browser. Please type instead (Chrome/Edge support the mic).",
      "اس براؤزر میں آواز سے لکھنا دستیاب نہیں۔ براہ کرم لکھیں (Chrome/Edge میں mic چلتا ہے)۔",
      "Is browser mein voice input support nahi. Type karen (Chrome/Edge mein mic chalta hai)."));return;}
    try{
      const rec=new SR();
      rec.lang=replyLang()==="en"?"en-US":"ur-PK";
      rec.interimResults=false;rec.maxAlternatives=1;
      micBtn.classList.add("listening");
      rec.onresult=e=>{const t=e.results[0][0].transcript.trim();
        micBtn.classList.remove("listening");
        if(t){input.value=t;input.value="";handle(t);}};
      rec.onerror=e=>{micBtn.classList.remove("listening");
        botReply(T("Mic error: "+e.error+". Please type instead.",
          "Mic خرابی: "+e.error+"۔ براہ کرم لکھیں۔","Mic error: "+e.error+". Type karen."));};
      rec.onend=()=>micBtn.classList.remove("listening");
      rec.start();
    }catch(e){micBtn.classList.remove("listening");
      botReply(T("Could not start the mic. Please type instead.",
        "Mic شروع نہیں ہو سکا۔ براہ کرم لکھیں۔","Mic start nahi ho saka. Type karen."));}
  };

  // ---------- engine helpers + tools ----------
  function shareLines(r){return r.shares.map(s=>s.status==="eligible"
    ?`${s.label}: ${s.each} (${(s.each.toNumber()*100).toFixed(1)}%)`
    :`${s.label}: 0, ${s.reason}`).join("\n");}
  function resultSummary(r){return r.shares.map(s=>({key:s.key,label:s.label,count:s.count,
    each:String(s.each),percent:+(s.each.toNumber()*100).toFixed(2),
    amount:Math.round(s.each.toNumber()*r.distributable),status:s.status,
    basis:s.basis,reference:s.reference,reason:s.reason||null}));}
  function rememberCase(r){
    const cur={heirs:{...state},estate:{...estateState},shares:resultSummary(r),
      distributable:r.distributable,at:new Date().toISOString()};
    const prev=caseMemory&&caseMemory.current;
    caseMemory={previous:(prev&&JSON.stringify(prev.heirs)!==JSON.stringify(cur.heirs))?prev:(caseMemory?caseMemory.previous:null),
      current:cur};
    store.set("miraas_case_memory",caseMemory);
  }
  function sanitizeHeirs(heirs){
    const out={};FIELDS.forEach(([k,,min,max])=>{
      const v=heirs&&heirs[k]!==undefined?Math.round(Number(heirs[k])||0):0;
      out[k]=Math.min(max,Math.max(min,v));});
    if(out.husband&&out.wives)out.wives=0;
    return out;
  }
  function sanitizeEstate(estate){
    const out={...estateState};
    if(estate)ESTATE.forEach(([k])=>{if(estate[k]!==undefined)
      out[k]=Math.max(0,Number(estate[k])||0);});
    return out;
  }
  function applyFamily(heirs,estate){
    Object.assign(state,sanitizeHeirs(heirs));
    if(estate)Object.assign(estateState,sanitizeEstate(estate));
    renderInputs();
  }
  const EVIDENCE={
    children:"Qur'an 4:11, children: a son receives the share of two daughters; one daughter 1/2, two or more daughters 2/3 together. Parents with a child: each 1/6.",
    spouse:"Qur'an 4:12, husband 1/2, or 1/4 with a descendant; wives together 1/4, or 1/8 with a descendant.",
    siblings:"Qur'an 4:176, kalala: one full/paternal sister 1/2, two or more 2/3, brothers and sisters share 2:1. Qur'an 4:12, maternal siblings 1/6, or 1/3 shared equally.",
    bequest:"Sahih al-Bukhari 2742; Sahih Muslim 1628, bequest (wasiyat) limited to one-third after funeral costs and debts; for an heir it needs the other heirs' consent.",
    residue:"Sahih al-Bukhari 6732; Sahih Muslim 1615, give fixed shares first, residue to the closest male relative (asabah). Sahih al-Bukhari 6736, sisters take residue alongside daughters.",
    awl:"Awl, classical Hanafi fara'id juristic principle (not a direct verse): when fixed shares exceed the estate, every fixed share is reduced in the same proportion.",
    radd:"Radd, classical Hanafi fara'id juristic principle (not a direct verse): surplus returns to fixed-share heirs except the spouse, in proportion to their shares.",
    hajb:"Hajb (exclusion), a nearer heir excludes a farther one, e.g. a son excludes siblings and son's children; the father excludes siblings and the grandfather. Basis: Qur'an 4:11, 4:176 and classical Hanafi fara'id.",
    mahr:"Unpaid mahr is a debt owed to the wife and is paid from the estate before shares, like other debts. Order: funeral → debts (incl. unpaid mahr) → bequest (max 1/3) → heirs.",
  };
  let pendingDownload=false;
  const TOOLS={
    calculate_shares(args){
      applyFamily(args.heirs||{},args.estate);
      lastResult=null;run(false);
      if(!lastResult)return {error:"Calculation refused by the engine, unsupported/impediment case. Ask the user to check the warning and seek scholarly review."};
      rememberCase(lastResult);
      if(window.goWizardStep)window.goWizardStep(3,false);
      const a=analyzeIntelligence(currentHeirs(),estateState,lastResult);
      return {shares:resultSummary(lastResult),distributable:lastResult.distributable,
        adjustments:lastResult.adjustments,warnings:lastResult.warnings,
        namedCases:a.namedCases,unallocated:String(lastResult.unallocated)};
    },
    set_family(args){
      applyFamily(args.heirs||{});
      if(window.goWizardStep)window.goWizardStep(1,false);
      return {ok:true,family:{...state},step:1};
    },
    explain_share(args){
      if(!lastResult)run(false);
      if(!lastResult)return {error:"No calculation yet. Ask for the family first."};
      const q=String(args.heir||"").toLowerCase();
      const s=lastResult.shares.find(x=>x.key.toLowerCase()===q)
        ||lastResult.shares.find(x=>x.label.toLowerCase().includes(q)||q.includes(x.key.toLowerCase()));
      if(!s)return {error:"Heir not in current result",available:lastResult.shares.map(x=>x.key)};
      return {key:s.key,label:s.label,count:s.count,each:String(s.each),
        percent:+(s.each.toNumber()*100).toFixed(2),status:s.status,
        basis:s.basis,reference:s.reference,reason:s.reason||null,
        trace:lastResult.trace.map(t=>`${t.rule}: ${t.derivation} (${t.reference})`)};
    },
    show_family_tree(){
      if(window.goWizardStep)window.goWizardStep(3,false);
      const tree=document.getElementById("tree");
      if(tree&&tree.scrollIntoView)setTimeout(()=>tree.scrollIntoView({behavior:"smooth",block:"center"}),150);
      return {ok:true,step:3};
    },
    download_pdf_report(args,ctx){
      if(!ctx||!ctx.explicitDownload){
        pendingDownload=true;
        return {needsConfirmation:true,message:"Ask the user to confirm the PDF download (reply yes/haan)."};
      }
      if(typeof window.downloadMiraasReport==="function"){window.downloadMiraasReport();
        return {ok:true,downloaded:("Miraas_AI_Report_"+new Date().toISOString().slice(0,10)+".pdf")};}
      return {error:"PDF download is not available on this page."};
    },
    go_to_step(args){
      const n=Math.min(3,Math.max(1,Math.round(Number(args.step)||1)));
      if(window.goWizardStep)window.goWizardStep(n,false);
      return {ok:true,step:n};
    },
    get_evidence(args){
      const topic=String(args.topic||"").toLowerCase();
      const key=Object.keys(EVIDENCE).find(k=>topic.includes(k))
        ||(/child|son|daughter|parent/.test(topic)?"children"
        :/wife|husband|spouse/.test(topic)?"spouse"
        :/brother|sister|kalala/.test(topic)?"siblings"
        :/wasiyat|bequest|will/.test(topic)?"bequest"
        :/asabah|residue/.test(topic)?"residue"
        :/exclud/.test(topic)?"hajb"
        :null);
      if(!key)return {error:"Unknown topic",topics:Object.keys(EVIDENCE)};
      return {topic:key,evidence:EVIDENCE[key]};
    }
  };
  function executeTool(name,args,ctx){
    toolLine(name);
    try{
      if(!TOOLS[name])return {error:"Unknown tool: "+name};
      return TOOLS[name](args||{},ctx||{});
    }catch(e){return {error:String(e&&e.message||e)};}
  }
  const heirProps={};FIELDS.forEach(([k,label,,max])=>heirProps[k]={type:"integer",minimum:0,maximum:max,description:label});
  const estateProps={};ESTATE.forEach(([k,label])=>estateProps[k]={type:"number",minimum:0,description:label+" (PKR)"});
  const TOOL_DEFS=[
    {name:"calculate_shares",description:"Calculate Hanafi inheritance shares with the symbolic engine. Use whenever the user describes a family or asks shares. Updates the UI steppers and result. Never calculate shares yourself.",
     parameters:{type:"object",properties:{heirs:{type:"object",properties:heirProps,description:"Counts of surviving heirs; unmentioned = 0"},estate:{type:"object",properties:estateProps,description:"Optional estate amounts in PKR"}},required:["heirs"]}},
    {name:"set_family",description:"Fill the family steppers without calculating and go to step 1.",
     parameters:{type:"object",properties:{heirs:{type:"object",properties:heirProps}},required:["heirs"]}},
    {name:"explain_share",description:"Explain why an heir gets their share or is excluded, from the engine trace with reference.",
     parameters:{type:"object",properties:{heir:{type:"string",description:"Heir key e.g. wives, sons, mother"}},required:["heir"]}},
    {name:"show_family_tree",description:"Navigate to step 3 and show the family tree.",parameters:{type:"object",properties:{}}},
    {name:"download_pdf_report",description:"Download the PDF report. Only when the user explicitly asks for download/PDF/report.",
     parameters:{type:"object",properties:{}}},
    {name:"go_to_step",description:"Wizard navigation: 1 Family, 2 Estate, 3 Result.",
     parameters:{type:"object",properties:{step:{type:"integer",minimum:1,maximum:3}},required:["step"]}},
    {name:"get_evidence",description:"Get Qur'an/Hadith evidence for a topic: children, spouse, siblings, bequest, residue, awl, radd, hajb, mahr.",
     parameters:{type:"object",properties:{topic:{type:"string"}},required:["topic"]}}
  ];

  // ---------- LLM ----------
  function systemPrompt(){
    const lang=replyLang()==="ur"?"Urdu (Urdu script)":replyLang()==="roman"?"Roman Urdu":"English";
    return `You are Miraas Assistant, an intelligent assistant for Miraas AI, a Hanafi Islamic inheritance (fara'id) app by Muhammad Adnan.
Reply in ${lang}, matching the user's language (English / Urdu script / Roman Urdu). Be concise, clear and helpful.
HARD RULES:
- NEVER calculate inheritance shares yourself and never state a share that did not come from the calculate_shares / explain_share tool result.
- When the user describes a family, changes a case ("one more son", "aur agar..."), or asks shares, CALL calculate_shares with the full family (use conversation history + remembered case for follow-ups).
- Never fabricate Qur'an/Hadith references. Only use these: Qur'an 4:11 (children/parents), 4:12 (spouses, maternal siblings), 4:176 (kalala siblings), Sahih al-Bukhari 6732 / Sahih Muslim 1615 (fixed shares then residue), Sahih al-Bukhari 6736 (sisters with daughters), Sahih al-Bukhari 2742 / Sahih Muslim 1628 (bequest max one-third). Awl and Radd are classical Hanafi fara'id juristic principles, not direct verses, label them so. Write naturally like a person. Do not use em dashes or dash separated phrases. Use simple sentences and commas.
- Use get_evidence for evidence questions, explain_share for "why", show_family_tree / go_to_step for navigation, download_pdf_report ONLY if the user explicitly asks to download.
- If a case is unsupported, ambiguous, disputed, or needs a fatwa, refuse to guess and advise a qualified scholar / legal adviser. Results are preliminary educational guidance, not a fatwa.
- After a tool result, explain it briefly in the user's language with basis + reference, and mention unmentioned heirs were set to 0 when relevant.
- If you cannot call tools natively, reply with ONLY one JSON object: {"tool":"calculate_shares","args":{"heirs":{...}}} and wait for the tool result.
Current UI family: ${JSON.stringify(state)}
Remembered case (browser memory): ${caseMemory?JSON.stringify(caseMemory.current):"none"}
Previous case: ${caseMemory&&caseMemory.previous?JSON.stringify(caseMemory.previous):"none"}`;
  }
  function geminiSchema(s){
    if(Array.isArray(s))return s.map(geminiSchema);
    if(s&&typeof s==="object"){const o={};for(const k in s)
      o[k]=k==="type"&&typeof s[k]==="string"?s[k].toUpperCase():geminiSchema(s[k]);return o;}
    return s;
  }
  function classifyError(status,msg){
    if(status===429)return "Quota/rate limit (429): "+msg;
    if([400,401,403].includes(status))return "Invalid key or request ("+status+"): "+msg;
    return "LLM error ("+status+"): "+msg;
  }
  async function callLLM(messages){
    let resp,data;
    try{
      if(provider==="gemini"){
        const contents=[];
        for(const m of messages){
          if(m.role==="system")continue;
          if(m.role==="assistant"&&m.toolCalls&&m.toolCalls.length)
            contents.push({role:"model",parts:m.toolCalls.map(c=>({functionCall:{name:c.name,args:c.args||{}}}))});
          else if(m.role==="tool")
            contents.push({role:"user",parts:[{functionResponse:{name:m.name,response:{result:m.content}}}]});
          else contents.push({role:m.role==="assistant"?"model":"user",parts:[{text:String(m.content||"")}]});
        }
        resp=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",{
          method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":apiKey},
          body:JSON.stringify({systemInstruction:{parts:[{text:systemPrompt()}]},contents,
            tools:[{functionDeclarations:TOOL_DEFS.map(t=>({name:t.name,description:t.description,parameters:geminiSchema(t.parameters)}))}]})});
        data=await resp.json().catch(()=>({}));
        if(!resp.ok)throw new Error(classifyError(resp.status,(data.error&&data.error.message)||resp.statusText));
        const parts=(((data.candidates||[])[0]||{}).content||{}).parts||[];
        const text=parts.map(p=>p.text||"").join("").trim();
        const toolCalls=parts.filter(p=>p.functionCall).map((p,i)=>({id:"gemini-"+i,name:p.functionCall.name,args:p.functionCall.args||{}}));
        return {text,toolCalls};
      }
      const url=provider==="groq"?"https://api.groq.com/openai/v1/chat/completions"
        :"https://api.openai.com/v1/chat/completions";
      const model=provider==="groq"?"llama-3.3-70b-versatile":"gpt-4o-mini";
      const msgs=messages.map(m=>{
        if(m.role==="tool")return {role:"tool",tool_call_id:m.toolCallId,name:m.name,content:JSON.stringify(m.content)};
        if(m.role==="assistant"&&m.toolCalls&&m.toolCalls.length)
          return {role:"assistant",content:m.content||null,tool_calls:m.toolCalls.map(c=>({id:c.id,type:"function",function:{name:c.name,arguments:JSON.stringify(c.args||{})}}))};
        return {role:m.role,content:String(m.content||"")};
      });
      resp=await fetch(url,{method:"POST",
        headers:{"Content-Type":"application/json","Authorization":"Bearer "+apiKey},
        body:JSON.stringify({model,messages:msgs,
          tools:TOOL_DEFS.map(t=>({type:"function",function:t})),tool_choice:"auto"})});
      data=await resp.json().catch(()=>({}));
      if(!resp.ok)throw new Error(classifyError(resp.status,(data.error&&data.error.message)||resp.statusText));
      const msg=((data.choices||[])[0]||{}).message||{};
      const toolCalls=(msg.tool_calls||[]).map(c=>{
        let args={};try{args=JSON.parse(c.function.arguments||"{}");}catch(e){}
        return {id:c.id,name:c.function.name,args};});
      return {text:(msg.content||"").trim(),toolCalls};
    }catch(e){
      if(e instanceof TypeError)throw new Error("Network error: could not reach the LLM provider. Check internet connection.");
      throw e;
    }
  }
  function parseJsonTool(text){
    const m=String(text).match(/\{[\s\S]*\}/);if(!m)return null;
    try{const o=JSON.parse(m[0]);
      if(o&&o.tool&&TOOLS[o.tool])return {name:o.tool,args:o.args||{}};
      if(o&&o.heirs)return {name:"calculate_shares",args:{heirs:o.heirs,estate:o.estate}};
    }catch(e){}
    return null;
  }
  async function handleLLM(raw){
    const t=typing();
    const explicitDownload=/download|pdf|report|ڈاؤن|رپورٹ/i.test(raw);
    const messages=[{role:"system",content:systemPrompt()},
      ...history.slice(-24),{role:"user",content:raw}];
    try{
      let finalText="";
      for(let round=0;round<5;round++){
        const resp=await callLLM(messages);
        let calls=resp.toolCalls;
        if(!calls.length&&resp.text){
          const jt=parseJsonTool(resp.text);
          if(jt)calls=[{id:"json-"+round,name:jt.name,args:jt.args}];
        }
        if(!calls.length){finalText=resp.text;break;}
        messages.push({role:"assistant",content:resp.text||"",toolCalls:calls});
        let needsConfirm=false;
        for(const c of calls){
          const result=executeTool(c.name,c.args,{explicitDownload});
          if(result&&result.needsConfirmation)needsConfirm=true;
          messages.push({role:"tool",toolCallId:c.id,name:c.name,content:result});
        }
        if(needsConfirm){finalText=T("Download the PDF report? Reply yes to confirm.",
          "PDF رپورٹ ڈاؤن لوڈ کریں؟ تصدیق کے لیے ”ہاں“ لکھیں۔",
          "PDF report download karun? Confirm karne ke liye “haan” likhen.");break;}
        if(round===4)finalText=T("Done, see the result on the page.","ہو گیا، نتیجہ صفحے پر دیکھیں۔","Ho gaya, result page par dekhen.");
      }
      t.remove();
      const out=finalText||T("Done.","ہو گیا۔","Ho gaya.");
      botNow(out);saveHistory(raw,out);
    }catch(e){
      t.remove();
      const err=T("LLM unavailable, ","LLM دستیاب نہیں، ","LLM available nahi, ")+e.message
        +T("\nSymbolic assistant answer:","\nSymbolic assistant کا جواب:","\nSymbolic assistant ka jawab:");
      botNow(err);
      const out=symbolic(raw);
      if(out){botNow(out);saveHistory(raw,err+"\n"+out);}
    }
  }

  // ---------- symbolic fallback (no key / LLM error) ----------
  function recallText(){
    if(!caseMemory||!caseMemory.current)
      return T("No remembered case yet. Describe a family first, I will remember it in this browser session.",
        "ابھی کوئی یاد شدہ کیس نہیں۔ پہلے خاندان بتائیں، میں اسے اس براؤزر session میں یاد رکھوں گا۔",
        "Abhi koi remembered case nahi. Pehle family batayen, main isay is browser session mein yaad rakhunga.");
    const c=caseMemory.current;
    const fam=Object.entries(c.heirs).filter(([,v])=>v>0).map(([k,v])=>k+" "+v).join(", ");
    let out=T("Remembered case: ","یاد شدہ کیس: ","Remembered case: ")+fam+"\n"
      +c.shares.map(s=>`${s.label}: ${s.each} (${s.percent}%)`).join("\n");
    if(caseMemory.previous){
      const p=caseMemory.previous;
      out+="\n\n"+T("Previous case: ","پچھلا کیس: ","Previous case: ")
        +Object.entries(p.heirs).filter(([,v])=>v>0).map(([k,v])=>k+" "+v).join(", ")+"\n"
        +p.shares.map(s=>`${s.label}: ${s.each} (${s.percent}%)`).join("\n");
    }
    return out;
  }
  function calculateAndReply(heirs,estate,note){
    applyFamily(heirs,estate);
    lastResult=null;run(false);
    if(!lastResult)return T("Calculation refused, check the warning on the page.",
      "حساب روک دیا گیا، صفحے پر تنبیہ دیکھیں۔","Calculation refused, page par warning dekhen.");
    rememberCase(lastResult);
    const a=analyzeIntelligence(currentHeirs(),estateState,lastResult);
    return shareLines(lastResult)
      +(a.namedCases.length?`\n\n${a.namedCases[0].name}: ${a.namedCases[0].detail}`:"")
      +(note?"\n\n"+note:"");
  }
  function symbolic(raw){
    const text=raw.toLowerCase();
    if(pendingDownload){
      pendingDownload=false;
      if(/\b(yes|haan|han|ok|ji)\b|ہاں|جی/.test(text)){
        const r=executeTool("download_pdf_report",{},{explicitDownload:true});
        return r.ok?T("PDF report downloaded.","PDF رپورٹ ڈاؤن لوڈ ہو گئی۔","PDF report download ho gayi.")
          :T("PDF download failed: ","PDF ڈاؤن لوڈ ناکام: ","PDF download fail: ")+(r.error||"");
      }
      return T("Download cancelled.","ڈاؤن لوڈ منسوخ۔","Download cancel.");
    }
    if(/download|pdf.*report|report.*pdf|ڈاؤن لوڈ/.test(text)){
      const r=executeTool("download_pdf_report",{},{explicitDownload:true});
      return r.ok?T("PDF report downloaded.","PDF رپورٹ ڈاؤن لوڈ ہو گئی۔","PDF report download ho gayi.")
        :T("PDF download failed: ","PDF ڈاؤن لوڈ ناکام: ","PDF download fail: ")+(r.error||"");
    }
    if(/pehle wala|previous case|last case|remember|yaad|پہلے والا|پچھلا کیس|یاد/.test(text))
      return recallText();
    // what-if follow-up from remembered/current case
    const whatIf=/agar|if\b|aur ho|one more|add|barha|zyada|اور ہو|اگر/.test(text);
    if(whatIf){
      const fam=extractFamilyFacts(text);
      if(fam&&fam!=="negation"){
        const base=caseMemory&&caseMemory.current?{...caseMemory.current.heirs}:{...state};
        Object.entries(fam).forEach(([k,v])=>{base[k]=SINGLE_HEIRS.includes(k)?1:(base[k]||0)+v;});
        toolLine("calculate_shares");
        return calculateAndReply(base,null,
          T("What-if calculated from the remembered case.","یاد شدہ کیس سے what-if حساب کیا گیا۔","Remembered case se what-if calculate kiya."));
      }
    }
    if(/family tree|shajra|شجرہ/.test(text)){executeTool("show_family_tree",{});
      return T("Family tree is on step 3 (Result).","خاندانی شجرہ مرحلہ 3 (نتیجہ) پر ہے۔","Family tree step 3 (Result) par hai.");}
    const stepMatch=text.match(/step\s*([123])|مرحلہ\s*([123])/);
    if(stepMatch){const n=Number(stepMatch[1]||stepMatch[2]);executeTool("go_to_step",{step:n});
      return T("Moved to step "+n+".","مرحلہ "+n+" پر آ گئے۔","Step "+n+" par aa gaye.");}
    if(/\bawl\b|عول/.test(text))return EVIDENCE.awl;
    if(/\bradd\b|رد/.test(text))return EVIDENCE.radd;
    if(/\bhajb\b|exclud|محروم|حجب/.test(text))return EVIDENCE.hajb;
    if(/wasiyat|bequest|وصیت/.test(text))return EVIDENCE.bequest;
    if(/mahr|مہر/.test(text))return EVIDENCE.mahr;
    if(/evidence|dalil|daleel|quran|hadith|دلیل|قرآن|حدیث/.test(text)){
      const r=executeTool("get_evidence",{topic:text});
      return r.evidence||EVIDENCE.children+"\n"+EVIDENCE.spouse+"\n"+EVIDENCE.siblings;}
    if(/example|مثال/.test(text)){
      toolLine("calculate_shares");
      return T("Example: wife, mother, 2 sons, 1 daughter.\n","مثال: بیوی، ماں، 2 بیٹے، 1 بیٹی۔\n","Example: wife, mother, 2 sons, 1 daughter.\n")
        +calculateAndReply({wives:1,mother:1,sons:2,daughters:1});}
    if(/why|explain|kyun|kyon|کیوں|وضاحت/.test(text)){
      const fam=extractFamilyFacts(text);
      if(fam&&fam!=="negation"){
        const key=Object.keys(fam)[0];
        const r=executeTool("explain_share",{heir:key});
        if(!r.error)return `${r.label}: ${r.each} (${r.percent}%)\n${r.status==="eligible"?r.basis:r.reason}\n${r.reference}`;
      }
      if(!lastResult)run(false);
      if(lastResult)return lastResult.trace.map(t=>`• ${t.rule}: ${t.derivation} (${t.reference})`).join("\n");
      return T("Calculate first, then ask why.","پہلے حساب کریں، پھر کیوں پوچھیں۔","Pehle calculate karen, phir kyun poochhen.");
    }
    const fam=extractFamilyFacts(text);
    if(fam==="negation")return T("Negation detected, I will not guess who is absent. Mention only surviving heirs.",
      "نفی ملی، میں اندازہ نہیں لگاتا۔ صرف زندہ ورثا لکھیں۔",
      "Negation mili, main andaza nahi lagata. Sirf zinda waris likhen.");
    if(fam){
      toolLine("calculate_shares");
      return calculateAndReply(fam,null,
        T("Unmentioned heirs were set to 0, correct the counts above if needed.",
          "جن کا ذکر نہیں وہ 0 رکھے گئے، ضرورت ہو تو اوپر درست کریں۔",
          "Jin ka zikr nahi woh 0 rakhe gaye, zaroorat ho to upar durust karen."));
    }
    if(/calculat|share|result|hisab|hissa|حساب|حصے|نتیجہ/.test(text)){
      run(false);
      if(lastResult){rememberCase(lastResult);return shareLines(lastResult);}
      return T("Calculation refused, check the page.","حساب روک دیا گیا، صفحہ دیکھیں۔","Calculation refused, page dekhen.");
    }
    if(/salam|hello|hi\b|السلام/.test(text))
      return T("Wa alaikum assalam. Describe the family, tap a chip, use 🎤 voice, or add an LLM key in ⚙.",
        "وعلیکم السلام۔ خاندان بتائیں، بٹن دبائیں، 🎤 آواز استعمال کریں، یا ⚙ میں LLM key ڈالیں۔",
        "Wa alaikum assalam. Family batayen, chip dabayen, 🎤 voice use karen, ya ⚙ mein LLM key dalen.");
    if(/help|madad|مدد/.test(text))
      return T("I can: calculate from a family description, explain shares, define Awl/Radd/Hajb, recall the last case (“pehle wala case”), what-if (“aur agar ek beta aur ho?”), show family tree, download PDF report, voice in/out. For intelligent chat add a Gemini/Groq/OpenAI key in ⚙, key + memory stay in your browser.",
        "میں کر سکتا ہوں: خاندان کی تفصیل سے حساب، حصوں کی وضاحت، عول/رد/حجب، آخری کیس یاد کرنا، what-if، خاندانی شجرہ، PDF رپورٹ، آواز۔ ذہین گفتگو کے لیے ⚙ میں Gemini/Groq/OpenAI key ڈالیں، key اور یادداشت براؤزر میں رہتی ہے۔",
        "Main kar sakta hun: family se calculate, shares explain, Awl/Radd/Hajb, last case recall (“pehle wala case”), what-if (“aur agar ek beta aur ho?”), family tree, PDF report, voice. Intelligent chat ke liye ⚙ mein Gemini/Groq/OpenAI key dalen, key + memory browser mein rehti hai.");
    return T("I can calculate from a family description, explain shares, and define Awl/Radd/Hajb. Try: “wife 1, son 2, daughter 1”. For intelligent answers add an LLM key in ⚙.",
      "میں خاندان کی تفصیل سے حساب، حصوں کی وضاحت، اور عول/رد/حجب بتا سکتا ہوں۔ آزمائیں: ”بیوی 1، بیٹے 2، بیٹی 1“۔ ذہین جوابات کے لیے ⚙ میں LLM key ڈالیں۔",
      "Main family description se calculate, shares explain, aur Awl/Radd/Hajb bata sakta hun. Try: “wife 1, son 2, daughter 1”. Intelligent jawab ke liye ⚙ mein LLM key dalen.");
  }

  function handle(raw){
    if(window.speechSynthesis)speechSynthesis.cancel();
    add(raw,"me");
    const detected=detectLang(raw);
    if(detected!==langPref){langPref=detected;store.set("miraas_lang_pref",langPref);}
    if(pendingDownload){const out=symbolic(raw);if(out){botReply(out);saveHistory(raw,out);}return;}
    if(apiKey){handleLLM(raw);return;}
    const out=symbolic(raw);
    if(out){botReply(out);saveHistory(raw,out);}
  }
})();




