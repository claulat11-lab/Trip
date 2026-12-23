/* Menyusun isi file Excel dari satu trip. */
import { hitung, buku, pelunasan, status, dompet, reimburse, ringkas, keHome, dibagi, angka, kurs, desimal, bulat, daftarHari, keDate, isTgl } from './core.js';
import { buatXlsx, tglExcel, kol } from './xlsx.js';
import { darurat, negara, PUSAT } from './darurat.js';
export const KAT = { transport: 'Transport', hotel: 'Hotel', makan: 'Makan', wisata: 'Wisata', belanja: 'Belanja', dokumen: 'Dokumen & internet', klien: 'Jamuan klien', lain: 'Lainnya' };
export const MODE = { pesawat: 'Pesawat', kereta: 'Kereta', bus: 'Bus', kapal: 'Kapal', mobil: 'Mobil', motor: 'Motor', jalan: 'Jalan kaki' };
export const VIA = { tunai: 'Tunai', kartu: 'Kartu', qris: 'QRIS / e-wallet' };
export const DIET = { bebas: 'Bebas', halal: 'Halal', nobabi: 'Tanpa babi & alkohol', vege: 'Vegetarian' };
export const RB = { belum: 'Belum diajukan', diajukan: 'Diajukan', dibayar: 'Sudah dibayar' };
export const MAKAN = { halal: 'Halal', nobabi: 'Tanpa babi', vege: 'Vegetarian', bebas: 'Non-halal' };
const H = a => a.map(v => ({ v, s: 'kepala' })), T = s => isTgl(s) ? { v: tglExcel(s), s: 'tgl' } : { v: s || '', s: 'teks' };
const U = (n, c, tot) => ({ v: bulat(n, c), s: (tot ? 'tot' : 'uang') + (desimal(c) ? 2 : 0) }), B = v => ({ v, s: 'tebal' });
const hari = s => keDate(s)?.toLocaleDateString('id-ID', { weekday: 'long' }) || '';

