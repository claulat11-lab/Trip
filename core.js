/* Logika murni Trip HQ: tidak menyentuh halaman, supaya bisa dites lewat Node. */
export const KOL = ['itin', 'routes', 'exp', 'pay', 'cash', 'food', 'check', 'sos', 'days'];
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
export const tgl = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const hariIni = () => tgl(new Date());
export const keDate = s => { const [y, m, d] = String(s || '').split('-').map(Number); return y ? new Date(y, (m || 1) - 1, d || 1) : null; };
export const selisih = (a, b) => Math.round((keDate(a) - keDate(b)) / 864e5);
export const tambah = (s, n) => { const d = keDate(s); d.setDate(d.getDate() + n); return tgl(d); };
export const isTgl = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(keDate(s));
export const daftarHari = t => { const n = isTgl(t.start) && isTgl(t.end) ? selisih(t.end, t.start) : -1; return n < 0 ? [] : Array.from({ length: Math.min(n + 1, 120) }, (_, i) => tambah(t.start, i)); };

/* ---------- angka ---------- */
/* "1.500.000", "1500000", "12,50", "12.5", "250rb", "1,5jt" */
export function angka(v) {
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  let s = String(v ?? '').trim().toLowerCase(), k = 1;
  const m = s.match(/(rb|ribu|k|jt|juta|miliar|m)\s*$/);
  if (m) { k = { rb: 1e3, ribu: 1e3, k: 1e3, jt: 1e6, juta: 1e6, miliar: 1e9, m: 1e9 }[m[1]]; s = s.slice(0, m.index); }
  s = s.replace(/[^\d.,-]/g, '');
  if (!s) return 0;
  const t = s.lastIndexOf('.'), c = s.lastIndexOf(',');
  if (t >= 0 && c >= 0) s = t > c ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');
  else if (t >= 0 || c >= 0) {
    const p = t >= 0 ? '.' : ',', part = s.split(p);
    /* satu pemisah diikuti tepat 3 angka = pemisah ribuan, kecuali ada akhiran rb/jt */
    s = part.length > 2 || (part[1].length === 3 && k === 1 && part[0].replace('-', '') !== '0') ? part.join('') : part.join('.');
  }
  const n = Number(s) * k;
  return isFinite(n) ? n : 0;
}
const NOL = new Set(['IDR', 'VND', 'JPY', 'KRW', 'LAK', 'KHR', 'MMK', 'CLP', 'COP', 'UZS', 'IRR', 'LBP', 'HUF', 'ISK', 'TWD', 'PYG', 'UGX', 'TZS', 'RWF', 'XOF', 'XAF', 'XPF']);
export const desimal = c => NOL.has(c) ? 0 : 2;
export const bulat = (n, c) => { const k = 10 ** desimal(c); return Math.round((n + Number.EPSILON) * k) / k; };
export const fmt = (n, c) => { const v = bulat(n, c); return v.toLocaleString('id-ID', { minimumFractionDigits: Number.isInteger(v) ? 0 : desimal(c), maximumFractionDigits: desimal(c) }); };
export const uang = (n, c) => (n < 0 && bulat(n, c) !== 0 ? '−' : '') + (c === 'IDR' ? 'Rp' : c) + '\u00a0' + fmt(Math.abs(n), c);
export const kurs = (t, c) => c === t.home ? 1 : Number(t.rates?.[c]?.r) || 0;
export const keHome = (t, n, c) => bulat(n * kurs(t, c), t.home);
const eps = c => desimal(c) ? 0.005 : 0.5;

