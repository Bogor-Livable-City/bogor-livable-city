// Pencarian rute di sisi peramban memakai jaringan jalan OpenStreetMap yang
// sudah dipadatkan oleh gis/build-rute.py menjadi public/data/rute.json.
//
// Tidak ada layanan rute pihak ketiga di sini. Aplikasi yang terbit tetap
// statis tanpa kunci API, dan rutenya tetap jalan meski jaringan luar mati.

export type Moda = "kaki" | "sepeda" | "mobil";
export type Titik = { lat: number; lon: number };

export type HasilRute = {
  titik: [number, number][]; // [lat, lon], siap dipakai Leaflet
  jarakM: number;
  durasiDetik: number;
};

type Berkas = {
  skala: number;
  kelas: string[];
  lon: number[];
  lat: number[];
  ruas: number[];
};

type Graf = {
  lon: Float64Array;
  lat: Float64Array;
  ruas: { a: number; b: number; kelas: number; satuArah: boolean }[];
  kelas: string[];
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

/** Jarak garis lurus dalam meter. Dipakai untuk saringan radius dan urutan daftar. */
export function jarakLurus(a: Titik, b: Titik): number {
  const p1 = (a.lat * Math.PI) / 180;
  const p2 = (b.lat * Math.PI) / 180;
  const dp = p2 - p1;
  const dl = ((b.lon - a.lon) * Math.PI) / 180;
  const s =
    Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * R_BUMI * Math.asin(Math.sqrt(s));
}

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
        ruas.push({
          a,
          b: b.ruas[i + 1],
          kelas: b.ruas[i + 2] >> 1,
          satuArah: (b.ruas[i + 2] & 1) === 1,
        });
      }
      return { lon, lat, ruas, kelas: b.kelas };
    })
    .catch((e) => {
      grafTersimpan = null; // biar percobaan berikutnya tidak memakai kegagalan yang sama
      throw e;
    });
  return grafTersimpan;
}

type Jaringan = { awal: Int32Array; tujuan: Int32Array; bobot: Float32Array; adaRuas: Uint8Array };
const jaringanModa = new Map<Moda, Jaringan>();

/** Susun daftar ketetanggaan untuk satu moda; hasilnya disimpan agar tidak diulang. */
function jaringan(g: Graf, moda: Moda): Jaringan {
  const siap = jaringanModa.get(moda);
  if (siap) return siap;

  const { larang, kecepatan, patuhSatuArah } = ATURAN[moda];
  const n = g.lon.length;
  const arah: { dari: number; ke: number; detik: number }[] = [];

  for (const r of g.ruas) {
    const nama = g.kelas[r.kelas];
    if (larang.includes(nama)) continue;
    const meter = jarakLurus(
      { lat: g.lat[r.a], lon: g.lon[r.a] },
      { lat: g.lat[r.b], lon: g.lon[r.b] }
    );
    const kmh = kecepatan ?? KECEPATAN_MOBIL[nama] ?? 20;
    const detik = meter / (kmh / 3.6);
    arah.push({ dari: r.a, ke: r.b, detik });
    if (!(patuhSatuArah && r.satuArah)) arah.push({ dari: r.b, ke: r.a, detik });
  }

  const hitung = new Int32Array(n + 1);
  for (const e of arah) hitung[e.dari + 1]++;
  for (let i = 0; i < n; i++) hitung[i + 1] += hitung[i];
  const awal = hitung;
  const tujuan = new Int32Array(arah.length);
  const bobot = new Float32Array(arah.length);
  const isi = new Int32Array(n);
  const adaRuas = new Uint8Array(n);
  for (const e of arah) {
    const p = awal[e.dari] + isi[e.dari]++;
    tujuan[p] = e.ke;
    bobot[p] = e.detik;
    adaRuas[e.dari] = 1;
    adaRuas[e.ke] = 1;
  }
  const hasil = { awal, tujuan, bobot, adaRuas };
  jaringanModa.set(moda, hasil);
  return hasil;
}

// shortcut: pemindaian lurus atas 121 ribu simpul, sekitar 2 ms sekali panggil.
// Ganti dengan indeks kisi kalau nanti dipanggil puluhan kali per interaksi.
function simpulTerdekat(g: Graf, j: Jaringan, t: Titik): number {
  let terbaik = -1;
  let jarakTerbaik = Infinity;
  const kosLat = Math.cos((t.lat * Math.PI) / 180);
  for (let i = 0; i < g.lon.length; i++) {
    if (!j.adaRuas[i]) continue;
    const dx = (g.lon[i] - t.lon) * kosLat;
    const dy = g.lat[i] - t.lat;
    const d = dx * dx + dy * dy;
    if (d < jarakTerbaik) {
      jarakTerbaik = d;
      terbaik = i;
    }
  }
  return terbaik;
}

