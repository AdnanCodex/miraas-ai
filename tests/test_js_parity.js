// Parity check: frontend JS engine must match the Python engine's verified cases.
// Run: node tests/test_js_parity.js
const fs = require("fs");
const html = fs.readFileSync(__dirname + "/../frontend/index_ur.html", "utf8");
const engine = html.split("// ENGINE-START")[1].split("// ENGINE-END")[0]
  .split("\n").slice(1).join("\n");
eval(engine);

const base = {husband:false,wives:0,father:false,mother:false,sons:0,daughters:0,
  fullBrothers:0,fullSisters:0,maternalBrothers:0,maternalSisters:0,
  paternalGrandfather:false,paternalGrandmother:false,maternalGrandmother:false,
  sonsSons:0,sonsDaughters:0,paternalBrothers:0,paternalSisters:0,otherRelatives:false};
const cases = [
  [{husband:true,mother:true,father:true}, {husband:"1/2",mother:"1/6",father:"1/3"}],
  [{wives:1,sons:1,daughters:1}, {wives:"1/8",sons:"7/12",daughters:"7/24"}],
  [{husband:true,fullSisters:2}, {husband:"3/7",fullSisters:"4/7"}],
  [{daughters:1,mother:true}, {daughters:"3/4",mother:"1/4"}],
  [{wives:1,daughters:2,father:true,mother:true},
   {wives:"1/9",daughters:"16/27",father:"4/27",mother:"4/27"}],
  [{husband:true,maternalBrothers:1,maternalSisters:1},
   {husband:"1/2",maternalBrothers:"1/4",maternalSisters:"1/4"}],
  [{husband:true,mother:true,maternalBrothers:2,fullBrothers:1},
   {husband:"1/2",mother:"1/6",maternalBrothers:"1/3",fullBrothers:"0"}],
  [{husband:true,mother:true,father:true,fullBrothers:1},
   {husband:"1/2",mother:"1/6",father:"1/3",fullBrothers:"0"}],
  [{daughters:1,sonsDaughters:1,father:true},
   {daughters:"1/2",sonsDaughters:"1/6",father:"1/3"}],
  [{wives:1,sonsSons:1,fullBrothers:1},
   {wives:"1/8",sonsSons:"7/8",fullBrothers:"0"}],
  [{husband:true,mother:true,paternalGrandfather:true},
   {husband:"1/2",mother:"1/3",paternalGrandfather:"1/6"}],
  [{sons:1,paternalGrandmother:true,maternalGrandmother:true},
   {sons:"5/6",paternalGrandmother:"1/12",maternalGrandmother:"1/12"}],
  [{husband:true,fullSisters:1,paternalSisters:2},
   {husband:"3/7",fullSisters:"3/7",paternalSisters:"1/7"}],
  [{sonsDaughters:1,fullSisters:1},
   {sonsDaughters:"1/2",fullSisters:"1/2"}],
  [{daughtersSons:1,daughtersDaughters:1},
   {daughtersSons:"2/3",daughtersDaughters:"1/3"}],
  [{wives:1,daughtersDaughters:1},
   {wives:"1/4",daughtersDaughters:"3/4"}],
  [{daughters:1,daughtersSons:1},
   {daughters:"1",daughtersSons:"0"}],
  [{maternalGrandfather:true},
   {maternalGrandfather:"1"}],
  [{daughtersDaughters:1,maternalUncles:1},
   {daughtersDaughters:"1",maternalUncles:"0"}],
  [{paternalGrandmother:true,daughtersSons:1},
   {paternalGrandmother:"1",daughtersSons:"0"}],
  [{paternalAunts:1,maternalUncles:1,maternalAunts:1},
   {paternalAunts:"1/4",maternalUncles:"1/2",maternalAunts:"1/4"}],
];
let pass = 0;
for (const [input, expected] of cases) {
  const r = calculateMiraas({...base, ...input}, null);
  for (const [key, frac] of Object.entries(expected)) {
    const got = r.shares.find(s => s.key === key).group.toString();
    if (got !== frac) throw new Error(`${key}: expected ${frac}, got ${got}`);
  }
  pass++;
  console.log("PASS", JSON.stringify(input));
}
console.log(`${pass}/${cases.length} JS parity cases passed`);

// Intelligence layer parity (named case + sensitivity + summary)
const h1 = {...base, husband:true, mother:true, maternalBrothers:2, fullBrothers:1};
const a1 = analyzeIntelligence(h1, null, calculateMiraas(h1, null));
if (!a1.namedCases.some(c => c.name.includes("مشترکہ")))
  throw new Error("JS intelligence: Mushtaraka not detected");
if (!a1.alerts.some(x => x.includes("کچھ نہیں ملتا")))
  throw new Error("JS intelligence: zero-residue alert missing");
const h2 = {...base, wives:1, daughters:1, mother:true};
const a2 = analyzeIntelligence(h2, null, calculateMiraas(h2, null));
if (!a2.sensitivity.length || a2.sensitivity[0].points > 100)
  throw new Error("JS intelligence: sensitivity broken");
if (!a2.summary.romanUrdu.includes("حصہ ملے گا"))
  throw new Error("JS intelligence: Roman Urdu summary missing");
console.log("PASS intelligence layer (named case, alerts, sensitivity, summary)");

// Impediments must be refused; unpaid mahr is a debt before shares.
for (const flag of ["heirKilledDeceased","heirReligionDiffers",
                    "adoptedStepChildCounted","unbornOrMissingHeir"]) {
  let refused = false;
  try { calculateMiraas({...base, sons:1, [flag]:true}, null); }
  catch (e) { refused = true; }
  if (!refused) throw new Error("impediment not refused: " + flag);
}
const mahrCase = calculateMiraas({...base, wives:1, sons:1},
  {cash:1000,bank:0,land:0,residential:0,commercial:0,gold:0,other:0,
   funeral:0,debts:100,mahr:200,bequest:0});
if (mahrCase.distributable !== 700 || mahrCase.breakdown.debts !== 300)
  throw new Error("unpaid mahr not counted in debts");
console.log("PASS impediment refusal + unpaid mahr debt");

// Munasakhat parity with Python (exact fractions)
const mun1 = munasakhatMiraas({...base, wives:1, sons:1}, "wives",
  {...base, husband:true, sons:1}, null);
const munExpect1 = {sons:"7/8", "second:husband":"1/32", "second:sons":"3/32"};
for (const [k,v] of Object.entries(munExpect1)) {
  const got = mun1.finalShares.find(s=>s.key===k).group.toString();
  if (got !== v) throw new Error(`munasakhat1 ${k}: expected ${v}, got ${got}`);
}
const mun2 = munasakhatMiraas({...base, wives:1, sons:1, daughters:1}, "sons",
  {...base, wives:1, daughters:1}, null);
const munExpect2 = {wives:"1/8", daughters:"7/24",
  "second:wives":"7/96", "second:daughters":"49/96"};
for (const [k,v] of Object.entries(munExpect2)) {
  const got = mun2.finalShares.find(s=>s.key===k).group.toString();
  if (got !== v) throw new Error(`munasakhat2 ${k}: expected ${v}, got ${got}`);
}
let munRefused=false;
try { munasakhatMiraas({...base, sons:1, fullBrothers:1}, "fullBrothers",
  {...base, sons:1}, null); } catch(e){ munRefused=true; }
if (!munRefused) throw new Error("munasakhat excluded heir not refused");
console.log("PASS munasakhat parity (2 cases + refusal)");
