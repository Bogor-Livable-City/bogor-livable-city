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
  // Di OSM Indonesia, "trunk" adalah jalan nasional/arteri kota (Pajajaran, Sholeh Iskandar), bukan tol.
  kaki: { larang: ["motorway"], kecepatan: 4.5, patuhSatuArah: false },
  sepeda: { larang: ["motorway", "steps"], kecepatan: 12, patuhSatuArah: true },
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

/** Kandidat simpul terdekat lewat indeks kisi agar tidak terjebak di lajur satu arah atau batas sel. */
function simpulSekitar(g: Graf, j: Jaringan, t: Titik): { simpul: number; sisaM: number }[] {
  const kandidat: { simpul: number; d2: number }[] = [];
  const kosLat = Math.cos((t.lat * Math.PI) / 180);
  let batasCincin = 12;
  for (let cincin = 0; cincin <= batasCincin; cincin++) {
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
          kandidat.push({ simpul: i, d2: ex * ex + ey * ey });
        }
      }
    }
    // Periksa satu cincin lagi setelah ketemu agar simpul terdekat di sel tetangga tidak terlewat.
    if (kandidat.length > 0 && batasCincin === 12) batasCincin = Math.min(12, cincin + 1);
  }
  if (kandidat.length === 0) return [];
  kandidat.sort((a, b) => a.d2 - b.d2);
  const hasil: { simpul: number; sisaM: number }[] = [];
  const minM = jarakLurus(t, { lat: g.lat[kandidat[0].simpul], lon: g.lon[kandidat[0].simpul] });
  for (let idx = 0; idx < kandidat.length && hasil.length < 32; idx++) {
    const s = kandidat[idx].simpul;
    const sisaM = idx === 0 ? minM : jarakLurus(t, { lat: g.lat[s], lon: g.lon[s] });
    if (idx > 0 && sisaM > minM + 80) break;
    hasil.push({ simpul: s, sisaM });
  }
  return hasil;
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
  const awalKandidat = simpulSekitar(g, j, asal);
  if (awalKandidat.length === 0) return null;

  const n = g.lon.length;
  const jarak = new Float64Array(n).fill(Infinity);
  const waktu = new Float64Array(n).fill(Infinity);
  const sebelum = new Int32Array(n).fill(-1);
  const selesai = new Uint8Array(n);
  const antre = new Antrean();
  const msAkses = (ATURAN[moda].kecepatan ?? 20) / 3.6;
  for (const { simpul, sisaM } of awalKandidat) {
    if (sisaM < jarak[simpul] && sisaM <= batasM) {
      jarak[simpul] = sisaM;
      waktu[simpul] = sisaM / msAkses;
      antre.dorong(simpul, sisaM);
    }
  }

  while (!antre.kosong) {
    const u = antre.ambil();
    if (selesai[u]) continue;
    selesai[u] = 1;
    if (jarak[u] > batasM) break; // di luar batas jangkauan, sisanya pasti lebih jauh
    for (let p = j.awal[u]; p < j.awal[u + 1]; p++) {
      const v = j.tujuan[p];
      const baru = jarak[u] + j.meter[p];
      if (baru < jarak[v] && baru <= batasM) {
        jarak[v] = baru;
        waktu[v] = waktu[u] + j.detik[p];
        sebelum[v] = u;
        antre.dorong(v, baru);
      }
    }
  }
  const { simpul: simpulAsal, sisaM: sisaAwalM } = awalKandidat[0];
  return { g, j, moda, asal, simpulAsal, sisaAwalM, jarak, waktu, sebelum, batasM };
}


/** Geometri, jarak, dan durasi rute dari asal ke satu tujuan. */
export function jalurKe(jk: Jangkauan, tujuan: Titik): HasilRute | null {
  const kandidat = simpulSekitar(jk.g, jk.j, tujuan);
  let terbaik: { simpul: number; sisaM: number; totalM: number } | null = null;
  for (const c of kandidat) {
    const totalM = jk.jarak[c.simpul] + c.sisaM;
    if (isFinite(totalM) && (!terbaik || totalM < terbaik.totalM)) {
      terbaik = { ...c, totalM };
    }
  }
  if (!terbaik) return null;

  const urut: number[] = [];
  for (let s = terbaik.simpul; s !== -1; s = jk.sebelum[s]) urut.push(s);
  urut.reverse();

  // Penggal dari titik asli ke jalan terdekat ikut dihitung agar angkanya tidak
  // lebih kecil daripada kenyataan; kecepatannya memakai kecepatan moda.
  const msAkses = (ATURAN[jk.moda].kecepatan ?? 20) / 3.6;
  return {
    // Garisnya berhenti di jalan, tidak ditarik lurus sampai titik klik:
    // penggal itu memotong bangunan dan membuat rute tampak tidak ikut jalan.
    titik: urut.map((i) => [jk.g.lat[i], jk.g.lon[i]] as [number, number]),
    jarakM: terbaik.totalM,
    durasiDetik: jk.waktu[terbaik.simpul] + terbaik.sisaM / msAkses,
  };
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
