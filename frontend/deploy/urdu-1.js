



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
const REF={q411:"قرآن 4:11",q412:"قرآن 4:12",q4176:"قرآن 4:176",
  residue:"صحیح بخاری 6732؛ صحیح مسلم 1615",
  grandmother:"کلاسیکی حنفی فرائض، دادی/نانی کے چھٹے حصے کی حدیث کی بنیاد پر؛ فقہی اصول، براہِ راست آیت نہیں",
  fiqh:"کلاسیکی حنفی فرائض؛ فقہی اصول، براہِ راست آیت نہیں",
  arham:"قرآن 8:75؛ کلاسیکی حنفی فرائض، ذوو الارحام (سادہ طبقاتی تقسیم؛ فقہی اصول)"};


function calculateMiraas(hIn, estate){
  const h=Object.assign({husband:false,wives:0,father:false,mother:false,sons:0,daughters:0,
    fullBrothers:0,fullSisters:0,maternalBrothers:0,maternalSisters:0,
    paternalGrandfather:false,paternalGrandmother:false,maternalGrandmother:false,
    sonsSons:0,sonsDaughters:0,paternalBrothers:0,paternalSisters:0,daughtersSons:0,daughtersDaughters:0,maternalGrandfather:false,sistersSons:0,sistersDaughters:0,paternalAunts:0,maternalUncles:0,maternalAunts:0,heirKilledDeceased:false,heirReligionDiffers:false,adoptedStepChildCounted:false,unbornOrMissingHeir:false,otherRelatives:false},hIn);
  const S={"err_contra": "تضاد: مرحوم کے شوہر اور بیویاں دونوں نہیں ہو سکتے۔", "err_wives": "چار سے زیادہ بیویاں اس نظام سے باہر ہیں؛ عالم سے رجوع کریں۔", "err_other": "دیگر رشتہ دار (مثلاً پوتی کی اولاد، چچا، یا مناسخہ کا مسئلہ) موجود ہیں جو اس نظام سے باہر ہیں۔ حساب روک دیا گیا؛ مناسخہ کے لیے عالم کا حساب ضروری ہے۔", "err_none": "کوئی وارث درج نہیں۔ نامعلوم ہونا، نہ ہونے کے برابر نہیں۔", "facts_rule": "حقائق", "facts_ref": "تصدیق شدہ خاندانی معلومات", "husband": "شوہر", "wives1": "بیوی", "wives": "بیویاں (برابر تقسیم)", "husb_basis_d": "اولاد کے ساتھ 1/4", "husb_basis": "اولاد کے بغیر 1/2", "wives_basis_d": "1/8 مشترکہ بیویوں میں", "wives_basis": "1/4 مشترکہ بیویوں میں", "r_spouse_h": "شوہر کا حصہ", "r_spouse_w": "بیویوں کا حصہ", "d_spouse_h": "شوہر کا مقررہ حصہ = {x}۔", "d_spouse_w": "بیویوں کا مجموعی حصہ = {x}، برابر تقسیم۔", "mother": "والدہ", "r_mother_red": "والدہ کا کم حصہ", "r_umari": "عمریتین", "r_mother_whole": "والدہ کا پورا تہائی", "r_mother_third": "والدہ کا تہائی", "mother_red_d": "1/6: اولاد موجود ہے", "mother_red_s": "1/6: دو یا زیادہ بہن بھائی والدہ کا حصہ کم کرتے ہیں", "d_mother_red": "والدہ = 1/6 (حجبِ نقصان)۔", "mother_umari": "شریکِ حیات کے بعد باقی کا 1/3 (عمریتین)", "d_umari": "والدہ = 1/3 × (1 - {x}) = {y}۔", "umari_ref": "؛ فیصلہ عمر بن خطابؓ، حنفی مسلک کے مطابق", "adj_umari": "عمریتین", "mother_whole": "پورے ترکہ کا 1/3، شریکِ حیات اور دادا کے ساتھ (امام ابو حنیفہ / امام محمد کا قول؛ عمریتین نہیں)", "d_mother_whole": "والدہ = پورے ترکہ کا 1/3 (دادا موجود، والد نہیں)۔", "mother_third": "1/3: نہ اولاد، نہ دو بہن بھائی", "d_mother_third": "والدہ = 1/3۔", "daughter1": "بیٹی", "daughters": "بیٹیاں (برابر تقسیم)", "daughter_basis": "ایک بیٹی کے لیے 1/2، بیٹا نہیں", "daughters_basis": "دو یا زیادہ بیٹیوں میں 2/3 مشترکہ، بیٹا نہیں", "r_daughters": "بیٹیوں کا مقررہ حصہ", "d_daughters": "بیٹیوں کا مجموعی حصہ = {x}۔", "sd": "پوتی/پوتیاں", "sd1": "پوتی", "sds": "پوتیاں (برابر تقسیم)", "sds_shared": "پوتی/پوتیاں (برابر تقسیم)", "r_hajb_sd": "حجب: پوتیاں", "d_hajb_sd_son": "پوتیاں بیٹے کی وجہ سے محروم۔", "d_hajb_sd_2d": "پوتیاں محروم: بیٹیاں پورا 2/3 لے چکی ہیں۔", "sd_sixth": "1/6 مشترکہ، ایک بیٹی کے ساتھ 2/3 مکمل", "r_sd_sixth": "پوتیوں کا چھٹا حصہ", "d_sd_sixth": "پوتیوں کا مجموعی حصہ = 1/6، ایک بیٹی کے ساتھ 2/3 مکمل۔", "sd_basis1": "ایک پوتی کے لیے 1/2، نہ بیٹا نہ بیٹی", "sd_basis2": "دو یا زیادہ پوتیوں میں 2/3 مشترکہ، نہ بیٹا نہ بیٹی", "r_sd_fixed": "پوتیوں کا مقررہ حصہ", "d_sd_fixed": "پوتیوں کا مجموعی حصہ = {x}۔", "ss": "پوتا/پوتے", "r_hajb_ss": "حجب: پوتے", "d_hajb_ss": "پوتے بیٹے کی وجہ سے محروم۔", "father": "والد", "father_basis": "اولاد کے ساتھ 1/6", "father_basis_res": "؛ باقی بھی لیتا ہے (صرف بیٹیاں/پوتیاں)", "r_father_sixth": "والد کا چھٹا حصہ", "d_father_sixth": "والد کا مقررہ حصہ = 1/6۔", "father_res": "عصبہ: اولاد نہیں", "grandfather": "دادا", "r_hajb_gf": "حجب: دادا", "d_hajb_gf": "دادا والد کی وجہ سے محروم۔", "gf_basis": "اولاد کے ساتھ 1/6 (دادا والد کی جگہ، امام ابو حنیفہ کا قول)", "gf_basis_res": "؛ باقی بھی لیتا ہے (صرف بیٹیاں/پوتیاں)", "r_gf_sixth": "دادا کا چھٹا حصہ", "d_gf_sixth": "دادا کا مقررہ حصہ = 1/6۔", "gf_res": "عصبہ، والد کی جگہ (امام ابو حنیفہ کا قول)", "pat_gm": "دادی", "mat_gm": "نانی", "gm_shared": "دادی/نانی کا چھٹا حصہ، اہل دادی نانی میں برابر تقسیم", "gm_sixth": "دادی/نانی کا چھٹا حصہ (1/6)", "r_gms": "دادی نانی کا چھٹا حصہ", "d_gms": "اہل دادی نانی مل کر 1/6 لیتی ہیں ({x} ہر ایک)۔", "r_hajb_gms": "حجب: دادی نانی", "d_hajb_gms": "محروم دادی/نانی قریبی والدین کی وجہ سے رکی۔", "b_son": "بیٹا", "b_sonson": "پوتا", "b_father": "والد", "b_gf": "دادا", "b_desc": "اولاد", "b_fullbro": "حقیقی بھائی", "b_full_maa": "حقیقی بہن/بہنیں بطور عصبہ مع الغیر", "b_2daughters": "دو یا زیادہ بیٹیاں (2/3 مکمل)", "b_2fullsisters": "دو یا زیادہ حقیقی بہنیں (2/3 مکمل)", "b_mother": "والدہ", "excluded_reason": "محروم (حجب) بوجہ {x}۔", "fb": "حقیقی بھائی", "fs": "حقیقی بہن/بہنیں", "fs1": "حقیقی بہن", "fs_shared": "حقیقی بہنیں (برابر تقسیم)", "r_hajb_full": "حجب: حقیقی بہن بھائی", "d_hajb_full": "حقیقی بہن بھائی محروم بوجہ {x}۔", "mb": "ماں شریک بھائی", "ms": "ماں شریک بہن", "r_hajb_mat": "حجب: ماں شریک", "d_hajb_mat": "ماں شریک بہن بھائی محروم بوجہ {x}۔", "mat_basis": "ماں شریک بہن بھائی برابر تقسیم، مرد عورت یکساں", "r_mat": "ماں شریک کا مقررہ حصہ", "d_mat": "ماں شریک بہن بھائیوں کا مجموعی حصہ = {x}، برابر تقسیم۔", "fs_basis1": "ایک حقیقی بہن کے لیے 1/2", "fs_basis2": "دو یا زیادہ حقیقی بہنوں میں 2/3 مشترکہ", "r_fs": "حقیقی بہنوں کا مقررہ حصہ", "d_fs": "حقیقی بہنوں کا مجموعی حصہ = {x}۔", "pb": "باپ شریک بھائی", "ps": "باپ شریک بہن/بہنیں", "ps1": "باپ شریک بہن", "ps_shared": "باپ شریک بہنیں (برابر تقسیم)", "ps_shared2": "باپ شریک بہن/بہنیں (برابر تقسیم)", "r_hajb_pat": "حجب: باپ شریک بہن بھائی", "d_hajb_pat": "باپ شریک بہن بھائی محروم بوجہ {x}۔", "ps_basis1": "ایک باپ شریک بہن کے لیے 1/2، حقیقی بہن نہیں", "ps_basis2": "دو یا زیادہ باپ شریک بہنوں میں 2/3 مشترکہ، حقیقی بہن نہیں", "r_ps": "باپ شریک بہنوں کا مقررہ حصہ", "d_ps": "باپ شریک بہنوں کا مجموعی حصہ = {x}۔", "ps_sixth": "1/6 مشترکہ، ایک حقیقی بہن کے ساتھ 2/3 مکمل", "r_ps_sixth": "باپ شریک بہنوں کا چھٹا حصہ", "d_ps_sixth": "باپ شریک بہنوں کا مجموعی حصہ = 1/6، ایک حقیقی بہن کے ساتھ 2/3 مکمل۔", "r_hajb_ps": "حجب: باپ شریک بہنیں", "d_hajb_ps": "باپ شریک بہنیں محروم: حقیقی بہنیں پورا 2/3 لے چکی ہیں۔", "r_fixed_total": "مقررہ حصوں کا مجموعہ", "d_fixed_total": "مقررہ حصوں کا مجموعہ = {x}۔", "fixed_total_ref": "جانچ: حصوں کا مجموعہ 1 ہونا چاہیے", "sons": "بیٹا/بیٹے", "daughters_res": "بیٹی/بیٹیاں", "r_as_sons": "عصبہ: بیٹے", "d_as_sons": "بیٹے عصبہ ہیں؛ بیٹیاں ان کے ساتھ شریک، مرد:عورت = 2:1۔", "r_as_ss": "عصبہ: پوتے", "d_as_ss": "پوتے بیٹوں کی طرح عصبہ ہیں؛ پوتیاں 2:1 میں شریک۔", "r_as_father": "عصبہ: والد", "d_as_father": "والد باقی لیتا ہے (صرف بیٹیاں/پوتیاں ہوں تو پہلے 1/6)۔", "r_as_gf": "عصبہ: دادا", "d_as_gf": "دادا والد کی جگہ باقی لیتا ہے (صرف بیٹیاں/پوتیاں ہوں تو پہلے 1/6)۔", "r_as_fb": "عصبہ: حقیقی بھائی", "d_as_fb": "حقیقی بھائی عصبہ ہیں؛ حقیقی بہنیں 2:1 میں شریک۔", "r_as_maa": "عصبہ مع الغیر", "d_as_maa": "حقیقی بہنیں بیٹیوں/پوتیوں کے ساتھ باقی لیتی ہیں (عصبہ مع الغیر)۔", "maa_ref": "صحیح بخاری 6736 (فیصلہ ابن مسعودؓ)", "r_as_pb": "عصبہ: باپ شریک بھائی", "d_as_pb": "باپ شریک بھائی عصبہ ہیں؛ باپ شریک بہنیں 2:1 میں شریک۔", "r_as_ps_maa": "عصبہ مع الغیر: باپ شریک بہنیں", "d_as_ps_maa": "باپ شریک بہنیں بیٹیوں/پوتیوں کے ساتھ باقی لیتی ہیں (عصبہ مع الغیر)۔", "ps_maa_ref": "صحیح بخاری 6736 (فیصلہ ابن مسعودؓ)، حنفی فرائض میں قیاساً", "adj_awl": "عول", "adj_radd": "رد", "awl_basis": "؛ عول سے کم ہوا (اصل {x})", "awl_res_basis": "عصبہ، مگر عول کے بعد کچھ باقی نہیں", "awl_res_reason": "عول کے بعد کچھ باقی نہیں۔", "r_awl": "عول", "d_awl": "مقررہ حصے {x} ترکہ سے بڑھ گئے؛ ہر مقررہ حصہ تقسیم ہوا {x}۔", "zero_basis": "عصبہ، مگر مقررہ حصے پورا ترکہ ختم کر دیتے ہیں", "zero_reason": "مقررہ حصوں کے بعد کچھ باقی نہیں۔", "r_zero": "باقی صفر", "d_zero": "مقررہ حصے پورا ترکہ ختم کر دیتے ہیں؛ عصبہ کو کچھ نہیں ملتا۔", "residue_basis_21": "باقی، مرد:عورت = 2:1", "residue_basis": "باقی (عصبہ)", "r_res_alloc": "باقی کی تقسیم", "d_res_alloc": "باقی {x} عصبہ ورثا کو دیا گیا۔", "radd_basis": "؛ رد سے اضافی واپس (+{x})", "r_radd": "رد", "d_radd": "اضافی {x} شریکِ حیات کے سوا مقررہ ورثا کو تناسب سے واپس۔", "warn_unalloc": "اضافی {x} صرف شریکِ حیات کے ساتھ باقی ہے۔ اس کا فیصلہ اختلافی ہے؛ عالم کی جانچ کے لیے غیر تقسیم شدہ چھوڑا گیا۔", "r_unalloc": "غیر تقسیم شدہ", "d_unalloc": "اضافی {x} عالم کی جانچ کے لیے غیر تقسیم شدہ چھوڑا گیا۔", "warn_estate": "تکفین اور قرض ترکہ سے زیادہ ہیں؛ ورثا کے لیے کچھ باقی نہیں۔", "warn_bequest": "وصیت تکفین اور قرض کے بعد ترکہ کے ایک تہائی سے زیادہ ہے؛ حد مقرر: {x}۔ اضافی کے لیے ورثا کی رضامندی چاہیے۔", "r_estate": "ترکہ کی ترتیب", "d_estate": "تکفین، پھر قرض، پھر وصیت (زیادہ سے زیادہ ایک تہائی)، پھر ورثا۔", "r_verify": "تصدیق", "d_verify": "کل تقسیم {x} + غیر تقسیم شدہ {y} = 1۔ شرط پوری۔", "verify_ref": "درست کسری حساب", "plus_residue": " + باقی {x}", "err_imp_killed": "کسی وارث نے مرحوم کو قتل کیا: قاتل وارث کی اہلیت ختم/مختلف فیہ ہے اور پوری تقسیم بدل جاتی ہے۔ حساب روک دیا گیا؛ عالم/قانونی مشیر سے رجوع کریں۔", "err_imp_religion": "کسی وارث کا مذہب مرحوم سے مختلف ہے: کلاسیکی اصولوں اور قانون کے تحت اہلیت بدل جاتی ہے۔ حساب روک دیا گیا؛ عالم/قانونی مشیر سے رجوع کریں۔", "err_imp_adopted": "گود لیا/سوتیلا بچہ اولاد میں شمار کیا گیا ہے: حنفی فرائض میں گود لیا/سوتیلا بچہ حقیقی اولاد کی طرح وارث نہیں ہوتا۔ حساب روک دیا گیا؛ عالم/قانونی مشیر سے رجوع کریں۔", "err_imp_unborn": "غیر پیدائشی یا لاپتہ وارث موجود ہو سکتا ہے: حصے محفوظ رکھنے ہوں گے، ابھی حتمی تقسیم نہیں ہو سکتی۔ حساب روک دیا گیا؛ عالم/قانونی مشیر سے رجوع کریں۔", "ar_ds": "نواسے", "ar_dd": "نواسیاں", "ar_mgf": "نانا", "ar_ss": "بھانجے", "ar_sd": "بھانجیاں", "ar_pa": "پھوپھیاں", "ar_mu": "ماموں", "ar_ma": "خالائیں", "ar_basis": "ذوو الارحام (قریب ترین طبقہ؛ سادہ حنفی تقسیم، مرد:عورت = 2:1)", "ar_excl_primary": "محروم: مقررہ حصے والا یا عصبہ وارث زندہ ہے؛ ذوو الارحام صرف تب وارث ہوتے ہیں جب کوئی نہ ہو (سوائے شریکِ حیات)۔", "ar_excl_nearer": "محروم: قریب تر ذوو الارحام طبقہ زندہ ہے (طبقاتی ترتیب)۔", "ar_warn": "ذوو الارحام کی تقسیم سادہ رکھی گئی ہے (قریب ترین طبقہ، مرد:عورت = 2:1)۔ تفصیلی حنفی تنزیل/قرابت کے اختلافات کے لیے تقسیم سے پہلے عالم کی جانچ ضروری ہے۔", "r_hajb_arham": "حجب: ذوو الارحام", "d_hajb_arham": "ذوو الارحام محروم: مقررہ/عصبہ وارث موجود ہے۔", "r_arham_class": "ذوو الارحام طبقہ", "d_arham_class": "ذوو الارحام طبقہ {x} شریکِ حیات کے حصے کے بعد باقی لیتا ہے (سادہ تقسیم)۔", "r_arham_alloc": "ذوو الارحام تقسیم", "d_arham_alloc": "باقی {x} ذوو الارحام کو دیا گیا (سادہ تقسیم، مرد:عورت = 2:1)۔", "adj_arham": "ذوو الارحام (سادہ تقسیم)", "d_estate_mahr": "تکفین، پھر قرض (غیر ادا مہر سمیت)، پھر وصیت (زیادہ سے زیادہ ایک تہائی)، پھر ورثا۔"};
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
  if(r.adjustments.includes("عمریتین"))cases.push({name:"عمریتین (غراوین)",
    detail:"شریکِ حیات اور دونوں والدین: والدہ شریکِ حیات کے بعد باقی کا ایک تہائی لیتی ہے۔"});
  if(h.husband&&h.mother&&(h.maternalBrothers+h.maternalSisters)>=2&&h.fullBrothers)
    cases.push({name:"مشترکہ (حماریہ)",
      detail:"مقررہ حصے پورا ترکہ ختم کر دیتے ہیں۔ حنفی: حقیقی بھائی کو کچھ نہیں ملتا؛ مالکی/شافعی اسے ماں شریک تہائی میں شریک کرتے ہیں۔"});
  if(r.adjustments.includes("عول"))cases.push({name:"عول",
    detail:"مقررہ حصے ترکہ سے بڑھ گئے؛ ہر حصہ اسی تناسب سے کم ہوا۔"});
  if(r.adjustments.includes("رد"))cases.push({name:"رد",
    detail:"اضافی شریکِ حیات کے سوا مقررہ ورثا کو واپس۔"});
  if(!(h.sons||h.daughters||h.sonsSons||h.sonsDaughters)&&!h.father&&!h.paternalGrandfather&&siblings)cases.push({name:"کلالہ",
    detail:"نہ بچہ نہ والد: بہن بھائی قرآن 4:12 / 4:176 کے تحت وارث ہیں۔"});
  if((h.daughters||h.sonsDaughters)&&h.fullSisters&&!h.sons&&!h.sonsSons&&!h.father&&!h.paternalGrandfather&&!h.fullBrothers)
    cases.push({name:"عصبہ مع الغیر",detail:"حقیقی بہنیں بیٹیوں کے ساتھ باقی لیتی ہیں (بخاری 6736)۔"});
  const ex=r.shares.filter(x=>x.status==="excluded");
  if(ex.length)cases.push({name:"حجب (محرومی)",detail:ex.map(x=>`${x.label}: ${x.reason}`).join("; ")});
  return cases;
}
function smartQuestions(h,estate){
  const q=[],add=(question,why,severity="medium")=>q.push({question,why,severity});
  add("تصدیق کریں: درج خانوں کے علاوہ دیگر رشتہ دار زندہ تو نہیں (مثلاً پوتی کی اولاد، چچا)؟",
    "غیر شامل رشتہ دار نتیجہ بدل سکتے ہیں؛ اوپر درج ذوو الارحام سادہ تقسیم سے ہیں، عالم کی جانچ ضروری ہے۔","high");
  add("تصدیق کریں: کوئی محروم وارث (مثلاً قاتل)، غیر پیدائشی/لاپتہ/گود لیا بچہ شامل تو نہیں؟",
    "رکاوٹیں اہلیت بدل دیتی ہیں اور اس نظام میں شامل نہیں۔","high");
  if(h.fullBrothers||h.fullSisters)add("کیا بہن بھائی یقینی طور پر حقیقی ہیں (ایک ہی ماں باپ)؟",
    "باپ شریک کے اپنے خانے اور اصول ہیں؛ ماں شریک برابر لیتے ہیں، 2:1 نہیں۔","high");
  if(!h.husband&&!h.wives)add("شریکِ حیات کا نہ ہونا تصدیق شدہ ہے یا معلومات نامعلوم ہیں؟",
    "شریکِ حیات پہلے 1/2، 1/4 یا 1/8 لیتا ہے؛ نامعلوم ہونا نہ ہونے کے برابر نہیں۔");
  if(!h.father&&!h.mother)add("دونوں والدین کا پہلے وفات پانا تصدیق شدہ ہے یا نامعلوم؟",
    "A surviving parent always inherits and can exclude siblings.");
  if(h.wives>1)add("تمام بیویاں وفات کے وقت نکاح میں تھیں، اور غیر ادا مہر قرض میں شامل ہے؟",
    "واجب مہر قرض ہے، حصوں سے پہلے ادا ہوتا ہے۔");
  if(estate&&estate.bequest>0)add("کیا وصیت غیر وارث کے لیے ہے؟",
    "وارث کے حق میں وصیت کے لیے باقی ورثا کی رضامندی چاہیے۔","high");
  if(estate&&(estate.cash+estate.bank+estate.land+estate.residential+estate.commercial+estate.gold+estate.other)>0
     &&!estate.debts&&!estate.funeral)
    add("تصدیق کریں: واقعی کوئی قرض یا تکفین کا خرچ نہیں؟","یہ کسی بھی حصے سے پہلے ادا ہوتے ہیں۔");
  if(h.daughters&&!h.sons)add("تصدیق کریں: کوئی بیٹا یا پوتا نہیں؟",
    "A son converts daughters to residuary 2:1 and excludes all siblings.");
  return q;
}
function sensitivity(h,base){
  const muts=[["ایک بیٹا بڑھائیں",c=>c.sons++],["ایک بیٹی بڑھائیں",c=>c.daughters++],
    ["والد زندہ ہوں",c=>c.father=true],["والد پہلے وفات پا جائیں",c=>c.father=false],
    ["والدہ زندہ ہوں",c=>c.mother=true],["والدہ پہلے وفات پا جائیں",c=>c.mother=false],
    ["ایک حقیقی بھائی بڑھائیں",c=>c.fullBrothers++],["ایک حقیقی بہن بڑھائیں",c=>c.fullSisters++],
    ["ایک ماں شریک بہن/بھائی بڑھائیں",c=>c.maternalBrothers++]];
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
  let en=el.map(s=>`${s.label} کو ہر ایک کو ${s.each} حصہ ملے گا (${(s.each.toNumber()*100).toFixed(1)}%)۔`).join(" ");
  let ur=el.map(s=>`${s.label} کو ہر ایک کو ${s.each} حصہ ملے گا (${(s.each.toNumber()*100).toFixed(1)}%)۔`).join(" ");
  if(ex.length){en+=" محروم: "+ex.map(s=>s.label).join(", ")+".";
    ur+=" محروم: "+ex.map(s=>s.label).join(", ")+".";}
  if(r.adjustments.length){en+=` تبدیلی لاگو: ${r.adjustments.join("، ")}۔`;
    ur+=` تبدیلی لاگو: ${r.adjustments.join("، ")}۔`;}
  return {english:en,romanUrdu:ur};
}
function analyzeIntelligence(h,estate,r){
  const alerts=[];
  if(r.unallocated.cmp(F(0))>0)alerts.push(`غیر تقسیم شدہ اضافی ${r.unallocated}؛ عالم کی جانچ ضروری ہے۔`);
  const zero=r.shares.filter(s=>s.status==="eligible"&&s.group.cmp(F(0))===0);
  if(zero.length)alerts.push(`اہل ہے مگر کچھ نہیں ملتا (مقررہ حصے ترکہ ختم کر دیتے ہیں): ${zero.map(s=>s.label).join(", ")}۔ اختلاف متوقع ہے؛ وضاحت دکھائیں۔`);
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

