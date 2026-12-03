// Mesin rute di sisi peramban memakai jaringan jalan OpenStreetMap yang sudah
// dipadatkan oleh gis/build-rute.py menjadi public/data/rute.json.
//
// Tidak ada layanan rute pihak ketiga. Aplikasi yang terbit tetap statis tanpa
// kunci API, dan rutenya tetap jalan meski jaringan luar mati.
//
// Semua pencarian memakai bobot METER, bukan detik, supaya batas jangkauan,
// urutan daftar fasilitas, area jangkauan, dan rute detail memakai kriteria
// yang sama persis: jalur terpendek. Durasi dihitung dari jalur yang sama
// memakai kecepatan per kelas jalan, cara yang dipakai mesin rute pada umumnya.

export type Moda = "kaki" | "sepeda" | "mobil";
export type Titik = { lat: number; lon: number };

export type HasilRute = {
  titik: [number, number][]; // [lat, lon], siap dipakai Leaflet
  jarakM: number;
  durasiDetik: number;
};

type Berkas = { skala: number; kelas: string[]; lon: number[]; lat: number[]; ruas: number[] };

type Graf = {
  lon: Float64Array;
  lat: Float64Array;
  ruas: { a: number; b: number; kelas: number; satuArah: boolean }[];
  kelas: string[];
  kisi: Map<number, number[]>; // indeks kisi untuk mencari simpul terdekat
};

// Kecepatan mobil per kelas jalan dalam km/jam, disetel untuk lalu lintas kota
// Bogor yang padat, bukan kecepatan rancangan jalannya.
const KECEPATAN_MOBIL: Record<string, number> = {
  motorway: 50, trunk: 45, primary: 35, secondary: 30, tertiary: 28,
  unclassified: 25, residential: 22, living_street: 15, service: 15, track: 10,
};

const ATURAN: Record<Moda, { larang: string[]; kecepatan: number | null; patuhSatuArah: boolean }> = {
  // Pejalan kaki tidak terikat arah jalan, dan tidak boleh masuk jalan bebas hambatan.
  kaki: { larang: ["motorway", "trunk"], kecepatan: 4.5, patuhSatuArah: false },
  sepeda: { larang: ["motorway", "trunk", "steps"], kecepatan: 12, patuhSatuArah: true },
  mobil: { larang: ["path", "footway", "steps", "pedestrian", "track"], kecepatan: null, patuhSatuArah: true },
};

const R_BUMI = 6371000;
const SEL_KISI = 0.002; // sekitar 220 meter

/** Jarak garis lurus dalam meter. Hanya dipakai sebagai saringan awal kandidat. */
export function jarakLurus(a: Titik, b: Titik): number {
  const p1 = (a.lat * Math.PI) / 180;
  const p2 = (b.lat * Math.PI) / 180;
  const dp = p2 - p1;
  const dl = ((b.lon - a.lon) * Math.PI) / 180;
  const s = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * R_BUMI * Math.asin(Math.sqrt(s));
}

const kunciKisi = (lon: number, lat: number) =>
  Math.round(lon / SEL_KISI) * 100000 + Math.round(lat / SEL_KISI);

let grafTersimpan: Promise<Graf> | null = null;

/** Unduh dan bongkar graf sekali saja; pemanggilan berikutnya memakai yang sama. */
export function muatGraf(): Promise<Graf> {
  if (grafTersimpan) return grafTersimpan;
  grafTersimpan = fetch("/data/rute.json")
    .then((r) => {
      if (!r.ok) throw new Error(`Gagal memuat jaringan jalan (${r.status})`);
      return r.json() as Promise<Berkas>;
    })
    .then((b) => {
      const n = b.lon.length;
      const lon = new Float64Array(n);
      const lat = new Float64Array(n);
      let x = 0;
      let y = 0;
      for (let i = 0; i < n; i++) {
        x += b.lon[i];
        y += b.lat[i];
        lon[i] = x / b.skala;
        lat[i] = y / b.skala;
      }
      const ruas = [];
      let a = 0;
      for (let i = 0; i < b.ruas.length; i += 3) {
        a += b.ruas[i];
        ruas.push({ a, b: b.ruas[i + 1], kelas: b.ruas[i + 2] >> 1, satuArah: (b.ruas[i + 2] & 1) === 1 });
      }
      // Tanpa indeks kisi, mencocokkan 672 fasilitas ke simpul terdekat berarti
      // 81 juta perbandingan; dengan kisi tinggal memeriksa sel sekitarnya.
      const kisi = new Map<number, number[]>();
      for (let i = 0; i < n; i++) {
        const k = kunciKisi(lon[i], lat[i]);
        const isi = kisi.get(k);
        if (isi) isi.push(i);
        else kisi.set(k, [i]);
      }
      return { lon, lat, ruas, kelas: b.kelas, kisi };
    })
    .catch((e) => {
      grafTersimpan = null; // percobaan berikutnya tidak memakai kegagalan yang sama
      throw e;
    });
  return grafTersimpan;
}

