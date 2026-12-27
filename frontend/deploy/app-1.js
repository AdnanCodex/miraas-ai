



"use strict";
// ENGINE-START  (mirrors miraas/engine.py; parity-tested in tests/test_js_parity.js)
function bgcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){[a,b]=[b,a%b]}return a||1n}
class Frac{
  constructor(n,d=1n){n=BigInt(n);d=BigInt(d);if(d<0n){n=-n;d=-d}const g=bgcd(n,d);this.n=n/g;this.d=d/g}
  static of(n,d){return new Frac(n,d)}
  add(o){return new Frac(this.n*o.d+o.n*this.d,this.d*o.d)}
  sub(o){return new Frac(this.n*o.d-o.n*this.d,this.d*o.d)}
  mul(o){return new Frac(this.n*o.n,this.d*o.d)}
  div(o){return new Frac(this.n*o.d,this.d*o.n)}
  cmp(o){const a=this.n*o.d,b=o.n*this.d;return a<b?-1:a>b?1:0}
  toNumber(){return Number(this.n)/Number(this.d)}
  toString(){return this.d===1n?String(this.n):`${this.n}/${this.d}`}
}
const F=(n,d=1)=>Frac.of(n,d);
const REF={q411:"Qur'an 4:11",q412:"Qur'an 4:12",q4176:"Qur'an 4:176",
  residue:"Sahih al-Bukhari 6732; Sahih Muslim 1615",
  grandmother:"Classical Hanafi fara'id (al-Sirajiyyah tradition), on the hadith of the grandmother's sixth; juristic principle, not a direct verse",
  fiqh:"Classical Hanafi fara'id (al-Sirajiyyah tradition); juristic principle, not a direct verse",
  arham:"Qur'an 8:75; classical Hanafi fara'id dhawu al-arham (simplified class-priority distribution; juristic principle)"};