/* ---------- transaksi ---------- */
export const dibagi = e => e.claim !== 'kantor';
export function hitung(t, e) {
  const ids = t.members.map(m => m.id), share = Object.fromEntries(ids.map(i => [i, 0]));
  let sub = 0;
  for (const it of e.items || []) {
    const p = angka(it.price) * (angka(it.qty) || 1); sub += p;
    if (!dibagi(e)) continue;
    let f = it.for === 'all' || !Array.isArray(it.for) ? ids : it.for.filter(i => i in share);
    if (!f.length) f = ids;
    for (const i of f) share[i] += p / f.length;
  }
  /* bagian-bagian nota dibulatkan ke satuan terkecil mata uangnya, supaya total di aplikasi dan di Excel selalu sama */
  const mentah = sub, c = e.cur || t.home; sub = bulat(sub, c);
  const pajak = bulat(sub * angka(e.tax) / 100, c), service = bulat(sub * angka(e.service) / 100, c), extra = bulat(angka(e.extra), c);
  const total = bulat(sub + pajak + service + extra, c), k = mentah ? total / mentah : 1;
  for (const i of ids) share[i] *= k;
  return { sub, pajak, service, extra, total, share };
}
/* saldo per mata uang: positif = harus menerima, negatif = harus membayar */
export function buku(t) {
  const B = {}, get = c => B[c] ||= { cur: c, total: 0, kantor: 0, paid: {}, used: {}, sent: {}, recv: {}, net: {} };
  const add = (o, i, n) => { o[i] = (o[i] || 0) + n; };
  for (const e of t.exp) {
    const b = get(e.cur), c = hitung(t, e); b.total += c.total; add(b.paid, e.payer, c.total);
    if (!dibagi(e)) { b.kantor += c.total; continue; }
    add(b.net, e.payer, c.total);
    for (const i in c.share) { add(b.used, i, c.share[i]); add(b.net, i, -c.share[i]); }
  }
  for (const p of t.pay) { const b = get(p.cur), n = angka(p.amount); add(b.sent, p.from, n); add(b.recv, p.to, n); add(b.net, p.from, n); add(b.net, p.to, -n); }
  for (const c in B) for (const i in B[c].net) if (Math.abs(B[c].net[i]) < eps(c) * 2) B[c].net[i] = 0;
  return B;
}
/* transfer paling sedikit supaya semua impas */
export function pelunasan(b) {
  const d = [], k = [], o = [];
  for (const i in b.net) { const v = b.net[i]; if (v < 0) d.push([i, -v]); else if (v > 0) k.push([i, v]); }
  d.sort((x, y) => y[1] - x[1]); k.sort((x, y) => y[1] - x[1]);
  let a = 0, c = 0;
  while (a < d.length && c < k.length) {
    const n = Math.min(d[a][1], k[c][1]);
    if (n >= eps(b.cur)) o.push({ from: d[a][0], to: k[c][0], amount: bulat(n, b.cur), cur: b.cur });
    d[a][1] -= n; k[c][1] -= n; if (d[a][1] < eps(b.cur)) a++; if (k[c][1] < eps(b.cur)) c++;
  }
  return o;
}
/* status bayar tiap orang untuk satu transaksi. Yang saldonya sudah impas dianggap lunas. */
export function status(t, e, B = buku(t)) {
  if (!dibagi(e)) return [];
  const c = hitung(t, e), net = B[e.cur]?.net || {};
  return t.members.filter(m => m.id !== e.payer && c.share[m.id] >= eps(e.cur)).map(m => {
    const due = c.share[m.id], paid = t.pay.filter(p => p.exp === e.id && p.from === m.id).reduce((a, p) => a + angka(p.amount), 0);
    let left = Math.max(0, due - paid); if (left < eps(e.cur) * 2 || (net[m.id] || 0) >= 0) left = 0;
    return { id: m.id, due, paid, left };
  });
}
export function dompet(t) {
  const o = {}, get = (w, c) => (o[w] ||= {})[c] ||= { masuk: 0, bayar: 0, kirim: 0, terima: 0, sisa: 0 };
  for (const c of t.cash) get(c.who, c.cur).masuk += angka(c.amount);
  for (const e of t.exp) if ((e.via || 'tunai') === 'tunai') get(e.payer, e.cur).bayar += hitung(t, e).total;
  for (const p of t.pay) if ((p.via || 'tunai') === 'tunai') { get(p.from, p.cur).kirim += angka(p.amount); get(p.to, p.cur).terima += angka(p.amount); }
  for (const w in o) for (const c in o[w]) { const x = o[w][c]; x.sisa = x.masuk - x.bayar - x.kirim + x.terima; }
  return o;
}
/* ditanggung kantor: per orang, dalam mata uang asal */
export function reimburse(t) {
  const n = daftarHari(t).length, o = {};
  for (const m of t.members) o[m.id] = { biaya: 0, belum: 0, diajukan: 0, dibayar: 0, kasbon: 0, harian: angka(t.perdiem) * n, tanpaBukti: 0, jml: 0 };
  for (const e of t.exp) if (!dibagi(e) && o[e.payer]) { const x = o[e.payer], v = keHome(t, hitung(t, e).total, e.cur); x.biaya += v; x[e.rb || 'belum'] += v; x.jml++; if (!e.proof) x.tanpaBukti++; }
  for (const c of t.cash) if (c.kind === 'kasbon' && o[c.who]) o[c.who].kasbon += keHome(t, angka(c.amount), c.cur);
  for (const i in o) o[i].sisa = o[i].biaya + o[i].harian - o[i].kasbon - o[i].dibayar;
  return o;
}
export function ringkas(t) {
  const kat = {}; let total = 0, kantor = 0, prep = 0;
  for (const e of t.exp) { const v = keHome(t, hitung(t, e).total, e.cur); total += v; kat[e.cat || 'lain'] = (kat[e.cat || 'lain'] || 0) + v; if (!dibagi(e)) kantor += v; if (e.date < t.start) prep += v; }
  return { total, kantor, prep, kat };
}

