/* Kontak darurat per negara.
   Dicek 23 Desember 2026. Nomor bisa berubah, jadi halaman selalu menampilkan tautan cek ulang ke sumber resmi. */
import { NEGARA } from './data.js';
export const DICEK = '23 Des 2026';
/* polisi | ambulans | pemadam | catatan. Tujuan yang sering didatangi: hasil dataset sudah diperiksa satu per satu, dan yang
   datanya bertentangan dicocokkan ke saran perjalanan resmi Inggris, Amerika, Kanada, dan Australia. */
const COCOK = {
  SG: '999|995|995', MY: '999|999|999', TH: '191|1669|199|Polisi turis 1155', VN: '113|115|114', PH: '911|911|911', KH: '117|119|118', LA: '191|195|190', MM: '199|192|191', BN: '993|991|995',
  JP: '110|119|119', KR: '112|119|119', CN: '110|120|119', HK: '999|999|999', MO: '999|999|999', TW: '110|119|119', IN: '112|112|101|112 dari HP. Dari telepon rumah: polisi 100', NP: '100|102|101|Polisi turis 1144', LK: '119|1990|110', BD: '999|999|999',
  SA: '999|997|998|Nomor terpadu 911', AE: '999|998|997', QA: '999|999|999', OM: '9999|9999|9999', KW: '112|112|112', BH: '999|999|999', TR: '112|112|112', IL: '100|101|102',
  EG: '122|123|180|Polisi turis 126', MA: '190|150|150|Dari telepon rumah: polisi 19, ambulans dan pemadam 15', ZA: '10111|10177|10177', KE: '999|999|999|Bisa juga 112',
  GB: '999|999|999|Bisa juga 112', IE: '112|112|112|Bisa juga 999', FR: '17|15|18|Nomor terpadu 112', DE: '110|112|112', NL: '112|112|112', BE: '101|112|112', LU: '113|112|112', CH: '117|144|118|Bisa juga 112', AT: '133|144|122|Bisa juga 112',
  IT: '112|118|115|Nomor terpadu 112', ES: '112|112|112', PT: '112|112|112', GR: '100|166|199|Nomor terpadu 112', CZ: '158|155|150|Nomor terpadu 112', HU: '107|104|105|Nomor terpadu 112', PL: '997|999|998|Nomor terpadu 112', SK: '158|155|150|Nomor terpadu 112', HR: '192|194|193|Nomor terpadu 112',
  SE: '112|112|112', DK: '112|112|112', FI: '112|112|112', IS: '112|112|112', NO: '112|113|110', RO: '112|112|112', BG: '112|112|112', EE: '112|112|112', LV: '112|112|112', LT: '112|112|112', CY: '112|112|112', MT: '112|112|112', SI: '113|112|112',
  RU: '102|103|101|Nomor terpadu 112', UA: '102|103|101|Nomor terpadu 112', UZ: '102|103|101', KZ: '102|103|101|Nomor terpadu 112', GE: '112|112|112',
  US: '911|911|911', CA: '911|911|911', MX: '911|911|911', BR: '190|192|193', AR: '911|107|100', CL: '133|131|132', AU: '000|000|000|Dari HP bisa juga 112', NZ: '111|111|111', FJ: '917|911|911'
};
/* Indonesia: kode akses darurat menurut Kementerian Komunikasi dan Digital */
const INDONESIA = [['Darurat terpadu', '112', 'Aktif di kota dan kabupaten yang sudah membuka layanan 112'], ['Polisi', '110', ''], ['Ambulans', '119', 'PSC 119, terhubung ke layanan ambulans daerah'], ['Pemadam', '113', ''], ['SAR, Basarnas', '115', 'Orang hilang, kecelakaan laut dan gunung'], ['Bencana, BNPB', '117', '']];
/* Perwakilan RI. h = hotline WNI, k = telepon kantor (jam kerja). Dari situs kemlu.go.id, kecuali yang bertanda *:
   daftar hotline Kemlu Maret 2026 yang dimuat media. */