function calculateMiraas(hIn, estate){
  const h=Object.assign({husband:false,wives:0,father:false,mother:false,sons:0,daughters:0,
    fullBrothers:0,fullSisters:0,maternalBrothers:0,maternalSisters:0,
    paternalGrandfather:false,paternalGrandmother:false,maternalGrandmother:false,
    sonsSons:0,sonsDaughters:0,paternalBrothers:0,paternalSisters:0,daughtersSons:0,daughtersDaughters:0,maternalGrandfather:false,sistersSons:0,sistersDaughters:0,paternalAunts:0,maternalUncles:0,maternalAunts:0,heirKilledDeceased:false,heirReligionDiffers:false,adoptedStepChildCounted:false,unbornOrMissingHeir:false,otherRelatives:false},hIn);
  const S={"err_contra": "Contradiction: a deceased cannot leave both a husband and wives.", "err_wives": "More than four wives is outside the supported case; seek scholarly review.", "err_other": "Other relatives (e.g. son's daughter's children, paternal uncles, or a successive-death/Munasakhat case) are present but outside the supported heirs. Calculation refused; Munasakhat requires a scholarly calculation.", "err_none": "No heirs were entered. Missing information is not the same as confirmed absence.", "facts_rule": "FACTS", "facts_ref": "User-confirmed family facts", "husband": "Husband", "wives1": "Wife", "wives": "Wives (shared equally)", "husb_basis_d": "1/4 with a descendant", "husb_basis": "1/2 with no descendant", "wives_basis_d": "1/8 shared by wives", "wives_basis": "1/4 shared by wives", "r_spouse_h": "SPOUSE-HUSBAND", "r_spouse_w": "SPOUSE-WIVES", "d_spouse_h": "Husband fixed share = {x}.", "d_spouse_w": "Wives collectively = {x}, split equally.", "mother": "Mother", "r_mother_red": "MOTHER-REDUCED", "r_umari": "UMARIYYATAYN", "r_mother_whole": "MOTHER-THIRD-WHOLE", "r_mother_third": "MOTHER-THIRD", "mother_red_d": "1/6: descendant present", "mother_red_s": "1/6: two or more siblings reduce the mother", "d_mother_red": "Mother = 1/6 (hajb nuqsan).", "mother_umari": "1/3 of the remainder after the spouse (al-Umariyyatayn)", "d_umari": "Mother = 1/3 x (1 - {x}) = {y}.", "umari_ref": "; ruling of Umar ibn al-Khattab, followed by the Hanafi school", "adj_umari": "UMARIYYATAYN", "mother_whole": "1/3 of the whole estate with spouse and paternal grandfather (Abu Hanifa / Muhammad view; not al-Umariyyatayn)", "d_mother_whole": "Mother = 1/3 of the whole estate (grandfather present, father absent).", "mother_third": "1/3: no descendant and fewer than two siblings", "d_mother_third": "Mother = 1/3.", "daughter1": "Daughter", "daughters": "Daughters (shared equally)", "daughter_basis": "1/2 for one daughter, no son", "daughters_basis": "2/3 shared by two or more daughters, no son", "r_daughters": "DAUGHTERS-FIXED", "d_daughters": "Daughters collectively = {x}.", "sd": "Son's daughter(s)", "sd1": "Son's daughter", "sds": "Son's daughters (shared equally)", "sds_shared": "Son's daughter(s) (shared equally)", "r_hajb_sd": "HAJB-SONS-DAUGHTERS", "d_hajb_sd_son": "Son's daughters excluded by a son.", "d_hajb_sd_2d": "Son's daughters excluded: daughters already take the full 2/3.", "sd_sixth": "1/6 shared, completing 2/3 with one daughter", "r_sd_sixth": "SONS-DAUGHTERS-SIXTH", "d_sd_sixth": "Son's daughters collectively = 1/6, completing 2/3 with one daughter.", "sd_basis1": "1/2 for one son's daughter, no son or daughter", "sd_basis2": "2/3 shared by two or more son's daughters, no son or daughter", "r_sd_fixed": "SONS-DAUGHTERS-FIXED", "d_sd_fixed": "Son's daughters collectively = {x}.", "ss": "Son's son(s)", "r_hajb_ss": "HAJB-SONS-SONS", "d_hajb_ss": "Son's sons excluded by a son.", "father": "Father", "father_basis": "1/6 with a descendant", "father_basis_res": "; also takes residue (female descendants only)", "r_father_sixth": "FATHER-SIXTH", "d_father_sixth": "Father fixed share = 1/6.", "father_res": "Residuary (asabah): no descendant", "grandfather": "Paternal grandfather", "r_hajb_gf": "HAJB-GRANDFATHER", "d_hajb_gf": "Paternal grandfather excluded by the father.", "gf_basis": "1/6 with a descendant (grandfather in father's place, Abu Hanifa view)", "gf_basis_res": "; also takes residue (female descendants only)", "r_gf_sixth": "GRANDFATHER-SIXTH", "d_gf_sixth": "Paternal grandfather fixed share = 1/6.", "gf_res": "Residuary (asabah) in father's place, Abu Hanifa view", "pat_gm": "Paternal grandmother", "mat_gm": "Maternal grandmother", "gm_shared": "Grandmother's sixth, shared equally among eligible grandmothers", "gm_sixth": "Grandmother's sixth (1/6)", "r_gms": "GRANDMOTHERS-SIXTH", "d_gms": "Eligible grandmothers share 1/6 collectively ({x} each).", "r_hajb_gms": "HAJB-GRANDMOTHERS", "d_hajb_gms": "Excluded grandmother(s) blocked by a nearer parent.", "b_son": "a son", "b_sonson": "a son's son", "b_father": "the father", "b_gf": "the paternal grandfather", "b_desc": "a descendant", "b_fullbro": "a full brother", "b_full_maa": "full sister(s) as residuary with daughters", "b_2daughters": "two or more daughters (2/3 complete)", "b_2fullsisters": "two or more full sisters (2/3 complete)", "b_mother": "the mother", "excluded_reason": "Excluded (hajb) by {x}.", "fb": "Full brother(s)", "fs": "Full sister(s)", "fs1": "Full sister", "fs_shared": "Full sisters (shared equally)", "r_hajb_full": "HAJB-FULL-SIBLINGS", "d_hajb_full": "Full siblings excluded by {x}.", "mb": "Maternal half-brother(s)", "ms": "Maternal half-sister(s)", "r_hajb_mat": "HAJB-MATERNAL", "d_hajb_mat": "Maternal siblings excluded by {x}.", "mat_basis": "Maternal siblings share equally, male and female alike", "r_mat": "MATERNAL-FIXED", "d_mat": "Maternal siblings collectively = {x}, split equally.", "fs_basis1": "1/2 for one full sister", "fs_basis2": "2/3 shared by two or more full sisters", "r_fs": "FULL-SISTERS-FIXED", "d_fs": "Full sisters collectively = {x}.", "pb": "Paternal half-brother(s)", "ps": "Paternal half-sister(s)", "ps1": "Paternal half-sister", "ps_shared": "Paternal half-sisters (shared equally)", "ps_shared2": "Paternal half-sister(s) (shared equally)", "r_hajb_pat": "HAJB-PATERNAL-SIBLINGS", "d_hajb_pat": "Paternal half-siblings excluded by {x}.", "ps_basis1": "1/2 for one paternal half-sister, no full sister", "ps_basis2": "2/3 shared by two or more paternal half-sisters, no full sister", "r_ps": "PATERNAL-SISTERS-FIXED", "d_ps": "Paternal half-sisters collectively = {x}.", "ps_sixth": "1/6 shared, completing 2/3 with one full sister", "r_ps_sixth": "PATERNAL-SISTERS-SIXTH", "d_ps_sixth": "Paternal half-sisters collectively = 1/6, completing 2/3 with one full sister.", "r_hajb_ps": "HAJB-PATERNAL-SISTERS", "d_hajb_ps": "Paternal half-sisters excluded: full sisters already take 2/3.", "r_fixed_total": "FIXED-TOTAL", "d_fixed_total": "Sum of fixed shares = {x}.", "fixed_total_ref": "Constraint check: shares must total 1", "sons": "Son(s)", "daughters_res": "Daughter(s)", "r_as_sons": "ASABAH-SONS", "d_as_sons": "Sons are residuary; daughters share with them, male:female = 2:1.", "r_as_ss": "ASABAH-SONS-SONS", "d_as_ss": "Son's sons are residuary like sons; son's daughters share 2:1.", "r_as_father": "ASABAH-FATHER", "d_as_father": "Father takes the residue (with 1/6 first if female descendants only).", "r_as_gf": "ASABAH-GRANDFATHER", "d_as_gf": "Paternal grandfather takes the residue in father's place (with 1/6 first if female descendants only).", "r_as_fb": "ASABAH-FULL-BROTHERS", "d_as_fb": "Full brothers are residuary; full sisters share 2:1.", "r_as_maa": "ASABAH-SISTERS-WITH-DAUGHTERS", "d_as_maa": "Full sisters take the residue alongside daughters/son's daughters (asabah ma'a al-ghayr).", "maa_ref": "Sahih al-Bukhari 6736 (judgment of Ibn Mas'ud)", "r_as_pb": "ASABAH-PATERNAL-BROTHERS", "d_as_pb": "Paternal half-brothers are residuary; paternal half-sisters share 2:1.", "r_as_ps_maa": "ASABAH-PATERNAL-SISTERS-WITH-DAUGHTERS", "d_as_ps_maa": "Paternal half-sisters take the residue alongside daughters/son's daughters (asabah ma'a al-ghayr).", "ps_maa_ref": "Sahih al-Bukhari 6736 (judgment of Ibn Mas'ud), applied by analogy in Hanafi fara'id", "adj_awl": "AWL", "adj_radd": "RADD", "awl_basis": "; reduced by Awl (base raised from {x})", "awl_res_basis": "Residuary, but Awl leaves no residue", "awl_res_reason": "No residue remains after Awl.", "r_awl": "AWL", "d_awl": "Fixed shares {x} exceed the estate; every fixed share is divided by {x}.", "zero_basis": "Residuary, but fixed shares exhaust the estate", "zero_reason": "Nothing remains after the fixed shares.", "r_zero": "RESIDUE-ZERO", "d_zero": "Fixed shares exhaust the estate; residuary heir receives nothing.", "residue_basis_21": "Residue, male:female = 2:1", "residue_basis": "Residue (asabah)", "r_res_alloc": "RESIDUE-ALLOCATED", "d_res_alloc": "Residue {x} allocated to residuary heirs.", "radd_basis": "; surplus returned by Radd (+{x})", "r_radd": "RADD", "d_radd": "Surplus {x} returned proportionally to fixed-share heirs except the spouse.", "warn_unalloc": "Surplus {x} remains with only a spouse (or no fixed-share heir) surviving. Its destination is a matter of scholarly difference (later Hanafi fatwa / bayt al-mal); the engine leaves it unallocated for qualified review.", "r_unalloc": "UNALLOCATED", "d_unalloc": "Surplus {x} left unallocated for scholarly review.", "warn_estate": "Funeral expenses and debts exceed the gross estate; nothing remains for heirs.", "warn_bequest": "Bequest exceeds one-third of the estate after funeral costs and debts; capped at {x}. The excess needs the heirs' consent after death.", "r_estate": "ESTATE-ORDER", "d_estate": "Funeral expenses, then debts, then bequest (max one-third), then heirs.", "r_verify": "VERIFY", "d_verify": "Total allocated {x} + unallocated {y} = 1. Constraint satisfied.", "verify_ref": "Exact fractional arithmetic", "plus_residue": " + residue {x}", "err_imp_killed": "An heir killed the deceased: a killer heir's eligibility is barred/disputed and changes the whole distribution. Calculation refused; seek qualified scholarly/legal review.", "err_imp_religion": "An heir differs in religion from the deceased: eligibility changes under classical rules and applicable law. Calculation refused; seek qualified scholarly/legal review.", "err_imp_adopted": "An adopted/step-child is counted as a child: adopted/step-children do not inherit as biological children in Hanafi fara'id. Calculation refused; seek qualified scholarly/legal review.", "err_imp_unborn": "An unborn or missing heir may exist: shares must be reserved and cannot be finalised yet. Calculation refused; seek qualified scholarly/legal review.", "ar_ds": "Daughter's son(s)", "ar_dd": "Daughter's daughter(s)", "ar_mgf": "Maternal grandfather", "ar_ss": "Sister's son(s)", "ar_sd": "Sister's daughter(s)", "ar_pa": "Paternal aunt(s)", "ar_mu": "Maternal uncle(s)", "ar_ma": "Maternal aunt(s)", "ar_basis": "Dhawu al-arham (nearest class; simplified Hanafi distribution, male:female = 2:1)", "ar_excl_primary": "Excluded: a fixed-share or residuary heir survives; dhawu al-arham inherit only when none survives (except a spouse).", "ar_excl_nearer": "Excluded: a nearer dhawu al-arham class survives (class priority).", "ar_warn": "Dhawu al-arham distribution is simplified (nearest class, male:female = 2:1). Detailed Hanafi tanzil/qaraba differences require qualified scholarly review before distributing.", "r_hajb_arham": "HAJB-ARHAM", "d_hajb_arham": "Dhawu al-arham excluded: fixed/residuary heir present.", "r_arham_class": "ARHAM-CLASS", "d_arham_class": "Dhawu al-arham class {x} inherits the remainder after any spouse share (simplified distribution).", "r_arham_alloc": "ARHAM-ALLOCATED", "d_arham_alloc": "Remainder {x} allocated to dhawu al-arham (simplified, male:female = 2:1).", "adj_arham": "Dhawu al-arham (simplified)", "d_estate_mahr": "Funeral expenses, then debts (including unpaid mahr), then bequest (max one-third), then heirs."};
  const fmtS=(t,x,y)=>t.replaceAll("{x}",x).replaceAll("{y}",y);
  const trace=[],warnings=[],adjustments=[];
  const step=(rule,derivation,reference)=>trace.push({rule,derivation,reference});
  if(h.husband&&h.wives) throw new Error(S.err_contra);
  if(h.wives>4) throw new Error(S.err_wives);
  if(h.heirKilledDeceased) throw new Error(S.err_imp_killed);
  if(h.heirReligionDiffers) throw new Error(S.err_imp_religion);
  if(h.adoptedStepChildCounted) throw new Error(S.err_imp_adopted);
  if(h.unbornOrMissingHeir) throw new Error(S.err_imp_unborn);
  if(h.otherRelatives) throw new Error(S.err_other);
  const totalPeople=(h.husband?1:0)+h.wives+(h.father?1:0)+(h.mother?1:0)+h.sons+h.daughters
    +h.fullBrothers+h.fullSisters+h.maternalBrothers+h.maternalSisters
    +(h.paternalGrandfather?1:0)+(h.paternalGrandmother?1:0)+(h.maternalGrandmother?1:0)
    +h.sonsSons+h.sonsDaughters+h.paternalBrothers+h.paternalSisters
    +h.daughtersSons+h.daughtersDaughters+(h.maternalGrandfather?1:0)
    +h.sistersSons+h.sistersDaughters+h.paternalAunts+h.maternalUncles+h.maternalAunts;
  if(!totalPeople) throw new Error(S.err_none);
  const descendant=!!(h.sons||h.daughters||h.sonsSons||h.sonsDaughters);
  const maleDescendant=!!(h.sons||h.sonsSons);
  const femaleDescendant=!!(h.daughters||h.sonsDaughters);
  const siblings=h.fullBrothers+h.fullSisters+h.maternalBrothers+h.maternalSisters
    +h.paternalBrothers+h.paternalSisters;
  const shares={};
  const add=(key,label,count,share,basis,reference,status="eligible",reason="")=>{
    if(count) shares[key]={key,label,count,group:share||F(0),basis:basis||"",reference,status,reason};};
  const excluded=(key,label,count,blocker,reference)=>
    add(key,label,count,F(0),"",reference,"excluded",fmtS(S.excluded_reason,blocker));
  step(S.facts_rule,`descendant=${descendant}, sons=${h.sons}, daughters=${h.daughters}, son's sons=${h.sonsSons}, son's daughters=${h.sonsDaughters}, father=${!!h.father}, mother=${!!h.mother}, paternal grandfather=${!!h.paternalGrandfather}, siblings=${siblings}.`,S.facts_ref);
  let spouseShare=F(0);
  if(h.husband){spouseShare=descendant?F(1,4):F(1,2);
    add("husband",S.husband,1,spouseShare,descendant?S.husb_basis_d:S.husb_basis,REF.q412);
    step(S.r_spouse_h,fmtS(S.d_spouse_h,spouseShare),REF.q412);}
  if(h.wives){spouseShare=descendant?F(1,8):F(1,4);
    add("wives",h.wives===1?S.wives1:S.wives,h.wives,spouseShare,
      descendant?S.wives_basis_d:S.wives_basis,REF.q412);
    step(S.r_spouse_w,fmtS(S.d_spouse_w,spouseShare),REF.q412);}
  const umari=(h.husband||h.wives)&&h.father&&h.mother&&!descendant&&siblings<=1;
  if(h.mother){
    let m,basis;
    if(descendant||siblings>=2){m=F(1,6);
      basis=descendant?S.mother_red_d:S.mother_red_s;
      step(S.r_mother_red,S.d_mother_red,REF.q411);}
    else if(umari){m=F(1).sub(spouseShare).div(F(3));basis=S.mother_umari;
      adjustments.push(S.adj_umari);
      step(S.r_umari,fmtS(S.d_umari,spouseShare,m),REF.q411+S.umari_ref);}
    else if((h.husband||h.wives)&&h.paternalGrandfather&&!h.father){
      m=F(1,3);basis=S.mother_whole;
      step(S.r_mother_whole,S.d_mother_whole,REF.q411+"; "+REF.fiqh);}
    else{m=F(1,3);basis=S.mother_third;step(S.r_mother_third,S.d_mother_third,REF.q411);}
    add("mother",S.mother,1,m,basis,REF.q411);}
  if(h.daughters&&!h.sons){const d=h.daughters===1?F(1,2):F(2,3);
    add("daughters",h.daughters===1?S.daughter1:S.daughters,h.daughters,d,
      h.daughters===1?S.daughter_basis:S.daughters_basis,REF.q411);
    step(S.r_daughters,fmtS(S.d_daughters,d),REF.q411);}
  if(h.sonsDaughters){
    if(h.sons){excluded("sonsDaughters",S.sd,h.sonsDaughters,S.b_son,REF.q411);
      step(S.r_hajb_sd,S.d_hajb_sd_son,REF.q411);}
    else if(h.sonsSons){/* residuary with son's sons */}
    else if(h.daughters>=2){
      excluded("sonsDaughters",S.sd,h.sonsDaughters,S.b_2daughters,REF.q411);
      step(S.r_hajb_sd,S.d_hajb_sd_2d,REF.q411);}
    else if(h.daughters===1){
      add("sonsDaughters",S.sds_shared,h.sonsDaughters,F(1,6),S.sd_sixth,REF.q411);
      step(S.r_sd_sixth,S.d_sd_sixth,REF.q411);}
    else{const d=h.sonsDaughters===1?F(1,2):F(2,3);
      add("sonsDaughters",h.sonsDaughters===1?S.sd1:S.sds,h.sonsDaughters,d,
        h.sonsDaughters===1?S.sd_basis1:S.sd_basis2,REF.q411);
      step(S.r_sd_fixed,fmtS(S.d_sd_fixed,d),REF.q411);}}
  if(h.sonsSons&&h.sons){excluded("sonsSons",S.ss,h.sonsSons,S.b_son,REF.q411);
    step(S.r_hajb_ss,S.d_hajb_ss,REF.q411);}
  if(h.father){
    if(descendant){add("father",S.father,1,F(1,6),
        S.father_basis+(maleDescendant?"":S.father_basis_res),REF.q411);
      step(S.r_father_sixth,S.d_father_sixth,REF.q411);}
    else add("father",S.father,1,F(0),S.father_res,REF.residue);}
  const grandfatherActive=!!(h.paternalGrandfather&&!h.father);
  if(h.paternalGrandfather&&h.father){
    excluded("paternalGrandfather",S.grandfather,1,S.b_father,REF.fiqh);
    step(S.r_hajb_gf,S.d_hajb_gf,REF.fiqh);}
  else if(grandfatherActive){
    if(descendant){add("paternalGrandfather",S.grandfather,1,F(1,6),
        S.gf_basis+(maleDescendant?"":S.gf_basis_res),REF.fiqh);
      step(S.r_gf_sixth,S.d_gf_sixth,REF.fiqh);}
    else add("paternalGrandfather",S.grandfather,1,F(0),S.gf_res,REF.fiqh);}
  const patGmBlocker=h.father?S.b_father:(h.mother?S.b_mother:null);
  const matGmBlocker=h.mother?S.b_mother:null;
  const eligibleGms=[];
  if(h.paternalGrandmother&&!patGmBlocker)eligibleGms.push("paternalGrandmother");
  if(h.maternalGrandmother&&!matGmBlocker)eligibleGms.push("maternalGrandmother");
  const gmShare=eligibleGms.length?F(1,6).div(F(eligibleGms.length)):F(0);
  const gmBasis=eligibleGms.length>1?S.gm_shared:S.gm_sixth;
  if(h.paternalGrandmother){
    if(patGmBlocker)excluded("paternalGrandmother",S.pat_gm,1,patGmBlocker,REF.grandmother);
    else add("paternalGrandmother",S.pat_gm,1,gmShare,gmBasis,REF.grandmother);}
  if(h.maternalGrandmother){
    if(matGmBlocker)excluded("maternalGrandmother",S.mat_gm,1,matGmBlocker,REF.grandmother);
    else add("maternalGrandmother",S.mat_gm,1,gmShare,gmBasis,REF.grandmother);}
  if(eligibleGms.length)step(S.r_gms,fmtS(S.d_gms,gmShare),REF.grandmother);
  if((h.paternalGrandmother&&patGmBlocker)||(h.maternalGrandmother&&matGmBlocker))
    step(S.r_hajb_gms,S.d_hajb_gms,REF.grandmother);
  const fullBlocker=h.sons?S.b_son:(h.sonsSons?S.b_sonson:(h.father?S.b_father:
    (grandfatherActive?S.b_gf:null)));
  const maternalBlocker=descendant?S.b_desc:(h.father?S.b_father:
    (grandfatherActive?S.b_gf:null));
  const fullSistersMaa=!!(h.fullSisters&&femaleDescendant&&!fullBlocker&&!h.fullBrothers);
  const paternalBlocker=fullBlocker||(h.fullBrothers?S.b_fullbro:
    (fullSistersMaa?S.b_full_maa:null));
  if((h.fullBrothers||h.fullSisters)&&fullBlocker){
    excluded("fullBrothers",S.fb,h.fullBrothers,fullBlocker,REF.q4176);
    excluded("fullSisters",S.fs,h.fullSisters,fullBlocker,REF.q4176);
    step(S.r_hajb_full,fmtS(S.d_hajb_full,fullBlocker),REF.q4176);}
  if(h.maternalBrothers||h.maternalSisters){
    if(maternalBlocker){
      excluded("maternalBrothers",S.mb,h.maternalBrothers,maternalBlocker,REF.q412);
      excluded("maternalSisters",S.ms,h.maternalSisters,maternalBlocker,REF.q412);
      step(S.r_hajb_mat,fmtS(S.d_hajb_mat,maternalBlocker),REF.q412);}
    else{const n=h.maternalBrothers+h.maternalSisters, tm=n===1?F(1,6):F(1,3);
      add("maternalBrothers",S.mb,h.maternalBrothers,tm.mul(F(h.maternalBrothers,n)),S.mat_basis,REF.q412);
      add("maternalSisters",S.ms,h.maternalSisters,tm.mul(F(h.maternalSisters,n)),S.mat_basis,REF.q412);
      step(S.r_mat,fmtS(S.d_mat,tm),REF.q412);}}
  if(h.fullSisters&&!fullBlocker&&!h.fullBrothers&&!femaleDescendant){
    const s=h.fullSisters===1?F(1,2):F(2,3);
    add("fullSisters",h.fullSisters===1?S.fs1:S.fs_shared,h.fullSisters,s,
      h.fullSisters===1?S.fs_basis1:S.fs_basis2,REF.q4176);
    step(S.r_fs,fmtS(S.d_fs,s),REF.q4176);}
  if(h.paternalBrothers||h.paternalSisters){
    if(paternalBlocker){
      excluded("paternalBrothers",S.pb,h.paternalBrothers,paternalBlocker,REF.q4176);
      excluded("paternalSisters",S.ps,h.paternalSisters,paternalBlocker,REF.q4176);
      step(S.r_hajb_pat,fmtS(S.d_hajb_pat,paternalBlocker),REF.q4176);}
    else if(h.paternalSisters&&!h.paternalBrothers&&!femaleDescendant){
      if(h.fullSisters===0){
        const s=h.paternalSisters===1?F(1,2):F(2,3);
        add("paternalSisters",h.paternalSisters===1?S.ps1:S.ps_shared,h.paternalSisters,s,
          h.paternalSisters===1?S.ps_basis1:S.ps_basis2,REF.q4176);
        step(S.r_ps,fmtS(S.d_ps,s),REF.q4176);}
      else if(h.fullSisters===1){
        add("paternalSisters",S.ps_shared2,h.paternalSisters,F(1,6),S.ps_sixth,REF.q4176);
        step(S.r_ps_sixth,S.d_ps_sixth,REF.q4176);}
      else{
        excluded("paternalSisters",S.ps,h.paternalSisters,S.b_2fullsisters,REF.q4176);
        step(S.r_hajb_ps,S.d_hajb_ps,REF.q4176);}}}
  const arhamClasses=[
    [["daughtersSons",S.ar_ds,h.daughtersSons,2],["daughtersDaughters",S.ar_dd,h.daughtersDaughters,1]],
    [["maternalGrandfather",S.ar_mgf,h.maternalGrandfather?1:0,1]],
    [["sistersSons",S.ar_ss,h.sistersSons,2],["sistersDaughters",S.ar_sd,h.sistersDaughters,1]],
    [["paternalAunts",S.ar_pa,h.paternalAunts,1],["maternalUncles",S.ar_mu,h.maternalUncles,2],
     ["maternalAunts",S.ar_ma,h.maternalAunts,1]]];
  const arhamPresent=arhamClasses.some(cls=>cls.some(x=>x[2]));
  const primaryNonSpouse=!!(h.father||h.mother||h.paternalGrandfather||h.paternalGrandmother
    ||h.maternalGrandmother||descendant||siblings);
  let arhamEligible=[];
  if(arhamPresent){
    if(primaryNonSpouse){
      arhamClasses.flat().forEach(([key,label,count])=>{
        if(count)add(key,label,count,F(0),"",REF.arham,"excluded",S.ar_excl_primary);});
      step(S.r_hajb_arham,S.d_hajb_arham,REF.arham);
    }else{
      const nearest=arhamClasses.findIndex(cls=>cls.some(x=>x[2]));
      arhamClasses.forEach((cls,i)=>cls.forEach(([key,label,count,weight])=>{
        if(!count)return;
        if(i===nearest){arhamEligible.push([key,label,count,weight]);
          add(key,label,count,F(0),S.ar_basis,REF.arham);}
        else add(key,label,count,F(0),"",REF.arham,"excluded",S.ar_excl_nearer);}));
      warnings.push(S.ar_warn);
      step(S.r_arham_class,fmtS(S.d_arham_class,nearest+1),REF.arham);
    }
  }
  let fixedTotal=F(0); for(const k in shares) fixedTotal=fixedTotal.add(shares[k].group);
  step(S.r_fixed_total,fmtS(S.d_fixed_total,fixedTotal),S.fixed_total_ref);
  const residue=F(1).sub(fixedTotal); let residuary=[];
  if(h.sons){residuary=[["sons",S.sons,h.sons,2]];
    if(h.daughters)residuary.push(["daughters",S.daughters_res,h.daughters,1]);
    step(S.r_as_sons,S.d_as_sons,REF.q411+"; "+REF.residue);}
  else if(h.sonsSons){residuary=[["sonsSons",S.ss,h.sonsSons,2]];
    if(h.sonsDaughters)residuary.push(["sonsDaughters",S.sd,h.sonsDaughters,1]);
    step(S.r_as_ss,S.d_as_ss,REF.q411+"; "+REF.residue);}
  else if(h.father){residuary=[["father",S.father,1,1]];
    step(S.r_as_father,S.d_as_father,REF.residue);}
  else if(grandfatherActive){residuary=[["paternalGrandfather",S.grandfather,1,1]];
    step(S.r_as_gf,S.d_as_gf,REF.fiqh);}
  else if(h.fullBrothers){residuary=[["fullBrothers",S.fb,h.fullBrothers,2]];
    if(h.fullSisters)residuary.push(["fullSisters",S.fs,h.fullSisters,1]);
    step(S.r_as_fb,S.d_as_fb,REF.q4176+"; "+REF.residue);}
  else if(fullSistersMaa){residuary=[["fullSisters",S.fs,h.fullSisters,1]];
    step(S.r_as_maa,S.d_as_maa,S.maa_ref);}
  else if(h.paternalBrothers){residuary=[["paternalBrothers",S.pb,h.paternalBrothers,2]];
    if(h.paternalSisters)residuary.push(["paternalSisters",S.ps,h.paternalSisters,1]);
    step(S.r_as_pb,S.d_as_pb,REF.q4176+"; "+REF.residue);}
  else if(h.paternalSisters&&femaleDescendant&&!h.fullSisters){
    residuary=[["paternalSisters",S.ps,h.paternalSisters,1]];
    step(S.r_as_ps_maa,S.d_as_ps_maa,S.ps_maa_ref);}
  let unallocated=F(0);
  if(fixedTotal.cmp(F(1))>0){adjustments.push(S.adj_awl);
    for(const k in shares) if(shares[k].status==="eligible"){
      shares[k].group=shares[k].group.div(fixedTotal);
      shares[k].basis+=fmtS(S.awl_basis,fixedTotal);}
    for(const [key,label,count] of residuary) if(!shares[key])
      add(key,label,count,F(0),S.awl_res_basis,REF.residue,"eligible",S.awl_res_reason);
    step(S.r_awl,fmtS(S.d_awl,fixedTotal),REF.fiqh);}
  else if(residue.cmp(F(0))===0&&residuary.length){
    for(const [key,label,count] of residuary) if(!shares[key])
      add(key,label,count,F(0),S.zero_basis,REF.residue,"eligible",S.zero_reason);
    step(S.r_zero,S.d_zero,REF.residue);}
  else if(residue.cmp(F(0))>0&&residuary.length){
    const tw=residuary.reduce((a,r)=>a+r[3]*r[2],0);
    for(const [key,label,count,weight] of residuary){
      const portion=residue.mul(F(weight*count,tw));
      if(shares[key]){shares[key].group=shares[key].group.add(portion);
        shares[key].basis+=fmtS(S.plus_residue,portion);}
      else add(key,label,count,portion,
        residuary.length>1?S.residue_basis_21:S.residue_basis,
        ["sons","daughters","sonsSons","sonsDaughters"].includes(key)?REF.q411:REF.residue);}
    step(S.r_res_alloc,fmtS(S.d_res_alloc,residue),REF.residue);}
  else if(residue.cmp(F(0))>0&&arhamEligible.length){
    const tw=arhamEligible.reduce((a,r)=>a+r[3]*r[2],0);
    arhamEligible.forEach(([key,label,count,weight])=>{
      shares[key].group=residue.mul(F(weight*count,tw));});
    adjustments.push(S.adj_arham);
    step(S.r_arham_alloc,fmtS(S.d_arham_alloc,residue),REF.arham);}
  else if(residue.cmp(F(0))>0){
    const keys=Object.keys(shares).filter(k=>shares[k].status==="eligible"
      &&k!=="husband"&&k!=="wives"&&shares[k].group.cmp(F(0))>0);
    if(keys.length){adjustments.push(S.adj_radd);
      let base=F(0); keys.forEach(k=>base=base.add(shares[k].group));
      keys.forEach(k=>{const extra=residue.mul(shares[k].group).div(base);
        shares[k].group=shares[k].group.add(extra);
        shares[k].basis+=fmtS(S.radd_basis,extra);});
      step(S.r_radd,fmtS(S.d_radd,residue),REF.fiqh);}
    else{unallocated=residue;
      warnings.push(fmtS(S.warn_unalloc,residue));
      step(S.r_unalloc,fmtS(S.d_unalloc,residue),REF.fiqh);}}
  let distributable=1, breakdown=null;
  if(estate){
    const gross=estate.cash+estate.bank+estate.land+estate.residential+estate.commercial+estate.gold+estate.other;
    let after=gross-estate.funeral-estate.debts-(estate.mahr||0);
    if(after<0){warnings.push(S.warn_estate);after=0;}
    const cap=after/3; let applied=estate.bequest;
    if(applied>cap){applied=cap;
      warnings.push(fmtS(S.warn_bequest,Math.round(cap).toLocaleString()));}
    distributable=after-applied;
    breakdown={gross,funeral:estate.funeral,debts:estate.debts+(estate.mahr||0),mahr:estate.mahr||0,bequestApplied:applied,distributable};
    step(S.r_estate,S.d_estate_mahr,REF.q411+"; "+REF.q412);
  }
  const order=["husband","wives","father","mother","paternalGrandfather",
    "paternalGrandmother","maternalGrandmother","sons","daughters","sonsSons",
    "sonsDaughters","fullBrothers","fullSisters","paternalBrothers","paternalSisters",
    "maternalBrothers","maternalSisters","daughtersSons","daughtersDaughters",
    "maternalGrandfather","sistersSons","sistersDaughters","paternalAunts",
    "maternalUncles","maternalAunts"];
  const list=order.filter(k=>shares[k]).map(k=>{const s=shares[k];s.each=s.group.div(F(s.count));return s;});
  let total=F(0); list.forEach(s=>total=total.add(s.group));
  step(S.r_verify,fmtS(S.d_verify,total,unallocated),S.verify_ref);
  return {shares:list,trace,warnings,adjustments,unallocated,distributable,breakdown};
}