type Jaringan = {
  awal: Int32Array;
  tujuan: Int32Array;
  meter: Float32Array;
  detik: Float32Array;
  adaRuas: Uint8Array;
};
const jaringanModa = new Map<Moda, Jaringan>();

/** Daftar ketetanggaan untuk satu moda; hasilnya disimpan agar tidak diulang. */
function jaringan(g: Graf, moda: Moda): Jaringan {
  const siap = jaringanModa.get(moda);
  if (siap) return siap;

  const { larang, kecepatan, patuhSatuArah } = ATURAN[moda];
  const n = g.lon.length;
  const arah: { dari: number; ke: number; m: number; d: number }[] = [];

  for (const r of g.ruas) {
    const nama = g.kelas[r.kelas];
    if (larang.includes(nama)) continue;
    const m = jarakLurus({ lat: g.lat[r.a], lon: g.lon[r.a] }, { lat: g.lat[r.b], lon: g.lon[r.b] });
    const kmh = kecepatan ?? KECEPATAN_MOBIL[nama] ?? 20;
    const d = m / (kmh / 3.6);
    arah.push({ dari: r.a, ke: r.b, m, d });
    if (!(patuhSatuArah && r.satuArah)) arah.push({ dari: r.b, ke: r.a, m, d });
  }

  const awal = new Int32Array(n + 1);
  for (const e of arah) awal[e.dari + 1]++;
  for (let i = 0; i < n; i++) awal[i + 1] += awal[i];
  const tujuan = new Int32Array(arah.length);
  const meter = new Float32Array(arah.length);
  const detik = new Float32Array(arah.length);
  const isi = new Int32Array(n);
  const adaRuas = new Uint8Array(n);
  for (const e of arah) {
    const p = awal[e.dari] + isi[e.dari]++;
    tujuan[p] = e.ke;
    meter[p] = e.m;
    detik[p] = e.d;
    adaRuas[e.dari] = 1;
    adaRuas[e.ke] = 1;
  }
  const hasil = { awal, tujuan, meter, detik, adaRuas };
  jaringanModa.set(moda, hasil);
  return hasil;
}

/** Simpul jaringan terdekat dari sebuah titik, lewat indeks kisi. */
function simpulTerdekat(g: Graf, j: Jaringan, t: Titik): { simpul: number; sisaM: number } {
  let terbaik = -1;
  let kuadratTerbaik = Infinity;
  const kosLat = Math.cos((t.lat * Math.PI) / 180);
  for (let cincin = 0; cincin <= 12 && terbaik < 0; cincin++) {
    for (let dx = -cincin; dx <= cincin; dx++) {
      for (let dy = -cincin; dy <= cincin; dy++) {
        // Hanya tepi cincin yang baru; bagian dalamnya sudah diperiksa.
        if (cincin > 0 && Math.abs(dx) !== cincin && Math.abs(dy) !== cincin) continue;
        const isi = g.kisi.get(kunciKisi(t.lon + dx * SEL_KISI, t.lat + dy * SEL_KISI));
        if (!isi) continue;
        for (const i of isi) {
          if (!j.adaRuas[i]) continue;
          const ex = (g.lon[i] - t.lon) * kosLat;
          const ey = g.lat[i] - t.lat;
          const d = ex * ex + ey * ey;
          if (d < kuadratTerbaik) {
            kuadratTerbaik = d;
            terbaik = i;
          }
        }
      }
    }
  }
  if (terbaik < 0) return { simpul: -1, sisaM: 0 };
  return { simpul: terbaik, sisaM: jarakLurus(t, { lat: g.lat[terbaik], lon: g.lon[terbaik] }) };
}

/** Antrean prioritas biner seadanya; cukup untuk graf sebesar ini. */
class Antrean {
  private s: number[] = [];
  private v: number[] = [];
  get kosong() {
    return this.s.length === 0;
  }
  dorong(simpul: number, nilai: number) {
    this.s.push(simpul);
    this.v.push(nilai);
    let i = this.s.length - 1;
    while (i > 0) {
      const induk = (i - 1) >> 1;
      if (this.v[induk] <= this.v[i]) break;
      this.tukar(i, induk);
      i = induk;
    }
  }
  ambil(): number {
    const atas = this.s[0];
    const s = this.s.pop()!;
    const v = this.v.pop()!;
    if (this.s.length) {
      this.s[0] = s;
      this.v[0] = v;
      let i = 0;
      for (;;) {
        const ki = 2 * i + 1;
        const ka = ki + 1;
        let kecil = i;
        if (ki < this.s.length && this.v[ki] < this.v[kecil]) kecil = ki;
        if (ka < this.s.length && this.v[ka] < this.v[kecil]) kecil = ka;
        if (kecil === i) break;
        this.tukar(i, kecil);
        i = kecil;
      }
    }
    return atas;
  }
  private tukar(i: number, j: number) {
    [this.s[i], this.s[j]] = [this.s[j], this.s[i]];
    [this.v[i], this.v[j]] = [this.v[j], this.v[i]];
  }
}