const WAKIL = {
  SG: [['KBRI Singapura', 'h', '+65 9295 3964'], ['KBRI Singapura', 'k', '+65 6737 7422']],
  MY: [['KBRI Kuala Lumpur', 'h', '+60 3 2116 4016'], ['KJRI Penang', 'h', '+60 17 497 0046'], ['KJRI Johor Bahru', 'h', '+60 16 770 0378'], ['KJRI Kota Kinabalu', 'h', '+60 14 606 0067'], ['KJRI Kuching', 'h', '+60 14 393 3199'], ['KRI Tawau', 'h', '+60 19 822 8800']],
  TH: [['KBRI Bangkok', 'h', '+66 92 903 1103'], ['KBRI Bangkok', 'k', '+66 2 252 3135'], ['KRI Songkhla', 'h', '+66 81 897 8350']],
  VN: [['KBRI Hanoi', 'h', '+84 70 523 1990'], ['KJRI Ho Chi Minh City', 'h', '+84 93 873 0030']],
  PH: [['KBRI Manila', 'h', '+63 954 158 3125']], KH: [['KBRI Phnom Penh', 'h', '+855 12 813 282'], ['KBRI Phnom Penh', 'k', '+855 23 217 934']], MM: [['KBRI Yangon', 'h', '+95 9 503 7055']],
  BN: [['KBRI Bandar Seri Begawan', 'h', '+673 710 9542'], ['KBRI Bandar Seri Begawan', 'k', '+673 233 0180']],
  JP: [['KBRI Tokyo', 'h', '+81 80 3506 8612'], ['KBRI Tokyo', 'h', '+81 80 4940 7419'], ['KJRI Osaka', 'h', '+81 80 3113 1003']], KR: [['KBRI Seoul', 'h', '+82 10 5394 2546']],
  CN: [['KBRI Beijing', 'h', '+86 186 1045 5488'], ['KJRI Guangzhou', 'h', '+86 185 2037 5005'], ['KJRI Shanghai', 'h', '+86 135 6440 6540']], HK: [['KJRI Hong Kong', 'h', '+852 5242 2240']], TW: [['KDEI Taipei', 'h', '+886 901 132 000']],
  IN: [['KBRI New Delhi', 'h', '+91 76696 00082'], ['KJRI Mumbai', 'k', '+91 22 2351 1678']],
  SA: [['KBRI Riyadh', 'h', '+966 56 917 3990', '*'], ['KJRI Jeddah', 'h', '+966 50 360 9667']], AE: [['KBRI Abu Dhabi', 'h', '+971 56 615 6259'], ['KJRI Dubai', 'h', '+971 56 332 2611']], QA: [['KBRI Doha', 'h', '+974 3332 2875']],
  KW: [['KBRI Kuwait City', 'h', '+965 9720 6060', '*']], BH: [['KBRI Manama', 'h', '+973 3879 1650', '*']], JO: [['KBRI Amman', 'h', '+962 7 7915 0407', '*']], OM: [['KBRI Muscat', 'h', '+968 9600 0210']], LB: [['KBRI Beirut', 'h', '+961 70 817 310']],
  TR: [['KBRI Ankara', 'h', '+90 532 135 2298']], EG: [['KBRI Kairo', 'k', '+20 2 2794 7200']],
  NL: [['KBRI Den Haag', 'h', '+31 6 2886 0509'], ['KBRI Den Haag', 'h', '+31 6 8264 0665']], FR: [['KBRI Paris', 'h', '+33 6 21 12 21 09']], GB: [['KBRI London', 'h', '+44 7795 105477']],
  DE: [['KBRI Berlin', 'k', '+49 30 47807 200'], ['KJRI Frankfurt', 'h', '+49 162 412 9044'], ['KJRI Hamburg', 'k', '+49 40 513 25711']], CH: [['KBRI Bern', 'h', '+41 79 653 30 68']], AT: [['KBRI Wina', 'h', '+43 1 476 2347']],
  PL: [['KBRI Warsawa', 'h', '+48 668 535 458']], CZ: [['KBRI Praha', 'h', '+420 727 830 878']], SE: [['KBRI Stockholm', 'h', '+46 708 251 391']], RU: [['KBRI Moskow', 'h', '+7 985 750 24 10']],
  US: [['KBRI Washington DC', 'h', '+1 202 569 7996'], ['KJRI New York', 'h', '+1 347 806 9279'], ['KJRI Los Angeles', 'h', '+1 213 590 8095'], ['KJRI San Francisco', 'h', '+1 415 875 0793'], ['KJRI Chicago', 'h', '+1 312 547 9114'], ['KJRI Houston', 'h', '+1 346 932 7284']],
  AU: [['KBRI Canberra', 'h', '+61 450 475 094'], ['KJRI Melbourne', 'h', '+61 477 007 075'], ['KJRI Perth', 'h', '+61 499 772 978']]
};
export const PUSAT = ['Hotline Pelindungan WNI, Kemlu', '+62 812 9007 0027'];
const peta = Object.fromEntries(NEGARA.map(n => [n[0], n]));
export const negara = cc => { const n = peta[cc] || peta.ID; return { cc: n[0], num: n[1], nama: n[2], cur: n[3], kode: n[4], en: n[9] || n[2] }; };
/* halaman resmi Peduli WNI per negara memakai kode angka ISO dalam base64 */
export const linkResmi = cc => cc === 'ID' ? 'https://layanan112.komdigi.go.id/' : !+negara(cc).num ? 'https://peduliwni.kemlu.go.id/' : 'https://peduliwni.kemlu.go.id/informasi_pelayanan/app/detail_negara/.html?negara_id=' + encodeURIComponent(btoa(String(negara(cc).num)));
export function darurat(cc) {
  if (cc === 'ID') return { nomor: INDONESIA.map(([l, n, c]) => ({ l, n, c })), yakin: true, catatan: '', wakil: [] };
  const n = peta[cc] || peta.ID, c = COCOK[cc]?.split('|'), nomor = [];
  const isi = c ? [['Polisi', c[0]], ['Ambulans', c[1]], ['Pemadam', c[2]]] : [['Polisi', n[6]], ['Ambulans', n[5] || n[7]], ['Pemadam', n[8]]];
  for (const [l, v] of isi) if (v) { const s = nomor.find(x => x.n === v); s ? s.l += ', ' + l.toLowerCase() : nomor.push({ l, n: v, c: '' }); }
  let catatan = c?.[3] || ''; const turis = catatan.match(/^Polisi turis (\d+)$/); if (turis) { nomor.push({ l: 'Polisi turis', n: turis[1], c: '' }); catatan = ''; }
  return { nomor, yakin: !!c, catatan, wakil: (WAKIL[cc] || []).map(([nama, j, tel, m]) => ({ nama, hot: j === 'h', tel, media: m === '*' })) };
}
/* nomor untuk tautan tel: hanya angka dan tanda tambah */
export const telp = s => String(s).replace(/(?!^\+)[^\d]/g, '');