// --- Intelligence layer (mirrors miraas/intelligence.py) ---
function namedCases(h,r){
  const cases=[], siblings=(h.fullBrothers||0)+(h.fullSisters||0)+(h.maternalBrothers||0)+(h.maternalSisters||0)+(h.paternalBrothers||0)+(h.paternalSisters||0);
  if(r.adjustments.includes("UMARIYYATAYN"))cases.push({name:"al-Umariyyatayn (al-Gharrawayn)",
    detail:"Spouse with both parents: mother takes one-third of the remainder after the spouse."});
  if(h.husband&&h.mother&&(h.maternalBrothers+h.maternalSisters)>=2&&h.fullBrothers)
    cases.push({name:"al-Mushtaraka (al-Himariyyah)",
      detail:"Fixed shares exhaust the estate. Hanafi: full brother receives nothing; Maliki/Shafi'i let him share the maternal third."});
  if(r.adjustments.includes("AWL"))cases.push({name:"AWL",
    detail:"Fixed shares exceeded the estate; every fixed share reduced in the same proportion."});
  if(r.adjustments.includes("RADD"))cases.push({name:"RADD",
    detail:"Surplus returned to fixed-share heirs except the spouse."});
  if(!(h.sons||h.daughters||h.sonsSons||h.sonsDaughters)&&!h.father&&!h.paternalGrandfather&&siblings)cases.push({name:"Kalala",
    detail:"No child and no father: siblings inherit under Qur'an 4:12 / 4:176."});
  if((h.daughters||h.sonsDaughters)&&h.fullSisters&&!h.sons&&!h.sonsSons&&!h.father&&!h.paternalGrandfather&&!h.fullBrothers)
    cases.push({name:"ASABAH-SISTERS-WITH-DAUGHTERS",detail:"Full sisters take the residue alongside daughters (Bukhari 6736)."});
  const ex=r.shares.filter(x=>x.status==="excluded");
  if(ex.length)cases.push({name:"Hajb (exclusion)",detail:ex.map(x=>`${x.label}: ${x.reason}`).join("; ")});
  return cases;
}
function smartQuestions(h,estate){
  const q=[],add=(question,why,severity="medium")=>q.push({question,why,severity});
  add("Confirm: no other relatives beyond the entered fields survive (e.g. son's daughter's children, paternal uncles)?",
    "Unmodelled relatives can change the result; dhawu al-arham entered above use a simplified distribution needing scholarly review.","high");
  add("Confirm: no disqualified heir (e.g. killed the deceased), no unborn/missing/adopted/step-child counted as a child?",
    "Impediments change eligibility; ticking them in the impediments check refuses the calculation.","high");
  if(h.fullBrothers||h.fullSisters)add("Are the brothers/sisters definitely full siblings (same father and mother)?",
    "Paternal half-siblings have their own fields and rules; maternal siblings share equally, not 2:1.","high");
  if(!h.husband&&!h.wives)add("Confirmed that no spouse survives, or is that information missing?",
    "A spouse takes 1/2, 1/4 or 1/8 first; missing is not confirmed absence.");
  if(!h.father&&!h.mother)add("Confirmed both parents predeceased, or unknown?",
    "A surviving parent always inherits and can exclude siblings.");
  if(h.wives>1)add("All wives married at death, and unpaid mahr included in debts?",
    "Mahr owed is a debt paid before shares.");
  if(estate&&estate.bequest>0)add("Is the bequest for a non-heir?",
    "A bequest to an heir needs the other heirs' consent after death.","high");
  if(estate&&(estate.cash+estate.bank+estate.land+estate.residential+estate.commercial+estate.gold+estate.other)>0
     &&!estate.debts&&!estate.funeral)
    add("Confirm there are really no debts or funeral expenses?","They are paid before any share.");
  if(h.daughters&&!h.sons)add("Confirm there is no son and no son's son?",
    "A son converts daughters to residuary 2:1 and excludes all siblings.");
  return q;
}
function sensitivity(h,base){
  const muts=[["Add one son",c=>c.sons++],["Add one daughter",c=>c.daughters++],
    ["Father survives",c=>c.father=true],["Father predeceases",c=>c.father=false],
    ["Mother survives",c=>c.mother=true],["Mother predeceases",c=>c.mother=false],
    ["Add one full brother",c=>c.fullBrothers++],["Add one full sister",c=>c.fullSisters++],
    ["Add one maternal sibling",c=>c.maternalBrothers++]];
  const baseMap={}; base.shares.forEach(s=>baseMap[s.key]=s.group);
  const out=[];
  for(const [label,mut] of muts){
    const c={...h}; mut(c);
    if(JSON.stringify(c)===JSON.stringify(h))continue;
    let alt; try{alt=calculateMiraas(c,null);}catch(e){continue;}
    const altMap={}; alt.shares.forEach(s=>altMap[s.key]=s.group);
    const keys=new Set([...Object.keys(baseMap),...Object.keys(altMap)]);
    let impact=F(0),biggest=null,bigDiff=F(0);
    keys.forEach(k=>{const d=(altMap[k]||F(0)).sub(baseMap[k]||F(0));
      const ad=d.cmp(F(0))<0?F(0).sub(d):d; impact=impact.add(ad);
      if(ad.cmp(bigDiff)>0){bigDiff=ad;biggest=k;}});
    impact=impact.div(F(2));
    if(impact.cmp(F(0))>0)out.push({change:label,impact:impact.toString(),
      points:Math.round(impact.toNumber()*10000)/100,biggest,
      from:(baseMap[biggest]||F(0)).toString(),to:(altMap[biggest]||F(0)).toString()});
  }
  return out.sort((a,b)=>b.points-a.points).slice(0,5);
}
function plainSummary(r){
  const el=r.shares.filter(s=>s.status==="eligible"&&s.group.cmp(F(0))>0);
  const ex=r.shares.filter(s=>s.status==="excluded");
  let en=el.map(s=>`${s.label} receives ${s.each} each (${(s.each.toNumber()*100).toFixed(1)}%).`).join(" ");
  let ur=el.map(s=>`${s.label} receives ${s.each} each (${(s.each.toNumber()*100).toFixed(1)}%).`).join(" ");
  if(ex.length){en+=" Excluded: "+ex.map(s=>s.label).join(", ")+".";
    ur+=" Excluded: "+ex.map(s=>s.label).join(", ")+".";}
  if(r.adjustments.length){en+=` Adjustment applied: ${r.adjustments.join(", ")}.`;
    ur+=` Adjustment applied: ${r.adjustments.join(", ")}.`;}
  return {english:en,romanUrdu:ur};
}
function analyzeIntelligence(h,estate,r){
  const alerts=[];
  if(r.unallocated.cmp(F(0))>0)alerts.push(`Unallocated surplus ${r.unallocated}: scholarly review required.`);
  const zero=r.shares.filter(s=>s.status==="eligible"&&s.group.cmp(F(0))===0);
  if(zero.length)alerts.push(`Eligible but receives nothing (fixed shares exhaust the estate): ${zero.map(s=>s.label).join(", ")}. Expect dispute; show the derivation.`);
  return {namedCases:namedCases(h,r),questions:smartQuestions(h,estate),
    alerts,sensitivity:sensitivity(h,r),summary:plainSummary(r)};
}