/* ---------- isi, rapikan, gabung ---------- */
const str = (v, n = 300) => typeof v === 'string' ? v.slice(0, n) : typeof v === 'number' ? String(v) : '';
const ID = v => /^[\w-]{1,40}$/.test(v) ? v : uid();
const rapi = (o, d = 0) => { if (o === null || typeof o === 'boolean') return o; if (typeof o === 'number') return isFinite(o) ? o : 0; if (typeof o === 'string') return o.slice(0, 2000); if (d > 8) return null; if (Array.isArray(o)) return o.slice(0, 3000).map(x => rapi(x, d + 1)); if (typeof o === 'object') return Object.fromEntries(Object.entries(o).filter(([k]) => /^[\w-]{1,40}$/.test(k) && !/^__|^constructor$|^prototype$/.test(k)).slice(0, 80).map(([k, v]) => [k, rapi(v, d + 1)])); return null; };
/* data dari link atau file orang lain tidak dipercaya: bentuknya dipaksa di sini */
export function norma(x) {
  const r = rapi(x) || {}, o = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, arr = v => (Array.isArray(v) ? v : []).filter(i => i && typeof i === 'object' && !Array.isArray(i));
  const cur = c => /^[A-Z]{3}$/.test(c) ? c : 'IDR', tg = s => isTgl(s) ? s : '';
  const tempat = p => ({ name: str(p.name, 80), cc: /^[A-Z]{2}$/.test(p.cc) ? p.cc : 'ID', lat: typeof p.lat === 'number' ? p.lat : null, lon: typeof p.lon === 'number' ? p.lon : null, tz: str(p.tz, 60) });
  const t = {
    id: ID(r.id), type: r.type === 'business' ? 'business' : 'holiday', name: str(r.name, 80) || 'Trip', org: str(r.org, 80), purpose: str(r.purpose, 200),
    start: tg(r.start) || hariIni(), end: tg(r.end) || tg(r.start) || hariIni(), origin: tempat(o(r.origin)), dests: arr(r.dests).map(tempat).slice(0, 20),
    home: cur(r.home), curs: (Array.isArray(r.curs) ? r.curs : []).filter(c => /^[A-Z]{3}$/.test(c)).slice(0, 20), rates: {}, budget: angka(r.budget), perdiem: angka(r.perdiem),
    members: arr(r.members).slice(0, 200).map(m => ({ id: ID(m.id), name: str(m.name, 40) || 'Peserta', diet: ['bebas', 'halal', 'nobabi', 'vege'].includes(m.diet) ? m.diet : 'bebas', tel: str(m.tel, 40), med: str(m.med), fam: str(m.fam, 80), famTel: str(m.famTel, 40), u: angka(m.u) })),
    status: r.status === 'selesai' ? 'selesai' : 'aktif', done: str(r.done, 40), demo: !!r.demo, mu: angka(r.mu), u: angka(r.u), del: {}
  };
  if (t.end < t.start) t.end = t.start;
  if (!t.members.length) t.members = [{ id: 'm1', name: 'Saya', diet: 'bebas', tel: '', med: '', fam: '', famTel: '', u: 0 }];
  for (const [k, v] of Object.entries(o(r.rates))) if (/^[A-Z]{3}$/.test(k) && Number(v?.r) > 0) t.rates[k] = { r: Number(v.r), d: str(v.d, 12), src: v.src === 'sendiri' ? 'sendiri' : 'online' };
  for (const [k, v] of Object.entries(o(r.del))) t.del[k] = angka(v);
  const mem = new Set(t.members.map(m => m.id)), who = w => mem.has(w) ? w : t.members[0].id;
  for (const k of KOL) t[k] = arr(r[k]).map(i => ({ ...i, id: ID(i.id), u: angka(i.u) }));
  for (const e of t.exp) { e.cur = cur(e.cur); e.payer = who(e.payer); e.date = tg(e.date) || t.start; e.items = arr(e.items).map(i => ({ name: str(i.name), price: angka(i.price), qty: angka(i.qty) || 1, for: Array.isArray(i.for) ? i.for.filter(m => mem.has(m)) : 'all' })); }
  for (const p of t.pay) { p.cur = cur(p.cur); p.from = who(p.from); p.to = who(p.to); p.date = tg(p.date) || t.start; }
  for (const c of t.cash) { c.cur = cur(c.cur); c.who = who(c.who); c.date = tg(c.date) || t.start; }
  return t;
}
/* gabung dua salinan trip yang sama: tiap catatan pakai versi yang terakhir diubah, yang dihapus tetap terhapus */
export function gabung(a, b) {
  const [baru, lama] = (b.mu || 0) > (a.mu || 0) ? [b, a] : [a, b], t = { ...lama, ...baru, del: { ...a.del } };
  for (const [k, v] of Object.entries(b.del || {})) t.del[k] = Math.max(t.del[k] || 0, v);
  for (const k of [...KOL, 'members']) {
    const m = new Map();
    for (const i of [...(a[k] || []), ...(b[k] || [])]) {
      const x = m.get(i.id);
      if (!x) m.set(i.id, i);
      else { const [n, l] = (i.u || 0) > (x.u || 0) ? [i, x] : [x, i]; m.set(i.id, k === 'members' ? { ...n, med: n.med || l.med, fam: n.fam || l.fam, famTel: n.famTel || l.famTel, tel: n.tel || l.tel } : n); }
    }
    t[k] = [...m.values()].filter(i => !((t.del[i.id] || 0) >= (i.u || 0) && t.del[i.id]));
  }
  t.rates = { ...a.rates };
  for (const [c, v] of Object.entries(b.rates || {})) if (!t.rates[c] || v.d > t.rates[c].d) t.rates[c] = v;
  t.curs = [...new Set([...(a.curs || []), ...(b.curs || [])])]; t.u = Math.max(a.u || 0, b.u || 0);
  return norma(t);
}
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const u8 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const alir = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
export async function kodekan(t, medis) {
  const x = structuredClone(t); delete x.demo;
  if (!medis) { for (const m of x.members) { m.med = m.fam = m.famTel = m.tel = ''; } x.sos = x.sos.filter(s => !s.pribadi); }
  const u = new TextEncoder().encode(JSON.stringify(x));
  return typeof CompressionStream === 'function' ? 'z' + b64(await alir(u, new CompressionStream('deflate-raw'))) : 'j' + b64(u);
}
export async function bacaKode(s) {
  s = String(s).trim(); if (s.startsWith('{')) return norma(JSON.parse(s));
  s = s.replace(/^[\s\S]*#t=/, '').replace(/\s+/g, '');
  if (!/^[zj][\w-]+$/.test(s)) throw new Error('kode');
  let u = u8(s.slice(1)); if (s[0] === 'z') u = await alir(u, new DecompressionStream('deflate-raw'));
  const j = JSON.parse(new TextDecoder().decode(u)); if (!j || !Array.isArray(j.members)) throw new Error('kode');
  return norma(j);
}

/* ---------- ketik cepat ---------- */
const KATA = [['hotel', /hotel|hostel|villa|vila|penginapan|airbnb|homestay|menginap/], ['transport', /pesawat|tiket (kereta|bus|kapal|pesawat|whoosh)|kereta|whoosh|\bbus\b|grab|gojek|gocar|taksi|taxi|uber|bensin|\btol\b|parkir|mrt|lrt|travel|kapal|ferry|sewa (mobil|motor)|bagasi/], ['makan', /makan|sarapan|dinner|lunch|kopi|coffee|resto|warung|jajan|snack|minum|cafe|kafe|bakso|\bnasi\b|\bmie\b|\bpho\b|ramen|sushi|soto|sate|gudeg|rendang|ayam|bebek|seafood|bubur|\bes\b|roti|martabak|pizza|burger|banh ?mi|tom ?yum|dimsum|kuliner/], ['wisata', /tiket|masuk|museum|tour|tur\b|wisata|konser|wahana|pantai|candi|snorkeling|diving/], ['belanja', /oleh|kaos|baju|belanja|suvenir|souvenir|skincare|sepatu|tas\b/], ['dokumen', /visa|paspor|asuransi|e-?sim|sim ?card|roaming|pulsa|paket data/], ['klien', /klien|client|entertain|jamuan/]];
export const tebakKat = s => (KATA.find(([, r]) => r.test(String(s).toLowerCase())) || ['lain'])[0];
const MU = [['IDR', /\b(rp|idr|rupiah)\b|rp\.?\s?\d/], ['VND', /\b(vnd|dong)\b/], ['MYR', /\b(myr|rm|ringgit)\b|\brm\s?\d/], ['JPY', /\b(jpy|yen)\b|¥/], ['KRW', /\b(krw|won)\b|₩/], ['THB', /\b(thb|baht)\b|฿/], ['SAR', /\b(sar|riyal|real)\b/], ['EUR', /\b(eur|euro)\b|€/], ['GBP', /\b(gbp|pound|poundsterling)\b|£/], ['CNY', /\b(cny|rmb|yuan)\b/], ['SGD', /\bsgd\b|s\$/], ['AUD', /\baud\b|a\$/], ['USD', /\busd\b|us\$/], ['TRY', /\b(try|lira)\b/], ['PHP', /\b(php|peso)\b|₱/], ['INR', /\b(inr|rupee)\b|₹/], ['AED', /\b(aed|dirham)\b/], ['TWD', /\b(twd|ntd)\b|nt\$/], ['HKD', /\bhkd\b|hk\$/]];
export function ketik(teks, t, today = hariIni()) {
  const raw = ' ' + String(teks).replace(/\s+/g, ' ').trim() + ' ', s = raw.toLowerCase();
  const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const nama = [...t.members].sort((a, b) => b.name.length - a.name.length), pos = [];
  for (const m of nama) for (const n of new Set([m.name, m.name.split(' ')[0]])) { if (n.length < 2) continue; for (const x of s.matchAll(new RegExp(`(?<![\\p{L}\\d])${esc(n.toLowerCase())}(?![\\p{L}\\d])`, 'gu'))) if (!pos.some(p => x.index < p.e && x.index + n.length > p.i)) pos.push({ i: x.index, e: x.index + n.length, id: m.id }); }
  for (const x of s.matchAll(/(?<![\p{L}\d])(aku|saya|gue|gw)(?![\p{L}\d])/gu)) pos.push({ i: x.index, e: x.index + x[0].length, id: t.members[0].id });
  pos.sort((a, b) => a.i - b.i);
  const num = [...s.matchAll(/(\d[\d.,]*)\s*(rb|ribu|k|jt|juta|miliar)?(?![\p{L}\d])/gu)].map(m => ({ i: m.index, e: m.index + m[0].length, v: angka(m[1].replace(/[.,]$/, '') + (m[2] || '')), suf: !!m[2] }));
  if (!num.length) return null;
  const pilih = num.filter(n => n.suf), jml = (pilih.length ? pilih : num).reduce((a, n) => n.v > a.v ? n : a);
  if (!(jml.v > 0)) return null;
  let cur = (MU.find(([, r]) => r.test(s)) || [])[0];
  if (!cur && /\bdolar\b|\$/.test(s)) cur = t.curs.find(c => ['SGD', 'AUD', 'HKD', 'TWD', 'NZD', 'CAD', 'BND', 'USD'].includes(c)) || 'USD';
  if (!cur) cur = today >= t.start && today <= t.end && t.curs.find(c => c !== t.home) || t.home;
  const uangT = { amount: jml.v, cur, date: today };
  const setelah = r => { const m = s.match(r); if (!m) return []; const a = m.index + m[0].length, ids = []; let last = a; for (const p of pos.filter(p => p.i >= a - 1)) { if (/[^\s,&+]/.test(s.slice(last, p.i).replace(/\b(dan|sama|and)\b/g, ''))) break; ids.push(p.id); last = p.e; } return ids; };
  if (/\b(transfer|tf|balikin|kembaliin|lunasi|melunasi|bayar utang|bayar hutang)\b/.test(s) && t.members.length > 1) {
    const to = setelah(/\b(ke|kepada|buat|untuk|utang|hutang)\b/)[0] || pos.find(p => p.id !== pos[0]?.id)?.id, from = pos.find(p => p.id !== to)?.id || t.members.find(m => m.id !== to)?.id;
    return { col: 'pay', data: { ...uangT, from, to: to || t.members.find(m => m.id !== from)?.id, note: '' } };
  }
  const who = pos[0]?.id || t.members[0].id;
  if (/\b(bawa|atm|tarik tunai|tukar uang|kasbon|uang muka)\b/.test(s)) return { col: 'cash', data: { ...uangT, who, kind: /kasbon|uang muka/.test(s) ? 'kasbon' : 'modal', note: /atm|tarik/.test(s) ? 'Tarik ATM' : /tukar/.test(s) ? 'Tukar uang' : '' } };
  const untuk = setelah(/\b(untuk|buat|bareng|sama)\b/), semua = /\b(patungan|semua|bareng|rame-rame|sekelompok)\b/.test(s) && !untuk.length || (/\bberdua\b/.test(s) && t.members.length === 2);
  const pribadi = /\b(sendiri|pribadi)\b/.test(s) || (/\bbeli\b/.test(s) && !semua && !untuk.length);
  let f = 'all'; if (untuk.length) f = [...new Set(/\b(bareng|sama)\b/.test(s) ? [who, ...untuk] : untuk)]; else if (pribadi) f = [who];
  let d = raw; for (const p of [...pos, { i: jml.i, e: jml.e }].sort((a, b) => b.i - a.i)) d = d.slice(0, p.i) + ' ' + d.slice(p.e);
  d = d.replace(/\b(rp|idr|rupiah|vnd|dong|rm|myr|ringgit|yen|jpy|won|krw|baht|thb|riyal|sar|euro|eur|usd|sgd|dolar|aud|bayarin|bayar|beli|untuk|buat|patungan|semua|bareng|berdua|sendiri|pribadi|sama|dan|pakai|pake|tunai|kartu|qris)\b\.?/gi, ' ').replace(/[$€£¥₩฿,]/g, ' ').replace(/\s+/g, ' ').trim();
  const cat = tebakKat(s), claim = t.type === 'business' && !pribadi && !semua && !untuk.length && cat !== 'belanja' ? 'kantor' : 'pribadi';
  return { col: 'exp', data: { date: today, cur, payer: who, place: d ? d[0].toUpperCase() + d.slice(1) : 'Pengeluaran', cat, claim, via: /\bkartu\b/.test(s) ? 'kartu' : /\bqris|e-?wallet|gopay|ovo|dana\b/.test(s) ? 'qris' : 'tunai', items: [{ name: d || 'Pengeluaran', price: jml.v, qty: 1, for: f }] } };
}
