// Exhaustive invariant validation of the JS engine (same grids as
// tests/test_exhaustive.py): total + unallocated == 1, no negatives,
// excluded heirs receive 0, no crash. Run: node tests/test_js_exhaustive.js
const fs = require("fs");
const html = fs.readFileSync(process.env.HOME + "/workspace/projects/miraas-ai/frontend/index_en.html", "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const engine = script.split("// ENGINE-END")[0];
eval(engine.replace('"use strict";', ""));
let count = 0;
function check(h) {
  const r = calculateMiraas(h, null);
  let total = r.unallocated;
  for (const s of r.shares) {
    total = total.add(s.group);
    if (s.each.toNumber() < -1e-12) throw new Error("negative " + JSON.stringify(h));
    if (s.status === "excluded" && s.each.toNumber() !== 0)
      throw new Error("excluded nonzero " + JSON.stringify(h));
  }
  if (total.toString() !== "1")
    throw new Error("total " + total + " " + JSON.stringify(h));
  count++;
}
const base = {husband:false,wives:0,father:false,mother:false,sons:0,daughters:0,
  fullBrothers:0,fullSisters:0,maternalBrothers:0,maternalSisters:0,
  paternalGrandfather:false,paternalGrandmother:false,maternalGrandmother:false,
  sonsSons:0,sonsDaughters:0,paternalBrothers:0,paternalSisters:0,otherRelatives:false};
// Grid A
for (let spouse = 0; spouse < 3; spouse++)
for (let father = 0; father < 2; father++)
for (let mother = 0; mother < 2; mother++)
for (let gf = 0; gf < 2; gf++)
for (let pgm = 0; pgm < 2; pgm++)
for (let mgm = 0; mgm < 2; mgm++)
for (let sons = 0; sons < 3; sons++)
for (let daughters = 0; daughters < 3; daughters++)
for (let ss = 0; ss < 3; ss++)
for (let sd = 0; sd < 3; sd++)
for (let fb = 0; fb < 2; fb++)
for (let fs2 = 0; fs2 < 2; fs2++)
for (let pb = 0; pb < 2; pb++)
for (let ps = 0; ps < 2; ps++)
for (let mb = 0; mb < 2; mb++)
for (let ms = 0; ms < 2; ms++) {
  if (!spouse && !father && !mother && !gf && !pgm && !mgm && !sons && !daughters
      && !ss && !sd && !fb && !fs2 && !pb && !ps && !mb && !ms) continue;
  check({...base, husband: spouse === 1, wives: spouse === 2 ? 1 : 0,
    father: !!father, mother: !!mother, paternalGrandfather: !!gf,
    paternalGrandmother: !!pgm, maternalGrandmother: !!mgm,
    sons, daughters, sonsSons: ss, sonsDaughters: sd,
    fullBrothers: fb, fullSisters: fs2, paternalBrothers: pb, paternalSisters: ps,
    maternalBrothers: mb, maternalSisters: ms});
}
// Grid B: sister-count boundaries
for (let spouse = 0; spouse < 2; spouse++)
for (let father = 0; father < 2; father++)
for (let mother = 0; mother < 2; mother++)
for (let gf = 0; gf < 2; gf++)
for (let daughters = 0; daughters < 3; daughters++)
for (let sd = 0; sd < 3; sd++)
for (let fs2 = 0; fs2 < 3; fs2++)
for (let ps = 0; ps < 3; ps++)
for (let fb = 0; fb < 2; fb++)
for (let pb = 0; pb < 2; pb++) {
  if (!spouse && !father && !mother && !gf && !daughters && !sd && !fs2 && !ps && !fb && !pb) continue;
  check({...base, wives: spouse, father: !!father, mother: !!mother,
    paternalGrandfather: !!gf, daughters, sonsDaughters: sd,
    fullSisters: fs2, paternalSisters: ps, fullBrothers: fb, paternalBrothers: pb});
}

// Grid C: dhawu al-arham classes x spouse x a primary heir
for (let spouse = 0; spouse < 3; spouse++)
for (let daughters = 0; daughters < 2; daughters++)
for (let mother = 0; mother < 2; mother++)
for (let ds = 0; ds < 2; ds++) for (let dd = 0; dd < 2; dd++)
for (let mgf = 0; mgf < 2; mgf++) for (let ss = 0; ss < 2; ss++)
for (let sd2 = 0; sd2 < 2; sd2++) for (let pa = 0; pa < 2; pa++)
for (let mu = 0; mu < 2; mu++) for (let ma = 0; ma < 2; ma++) {
  if (!spouse && !daughters && !mother && !ds && !dd && !mgf && !ss && !sd2 && !pa && !mu && !ma) continue;
  check({...base, husband: spouse === 1, wives: spouse === 2 ? 1 : 0,
    daughters, mother: !!mother, daughtersSons: ds, daughtersDaughters: dd,
    maternalGrandfather: !!mgf, sistersSons: ss, sistersDaughters: sd2,
    paternalAunts: pa, maternalUncles: mu, maternalAunts: ma});
}
// Grid D: dhawu al-arham counts 0..2 with/without spouse
for (let spouse = 0; spouse < 3; spouse++)
for (let ds = 0; ds < 3; ds++) for (let dd = 0; dd < 3; dd++)
for (let ss = 0; ss < 3; ss++) for (let sd2 = 0; sd2 < 3; sd2++) {
  if (!spouse && !ds && !dd && !ss && !sd2) continue;
  check({...base, husband: spouse === 1, wives: spouse === 2 ? 1 : 0,
    daughtersSons: ds, daughtersDaughters: dd, sistersSons: ss, sistersDaughters: sd2});
}
console.log("JS EXHAUSTIVE OK:", count, "combinations");