export function susun(t, { sementara = true, waktu = new Date() } = {}) {
  const nm = id => t.members.find(m => m.id === id)?.name || '-', h = t.home, S = [], n = daftarHari(t).length;
  const bis = t.type === 'business', exp = [...t.exp].sort((a, b) => a.date.localeCompare(b.date)), R = ringkas(t), BK = buku(t);
  const judul = (j, s = t.name) => [[{ v: j, s: 'judul' }], [{ v: s, s: 'catatan' }], []];
  const pakai = c => c === 'IDR' ? 'Rp' : c;

  /* Pengeluaran lebih dulu, karena Ringkasan memakai rumus ke sheet ini */
  const PE = [...judul('Pengeluaran', `Kolom total ${h} memakai kurs saat file ini dibuat`), H(['Tanggal', 'Waktu', 'Kategori', 'Tempat', 'Dibayar oleh', 'Ditanggung', 'Bayar pakai', 'Mata uang', 'Subtotal', 'Pajak & service', 'Biaya lain', 'Total', 'Kurs', `Total (${h})`, ...(bis ? ['Reimburse', 'Bukti'] : []), 'Catatan'])];
  const awal = PE.length + 1, baris = {};
  for (const e of exp) {
    const c = hitung(t, e), r = PE.length + 1; baris[e.id] = r;
    PE.push([T(e.date), e.date < t.start ? 'Persiapan' : 'Selama trip', KAT[e.cat] || KAT.lain, B(e.place || 'Pengeluaran'), nm(e.payer), dibagi(e) ? 'Peserta' : 'Kantor', VIA[e.via] || VIA.tunai, e.cur, U(c.sub, e.cur), U(c.pajak + c.service, e.cur), U(c.extra, e.cur),
      { f: `I${r}+J${r}+K${r}`, ...U(c.total, e.cur) }, { v: kurs(t, e.cur), s: 'kurs' }, { f: `ROUND(L${r}*M${r},${desimal(h)})`, ...U(keHome(t, c.total, e.cur), h) },
      ...(bis ? [dibagi(e) ? '-' : RB[e.rb] || RB.belum, e.proof ? 'Ada' : 'Belum ada'] : []), e.note || '']);
  }
  const akhir = PE.length, tot = PE.slice(awal - 1).reduce((a, r) => a + r[13].v, 0);
  if (exp.length) PE.push([{ v: 'Total', s: 'sub' }, ...Array(12).fill({ v: '', s: 'sub' }), { f: `SUM(N${awal}:N${akhir})`, ...U(tot, h, 1) }]);

  /* Ringkasan */
  const sum = (k, v, crit) => ({ f: exp.length ? `SUMIFS(Pengeluaran!$N$${awal}:$N$${akhir},Pengeluaran!$${k}$${awal}:$${k}$${akhir},"${crit}")` : '0', ...U(v, h) });
  const jml = (i, x) => PE.slice(awal - 1, akhir).filter(r => (r[i]?.v ?? r[i]) === x).reduce((a, r) => a + r[13].v, 0);
  const RG = [[{ v: t.name, s: 'judul' }], [{ v: sementara ? `Data sementara, diunduh ${waktu.toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })}` : `Record trip selesai, disimpan ${waktu.toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })}`, s: 'catatan' }], [],
    [B('Tipe trip'), bis ? 'Business trip' : 'Holiday trip'], ...(bis ? [[B('Perusahaan / instansi'), t.org || '-'], [B('Keperluan'), t.purpose || '-']] : []),
    [B('Asal'), t.origin.name || '-'], [B('Tujuan'), t.dests.map(d => `${d.name}, ${negara(d.cc).nama}`).join('; ') || '-'], [B('Berangkat'), T(t.start)], [B('Pulang'), T(t.end)], [B('Lama trip'), `${n} hari ${Math.max(0, n - 1)} malam`], [B('Peserta'), `${t.members.length} orang: ${t.members.map(m => m.name).join(', ')}`], [],
    H(['Pengeluaran', `Jumlah (${h})`]), ...Object.entries(KAT).filter(([k]) => R.kat[k]).map(([, l]) => [l, sum('C', jml(2, l), l)]), [{ v: 'Total', s: 'sub' }, { f: exp.length ? `Pengeluaran!N${akhir + 1}` : '0', ...U(tot, h, 1) }]];
  if (t.budget) RG.push([B('Budget'), U(t.budget, h)], [B('Sisa budget'), { f: `B${RG.length + 1}-B${RG.length}`, ...U(t.budget - tot, h) }]);
  RG.push([], H(['Peserta', `Dibayar (${h})`, `Bagian sendiri (${h})`]));
  const used = Object.fromEntries(t.members.map(m => [m.id, 0])); for (const c in BK) for (const i in BK[c].used) used[i] += BK[c].used[i] * kurs(t, c);
  for (const m of t.members) RG.push([m.name, U(exp.filter(e => e.payer === m.id).reduce((a, e) => a + PE[baris[e.id] - 1][13].v, 0), h), U(used[m.id], h)]);
  const fx = [...new Set([...t.curs, ...exp.map(e => e.cur)])].filter(c => c !== h);
  if (fx.length) RG.push([], H(['Kurs yang dipakai', `1 unit = ${pakai(h)}`, 'Tanggal kurs']), ...fx.map(c => [c, { v: kurs(t, c), s: 'kurs' }, T(t.rates[c]?.d || '')]));
  S.push({ name: 'Ringkasan', rows: RG, widths: [30, 40, 24] });

  if (t.itin.length || t.days.length) {
    const rows = [...judul('Itinerary'), H(['Hari', 'Tanggal', '', 'Jam', 'Kegiatan', 'Lokasi', 'Catatan'])], semua = [...new Set([...daftarHari(t), ...t.itin.map(i => i.date)])].filter(isTgl).sort();
    for (const d of semua) {
      const it = t.itin.filter(i => i.date === d).sort((a, b) => (a.time || '99').localeCompare(b.time || '99')), dj = t.days.find(x => x.date === d)?.title, no = daftarHari(t).indexOf(d);
      if (dj) rows.push([no < 0 ? '' : `Hari ${no + 1}`, T(d), hari(d), '', B(dj)]);
      for (const i of it) rows.push([no < 0 ? '' : `Hari ${no + 1}`, T(d), hari(d), i.time || '', i.text || '', i.place || '', i.note || '']);
    }
    S.push({ name: 'Itinerary', rows, head: 4, filter: true, widths: [9, 14, 10, 8, 40, 34, 34] });
  }
  if (t.routes.length) S.push({ name: 'Rute', head: 4, filter: true, rows: [...judul('Rute & transport'), H(['Tanggal', 'Kendaraan', 'Dari', 'Ke', 'Operator', 'Nomor', 'Berangkat', 'Tiba', 'Jarak (km)', 'Waktu (menit)', 'Catatan']), ...[...t.routes].sort((a, b) => (a.date || '9').localeCompare(b.date || '9')).map(r => [T(r.date), MODE[r.mode] || '', r.from, r.to, r.carrier, r.no, r.depart, r.arrive, angka(r.km) || '', angka(r.min) || '', r.note])] });
  if (exp.length) {
    S.push({ name: 'Pengeluaran', rows: PE, head: 4, filter: akhir });
    S.push({ name: 'Rincian item', head: 4, filter: true, rows: [...judul('Rincian item'), H(['Tanggal', 'Tempat', 'Item', 'Jumlah', 'Mata uang', 'Harga satuan', 'Total', 'Dipakai oleh']), ...exp.flatMap(e => e.items.map(i => [T(e.date), e.place, i.name || e.place, { v: i.qty || 1, s: 'tengah' }, e.cur, U(i.price, e.cur), U(i.price * (i.qty || 1), e.cur), !dibagi(e) ? 'Kantor' : i.for === 'all' || !i.for.length ? 'Semua' : i.for.map(nm).join(', ')]))] });
    const patung = exp.filter(dibagi);
    if (patung.length && t.members.length > 1) S.push({ name: 'Pembagian', head: 4, rows: [...judul('Pembagian per peserta', 'Sudah termasuk porsi pajak, service, dan biaya lain'), H(['Tanggal', 'Tempat', 'Dibayar oleh', 'Mata uang', ...t.members.map(m => m.name), 'Yang belum bayar']), ...patung.map(e => { const c = hitung(t, e); return [T(e.date), e.place, nm(e.payer), e.cur, ...t.members.map(m => U(c.share[m.id], e.cur)), status(t, e, BK).filter(s => s.left > 0).map(s => nm(s.id)).join(', ') || 'Lunas']; })] });
  }
  if (t.members.length > 1 && (exp.some(dibagi) || t.pay.length)) {
    const rows = [...judul('Utang & pelunasan'), H(['Mata uang', 'Dari', 'Ke', 'Jumlah', `Perkiraan (${h})`])], pl = Object.values(BK).flatMap(pelunasan);
    if (pl.length) for (const p of pl) rows.push([p.cur, nm(p.from), nm(p.to), U(p.amount, p.cur), U(p.amount * kurs(t, p.cur), h)]); else rows.push([B('Semua sudah lunas')]);
    if (t.pay.length) rows.push([], H(['Tanggal transfer', 'Dari', 'Ke', 'Jumlah', 'Mata uang', 'Untuk', 'Catatan']), ...[...t.pay].sort((a, b) => a.date.localeCompare(b.date)).map(p => [T(p.date), nm(p.from), nm(p.to), U(angka(p.amount), p.cur), p.cur, t.exp.find(e => e.id === p.exp)?.place || 'Umum', p.note || '']));
    S.push({ name: 'Utang', rows });
  }
  if (bis) {
    const rb = reimburse(t), a = 5, z = 4 + t.members.length, ke = c => `${kol(c)}${a}:${kol(c)}${z}`, V = t.members.map(m => rb[m.id]);
    S.push({ name: 'Reimburse', head: 4, rows: [...judul('Reimburse ke kantor', `Dalam ${h}. Sisa = biaya + uang harian − kasbon − yang sudah dibayar`), H(['Peserta', 'Biaya kantor', 'Uang harian', 'Kasbon', 'Sudah dibayar kantor', 'Sisa', 'Belum diajukan', 'Sedang diajukan', 'Tanpa bukti']),
      ...t.members.map((m, i) => { const x = V[i], r = a + i; return [m.name, U(x.biaya, h), U(x.harian, h), U(x.kasbon, h), U(x.dibayar, h), { f: `B${r}+C${r}-D${r}-E${r}`, ...U(bulat(x.biaya, h) + bulat(x.harian, h) - bulat(x.kasbon, h) - bulat(x.dibayar, h), h) }, U(x.belum, h), U(x.diajukan, h), { v: x.tanpaBukti, s: 'tengah' }]; }),
      [{ v: 'Total', s: 'sub' }, ...['biaya', 'harian', 'kasbon', 'dibayar', 'sisa', 'belum', 'diajukan'].map((k, i) => ({ f: `SUM(${ke(i + 1)})`, ...U(V.reduce((s, x) => s + bulat(x[k], h), 0), h, 1) }))]] });
  }
  const D = dompet(t);
  if (t.cash.length) S.push({ name: 'Dompet', rows: [...judul('Dompet tunai'), H(['Peserta', 'Mata uang', 'Uang masuk', 'Bayar tunai', 'Transfer keluar', 'Transfer masuk', 'Sisa']), ...t.members.flatMap(m => Object.entries(D[m.id] || {}).filter(([, x]) => x.masuk).map(([c, x]) => [m.name, c, U(x.masuk, c), U(x.bayar, c), U(x.kirim, c), U(x.terima, c), U(x.sisa, c)])), [], H(['Tanggal', 'Peserta', 'Jumlah', 'Mata uang', 'Jenis', 'Catatan']), ...[...t.cash].sort((a, b) => a.date.localeCompare(b.date)).map(c => [T(c.date), nm(c.who), U(angka(c.amount), c.cur), c.cur, c.kind === 'kasbon' ? 'Kasbon' : 'Uang bawaan', c.note || ''])] });
  if (t.food.length) S.push({ name: 'Makan', head: 4, filter: true, rows: [...judul('Tempat makan'), H(['Nama', 'Area', 'Menu', 'Status', 'Kisaran harga', 'Sudah dicoba', 'Catatan']), ...t.food.map(f => [B(f.name), f.area, f.dish, MAKAN[f.type] || '', f.price, f.done ? 'Sudah' : '', f.note])] });
  if (t.check.length) S.push({ name: 'Checklist', head: 4, filter: true, rows: [...judul('Checklist'), H(['Kategori', 'Item', 'Penanggung jawab', 'Status']), ...[...t.check].sort((a, b) => String(a.cat).localeCompare(String(b.cat))).map(c => [c.cat, c.text, c.who ? nm(c.who) : 'Semua', c.done ? 'Siap' : 'Belum'])] });
  S.push({ name: 'Peserta', head: 4, rows: [...judul('Peserta'), H(['Nama', 'Telepon', 'Makanan', 'Alergi / kondisi medis', 'Kontak keluarga', 'Telepon keluarga']), ...t.members.map(m => [B(m.name), m.tel, DIET[m.diet], m.med, m.fam, m.famTel])] });
  const cc = [...new Set(['ID', ...t.dests.map(d => d.cc)])], DR = [...judul('Kontak darurat', 'Nomor bisa berubah. Cek ulang di peduliwni.kemlu.go.id'), H(['Negara', 'Layanan', 'Nomor', 'Catatan'])];
  for (const c of cc) { const d = darurat(c), N = negara(c).nama; d.nomor.forEach((x, i) => DR.push([N, x.l, x.n, x.c || (!d.yakin ? 'Baru dari satu sumber, cek ulang' : i ? '' : d.catatan)])); for (const w of d.wakil) DR.push([N, w.nama, w.tel, w.hot ? 'Hotline WNI' : 'Telepon kantor, jam kerja']); }
  if (cc.length > 1) DR.push(['Semua negara', PUSAT[0], PUSAT[1], 'Hotline pusat di Jakarta']);
  for (const s of t.sos) DR.push(['Kontak sendiri', [s.name, s.role].filter(Boolean).join(', '), s.tel, s.note]);
  S.push({ name: 'Darurat', rows: DR, head: 4, widths: [20, 34, 22, 46] });
  return S;
}
export const namaFile = (t, sementara, d) => `${t.name.normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-') || 'trip'}-${sementara ? 'sementara-' + d : 'record'}.xlsx`;
export const excel = (t, o) => buatXlsx(susun(t, o), { title: t.name });