export type Jangkauan = {
  g: Graf;
  j: Jaringan;
  moda: Moda;
  asal: Titik;
  simpulAsal: number;
  sisaAwalM: number;
  jarak: Float64Array; // meter dari asal ke tiap simpul, Infinity bila tak terjangkau
  waktu: Float64Array; // detik sepanjang jalur terpendek yang sama
  sebelum: Int32Array;
  batasM: number; // Infinity bila tanpa batas
};

/**
 * Satu kali Dijkstra dari titik asal memberi jarak jaringan ke SELURUH simpul
 * sekaligus. Inilah pengganti distance matrix: tidak ada permintaan per
 * fasilitas, dan batas jangkauan dipakai langsung sebagai pemotong pencarian.
 */
export async function hitungJangkauan(
  asal: Titik,
  moda: Moda,
  batasM = Infinity
): Promise<Jangkauan | null> {
  const g = await muatGraf();
  const j = jaringan(g, moda);
  const { simpul: simpulAsal, sisaM: sisaAwalM } = simpulTerdekat(g, j, asal);
  if (simpulAsal < 0) return null;

  const n = g.lon.length;
  const jarak = new Float64Array(n).fill(Infinity);
  const waktu = new Float64Array(n).fill(Infinity);
  const sebelum = new Int32Array(n).fill(-1);
  const selesai = new Uint8Array(n);
  const antre = new Antrean();
  jarak[simpulAsal] = 0;
  waktu[simpulAsal] = 0;
  antre.dorong(simpulAsal, 0);

  const sisa = Math.max(0, batasM - sisaAwalM);
  while (!antre.kosong) {
    const u = antre.ambil();
    if (selesai[u]) continue;
    selesai[u] = 1;
    if (jarak[u] > sisa) break; // di luar batas jangkauan, sisanya pasti lebih jauh
    for (let p = j.awal[u]; p < j.awal[u + 1]; p++) {
      const v = j.tujuan[p];
      const baru = jarak[u] + j.meter[p];
      if (baru < jarak[v] && baru <= sisa) {
        jarak[v] = baru;
        waktu[v] = waktu[u] + j.detik[p];
        sebelum[v] = u;
        antre.dorong(v, baru);
      }
    }
  }
  return { g, j, moda, asal, simpulAsal, sisaAwalM, jarak, waktu, sebelum, batasM };
}

/**
 * Jarak tempuh dari asal ke sebuah titik tujuan, memakai hasil Dijkstra yang
 * sudah ada. Mengembalikan null bila tujuan di luar jangkauan.
 */
export function jarakTempuh(
  jk: Jangkauan,
  tujuan: Titik
): { jarakM: number; durasiDetik: number } | null {
  const { simpul, sisaM } = simpulTerdekat(jk.g, jk.j, tujuan);
  if (simpul < 0 || !isFinite(jk.jarak[simpul])) return null;
  const jarakM = jk.sisaAwalM + jk.jarak[simpul] + sisaM;
  if (jarakM > jk.batasM) return null;
  const kmh = ATURAN[jk.moda].kecepatan ?? 20;
  const sisaTotal = jk.sisaAwalM + sisaM;
  return { jarakM, durasiDetik: jk.waktu[simpul] + sisaTotal / (kmh / 3.6) };
}

/** Geometri, jarak, dan durasi rute dari asal ke satu tujuan. */
export function jalurKe(jk: Jangkauan, tujuan: Titik): HasilRute | null {
  const { simpul, sisaM } = simpulTerdekat(jk.g, jk.j, tujuan);
  if (simpul < 0 || !isFinite(jk.jarak[simpul])) return null;

  const urut: number[] = [];
  for (let s = simpul; s !== -1; s = jk.sebelum[s]) urut.push(s);
  urut.reverse();
  if (urut[0] !== jk.simpulAsal) return null;

  let jarakM = 0;
  let durasiDetik = 0;
  for (let i = 1; i < urut.length; i++) {
    const u = urut[i - 1];
    const v = urut[i];
    for (let p = jk.j.awal[u]; p < jk.j.awal[u + 1]; p++) {
      if (jk.j.tujuan[p] === v) {
        jarakM += jk.j.meter[p];
        durasiDetik += jk.j.detik[p];
        break;
      }
    }
  }
  // Penggal dari titik asli ke jalan terdekat ikut dihitung agar angkanya tidak
  // lebih kecil daripada kenyataan; kecepatannya memakai kecepatan moda.
  const kmh = ATURAN[jk.moda].kecepatan ?? 20;
  const sisaTotal = jk.sisaAwalM + sisaM;
  return {
    titik: [
      [jk.asal.lat, jk.asal.lon],
      ...urut.map((i) => [jk.g.lat[i], jk.g.lon[i]] as [number, number]),
      [tujuan.lat, tujuan.lon],
    ],
    jarakM: jarakM + sisaTotal,
    durasiDetik: durasiDetik + sisaTotal / (kmh / 3.6),
  };
}