/** Antrean prioritas biner seadanya; cukup untuk graf sebesar ini. */
class Antrean {
  private simpul: number[] = [];
  private nilai: number[] = [];
  get kosong() {
    return this.simpul.length === 0;
  }
  dorong(s: number, v: number) {
    this.simpul.push(s);
    this.nilai.push(v);
    let i = this.simpul.length - 1;
    while (i > 0) {
      const induk = (i - 1) >> 1;
      if (this.nilai[induk] <= this.nilai[i]) break;
      this.tukar(i, induk);
      i = induk;
    }
  }
  ambil(): number {
    const atas = this.simpul[0];
    const s = this.simpul.pop()!;
    const v = this.nilai.pop()!;
    if (this.simpul.length) {
      this.simpul[0] = s;
      this.nilai[0] = v;
      let i = 0;
      for (;;) {
        const ki = 2 * i + 1;
        const ka = ki + 1;
        let kecil = i;
        if (ki < this.simpul.length && this.nilai[ki] < this.nilai[kecil]) kecil = ki;
        if (ka < this.simpul.length && this.nilai[ka] < this.nilai[kecil]) kecil = ka;
        if (kecil === i) break;
        this.tukar(i, kecil);
        i = kecil;
      }
    }
    return atas;
  }
  private tukar(i: number, j: number) {
    [this.simpul[i], this.simpul[j]] = [this.simpul[j], this.simpul[i]];
    [this.nilai[i], this.nilai[j]] = [this.nilai[j], this.nilai[i]];
  }
}

/**
 * Cari rute tercepat dari satu titik ke titik lain mengikuti jaringan jalan.
 * Mengembalikan null bila kedua titik tidak terhubung pada moda tersebut.
 */
export async function cariRute(dari: Titik, ke: Titik, moda: Moda): Promise<HasilRute | null> {
  const g = await muatGraf();
  const j = jaringan(g, moda);
  const asal = simpulTerdekat(g, j, dari);
  const tujuan = simpulTerdekat(g, j, ke);
  if (asal < 0 || tujuan < 0) return null;

  const n = g.lon.length;
  const biaya = new Float64Array(n).fill(Infinity);
  const sebelum = new Int32Array(n).fill(-1);
  const selesai = new Uint8Array(n);
  const antre = new Antrean();
  biaya[asal] = 0;
  antre.dorong(asal, 0);

  while (!antre.kosong) {
    const u = antre.ambil();
    if (selesai[u]) continue;
    selesai[u] = 1;
    if (u === tujuan) break;
    for (let p = j.awal[u]; p < j.awal[u + 1]; p++) {
      const v = j.tujuan[p];
      const baru = biaya[u] + j.bobot[p];
      if (baru < biaya[v]) {
        biaya[v] = baru;
        sebelum[v] = u;
        antre.dorong(v, baru);
      }
    }
  }
  if (!selesai[tujuan]) return null;

  const jalur: number[] = [];
  for (let s = tujuan; s !== -1; s = sebelum[s]) jalur.push(s);
  jalur.reverse();

  const titik = jalur.map((i) => [g.lat[i], g.lon[i]] as [number, number]);
  // Jarak dihitung ulang dari geometrinya, bukan dari bobot, karena bobotnya detik.
  let jarakM = 0;
  for (let i = 1; i < jalur.length; i++) {
    jarakM += jarakLurus(
      { lat: g.lat[jalur[i - 1]], lon: g.lon[jalur[i - 1]] },
      { lat: g.lat[jalur[i]], lon: g.lon[jalur[i]] }
    );
  }
  // Jarak berjalan kaki dari titik asli ke jalan terdekat ikut dihitung supaya
  // angkanya tidak lebih kecil daripada kenyataan.
  const sisaAwal = jarakLurus(dari, { lat: g.lat[asal], lon: g.lon[asal] });
  const sisaAkhir = jarakLurus(ke, { lat: g.lat[tujuan], lon: g.lon[tujuan] });
  const kmhJalan = ATURAN[moda].kecepatan ?? 20;

  return {
    titik: [[dari.lat, dari.lon], ...titik, [ke.lat, ke.lon]],
    jarakM: jarakM + sisaAwal + sisaAkhir,
    durasiDetik: biaya[tujuan] + (sisaAwal + sisaAkhir) / (kmhJalan / 3.6),
  };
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