// --- Munasakhat (two successive deaths, simplified; mirrors miraas/munasakhat.py) ---
function munasakhatMiraas(firstHeirs,deceasedKey,secondHeirs,estate){
  const UR=typeof document!=="undefined"&&document.documentElement.lang==="ur";
  const L=(en,ur)=>UR?ur:en;
  const first=calculateMiraas(firstHeirs,estate||null);
  const deceased=first.shares.find(s=>s.key===deceasedKey);
  if(!deceased)throw new Error(L(
    `Munasakhat refused: '${deceasedKey}' is not among the first distribution's heirs.`,
    `مناسخہ روک دیا گیا: یہ وارث پہلی تقسیم میں نہیں ہے۔`));
  if(deceased.status==="excluded"||deceased.each.cmp(F(0))===0)throw new Error(L(
    `Munasakhat refused: ${deceased.label} receives nothing in the first distribution (${deceased.reason||deceased.basis}), so there is no share to redistribute.`,
    `مناسخہ روک دیا گیا: ${deceased.label} کو پہلی تقسیم میں کچھ نہیں ملتا، اس لیے دوبارہ تقسیم کے لیے حصہ نہیں۔`));
  const share=deceased.each; // ONE person's share, even if count > 1
  const second=calculateMiraas(secondHeirs,null);
  const finalShares=[];
  for(const s of first.shares){
    if(s.key===deceasedKey){
      if(s.count>1){const g=s.group.sub(share);
        finalShares.push({...s,count:s.count-1,group:g,each:g.div(F(s.count-1)),
          basis:s.basis+L(" (one member deceased; share redistributed below)",
                          " (ایک فرد وفات پا گیا؛ حصہ نیچے دوبارہ تقسیم)")} );}
      continue;}
    finalShares.push(s);}
  for(const s of second.shares){
    const g=s.group.mul(share);
    finalShares.push({...s,key:"second:"+s.key,
      label:L("Second death, ","دوسری وفات، ")+s.label,
      group:g,each:g.div(F(s.count)),
      basis:`${s.group} `+L(`of ${deceased.label}'s ${share} share. `,
                            `${deceased.label} کے ${share} حصے میں سے۔ `)+s.basis});}
  const unallocated=first.unallocated.add(share.mul(second.unallocated));
  const warnings=[...first.warnings,...second.warnings,
    L("Simplified Munasakhat: one second death only; no funeral costs, debts or wasiyyat at the second stage. Scholarly review required.",
      "سادہ مناسخہ: صرف ایک دوسری وفات؛ دوسرے مرحلے میں تکفین، قرض یا وصیت شامل نہیں۔ عالم کی جانچ ضروری ہے۔")];
  if(first.unallocated.cmp(F(0))>0||second.unallocated.cmp(F(0))>0)
    warnings.push(L("Unallocated surplus carried through proportionally; its destination needs qualified scholarly review.",
                    "غیر تقسیم شدہ اضافی تناسب سے آگے منتقل؛ اس کا فیصلہ عالم کی جانچ سے ہوگا۔"));
  let total=F(0);finalShares.forEach(s=>total=total.add(s.group));
  if(total.add(unallocated).cmp(F(1))!==0)throw new Error("munasakhat constraint violated");
  return {first,second,deceasedKey,deceasedLabel:deceased.label,
          deceasedShare:share,finalShares,unallocated,warnings};
}

// ENGINE-END