/**
 * Area jangkauan: poligon yang menutupi jalan yang benar-benar terjangkau
 * dalam batas jarak. Simpul terjangkau dirasterkan ke kisi, sel yang terisi
 * dilebarkan satu langkah supaya koridor jalan menyatu jadi bidang, lalu tepi
 * bidangnya ditelusuri jadi cincin. Bukan lingkaran, dan bentuknya mengikuti
 * jalan yang ada.
 */
export function areaJangkauan(jk: Jangkauan): [number, number][][] {
  const sisa = Math.max(0, jk.batasM - jk.sisaAwalM);
  if (!isFinite(sisa) || sisa <= 0) return [];
  // Sel diskalakan terhadap batas: cukup halus untuk 1 km, tidak terlalu berat untuk 10 km.
  const selM = Math.min(220, Math.max(45, sisa / 45));
  const derajatLat = selM / 111320;
  const derajatLon = selM / (111320 * Math.cos((jk.asal.lat * Math.PI) / 180));

  const terisi = new Set<number>();
  const KOLOM = 100000;
  for (let i = 0; i < jk.jarak.length; i++) {
    if (!isFinite(jk.jarak[i]) || jk.jarak[i] > sisa) continue;
    const cx = Math.round((jk.g.lon[i] - jk.asal.lon) / derajatLon);
    const cy = Math.round((jk.g.lat[i] - jk.asal.lat) / derajatLat);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) terisi.add((cx + dx) * KOLOM + (cy + dy));
    }
  }
  if (terisi.size < 4) return [];

  // Tepi sel yang tetangganya kosong, berlawanan arah jarum jam (isi di kiri).
  const tepi = new Map<string, [number, number]>();
  const simpulKe = (x: number, y: number) => `${x},${y}`;
  for (const sel of terisi) {
    const cx = Math.round(sel / KOLOM);
    const cy = sel - cx * KOLOM;
    if (!terisi.has((cx) * KOLOM + (cy - 1))) tepi.set(simpulKe(cx, cy), [cx + 1, cy]);
    if (!terisi.has((cx + 1) * KOLOM + cy)) tepi.set(simpulKe(cx + 1, cy), [cx + 1, cy + 1]);
    if (!terisi.has((cx) * KOLOM + (cy + 1))) tepi.set(simpulKe(cx + 1, cy + 1), [cx, cy + 1]);
    if (!terisi.has((cx - 1) * KOLOM + cy)) tepi.set(simpulKe(cx, cy + 1), [cx, cy]);
  }

  const cincin: [number, number][][] = [];
  while (tepi.size) {
    const mulai = tepi.keys().next().value as string;
    const jalur: [number, number][] = [];
    let kini = mulai;
    for (let langkah = 0; langkah < 200000; langkah++) {
      const lanjut = tepi.get(kini);
      if (!lanjut) break;
      tepi.delete(kini);
      const [x, y] = lanjut;
      jalur.push([jk.asal.lat + y * derajatLat, jk.asal.lon + x * derajatLon]);
      kini = simpulKe(x, y);
      if (kini === mulai) break;
    }
    if (jalur.length > 6) cincin.push(jalur);
  }
  // Cincin terbesar dulu, supaya Leaflet menggambar lubang di atas bidang luar.
  return cincin.sort((a, b) => b.length - a.length).slice(0, 6);
}

/** Rute langsung antara dua titik bebas. */
export async function cariRute(dari: Titik, ke: Titik, moda: Moda): Promise<HasilRute | null> {
  const jk = await hitungJangkauan(dari, moda);
  if (!jk) return null;
  return jalurKe(jk, ke);
}

export function formatJarak(m: number): string {
  return m < 1000
    ? `${Math.round(m / 10) * 10} m`
    : `${(m / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`;
}

export function formatDurasi(detik: number): string {
  const menit = Math.round(detik / 60);
  if (menit < 60) return `${Math.max(1, menit)} menit`;
  const jam = Math.floor(menit / 60);
  const sisa = menit % 60;
  return sisa ? `${jam} jam ${sisa} menit` : `${jam} jam`;
}

export const LABEL_MODA: Record<Moda, string> = {
  kaki: "berjalan kaki",
  sepeda: "bersepeda",
  mobil: "berkendara",
};
