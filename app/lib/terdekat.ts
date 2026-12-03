// Daftar fasilitas publik untuk panel "Terdekat" di halaman peta.
// Sumbernya berkas yang sama dengan layer titik di peta, jadi tidak ada data
// baru dan tidak mungkin berbeda dengan yang tergambar.

import { SIMBOL_FASKES, SIMBOL_SEKOLAH, type SimbolTitik } from "./simbol";
import { jarakLurus, jarakTempuh, type Jangkauan, type Titik } from "./rute";

export type Fasilitas = {
  id: string;
  nama: string;
  jenis: string; // puskesmas | rs | klinik | sd | smp | sma_smk
  kelurahan: string;
  kecamatan: string;
  lat: number;
  lon: number;
  kualitas?: string; // baik | terverifikasi | fallback | meragukan
};

export type FasilitasBerjarak = Fasilitas & {
  jarakLurusM: number;
  jarakTempuhM: number;
  durasiDetik: number;
};

/** Kategori hanya memuat jenis yang benar-benar ada isinya pada kedua berkas. */
export const KATEGORI = [
  { nilai: "semua", label: "Semua Fasilitas" },
  { nilai: "puskesmas", label: SIMBOL_FASKES.puskesmas.label },
  { nilai: "rs", label: SIMBOL_FASKES.rs.label },
  { nilai: "klinik", label: SIMBOL_FASKES.klinik.label },
  { nilai: "sd", label: SIMBOL_SEKOLAH.sd.label },
  { nilai: "smp", label: SIMBOL_SEKOLAH.smp.label },
  { nilai: "sma_smk", label: SIMBOL_SEKOLAH.sma_smk.label },
] as const;

export const RADIUS_PILIHAN = [1000, 3000, 5000, 10000] as const;

export function simbolFasilitas(jenis: string): SimbolTitik {
  return SIMBOL_FASKES[jenis] ?? SIMBOL_SEKOLAH[jenis] ?? SIMBOL_FASKES.klinik;
}

type FiturTitik = {
  geometry: { type: string; coordinates: [number, number] };
  properties: { nama?: string; jenis?: string; kelurahan?: string; kecamatan?: string; kualitas?: string };
};

function ambil(url: string, awalan: string): Promise<Fasilitas[]> {
  return fetch(url)
    .then((r) => {
      if (!r.ok) throw new Error(`Gagal memuat ${url} (${r.status})`);
      return r.json() as Promise<{ features: FiturTitik[] }>;
    })
    .then((fc) =>
      fc.features
        .filter((f) => f.geometry?.type === "Point")
        .map((f, i) => ({
          id: `${awalan}-${i}`,
          nama: f.properties.nama ?? "Tanpa nama",
          jenis: f.properties.jenis ?? "klinik",
          kelurahan: f.properties.kelurahan ?? "",
          kecamatan: f.properties.kecamatan ?? "",
          kualitas: f.properties.kualitas,
          lon: f.geometry.coordinates[0],
          lat: f.geometry.coordinates[1],
        }))
    );
}

let tersimpan: Promise<Fasilitas[]> | null = null;

/** Unduh kedua berkas titik sekali saja lalu gabungkan jadi satu daftar. */
export function muatFasilitas(): Promise<Fasilitas[]> {
  if (tersimpan) return tersimpan;
  tersimpan = Promise.all([
    ambil("/data/faskes.geojson", "fk"),
    ambil("/data/sekolah.geojson", "sk"),
  ])
    .then(([a, b]) => [...a, ...b])
    .catch((e) => {
      tersimpan = null;
      throw e;
    });
  return tersimpan;
}

/**
 * Saring menurut kategori lalu ukur jarak tempuh lewat jaringan jalan.
 *
 * Jarak garis lurus hanya dipakai sebagai saringan awal: jarak jaringan tidak
 * pernah lebih pendek daripada garis lurus, jadi fasilitas yang garis lurusnya
 * sudah melebihi batas pasti tidak terjangkau dan tidak perlu diukur. Sisanya
 * diukur satu per satu terhadap hasil Dijkstra yang sudah ada, tanpa
 * permintaan tambahan ke mana pun.
 */
export function cariTerdekat(
  jk: Jangkauan,
  semua: Fasilitas[],
  kategori: string
): FasilitasBerjarak[] {
  const hasil: FasilitasBerjarak[] = [];
  for (const f of semua) {
    if (kategori !== "semua" && f.jenis !== kategori) continue;
    const lurus = jarakLurus(jk.asal, f);
    if (lurus > jk.batasM) continue;
    const tempuh = jarakTempuh(jk, f);
    if (!tempuh) continue; // di luar batas jalan, atau tidak terhubung
    hasil.push({
      ...f,
      jarakLurusM: lurus,
      jarakTempuhM: tempuh.jarakM,
      durasiDetik: tempuh.durasiDetik,
    });
  }
  return hasil.sort((a, b) => a.jarakTempuhM - b.jarakTempuhM);
}

/**
 * Kelurahan tempat sebuah titik berada, diuji langsung terhadap poligon batas
 * yang sudah dimuat halaman. Tidak memanggil layanan geocoding mana pun.
 */
export function kelurahanDiTitik(
  t: Titik,
  fitur: { geometry: unknown; properties: { kelurahan?: string; kecamatan?: string } }[]
): { kelurahan: string; kecamatan: string } | null {
  for (const f of fitur) {
    if (didalam(t, f.geometry)) {
      return { kelurahan: f.properties.kelurahan ?? "", kecamatan: f.properties.kecamatan ?? "" };
    }
  }
  return null;
}

function didalam(t: Titik, geom: unknown): boolean {
  const g = geom as { type?: string; coordinates?: number[][][] | number[][][][] };
  if (g.type === "Polygon") return cincinMemuat(t, g.coordinates as number[][][]);
  if (g.type === "MultiPolygon") {
    return (g.coordinates as number[][][][]).some((p) => cincinMemuat(t, p));
  }
  return false;
}

// Uji titik-dalam-poligon dengan pencacahan perpotongan sinar; cincin pertama
// adalah batas luar, sisanya lubang.
function cincinMemuat(t: Titik, cincin: number[][][]): boolean {
  if (!cincin.length || !sinarMemotong(t, cincin[0])) return false;
  for (let i = 1; i < cincin.length; i++) {
    if (sinarMemotong(t, cincin[i])) return false;
  }
  return true;
}

function sinarMemotong(t: Titik, titikCincin: number[][]): boolean {
  let di = false;
  for (let i = 0, j = titikCincin.length - 1; i < titikCincin.length; j = i++) {
    const [xi, yi] = titikCincin[i];
    const [xj, yj] = titikCincin[j];
    if (yi > t.lat !== yj > t.lat && t.lon < ((xj - xi) * (t.lat - yi)) / (yj - yi) + xi) {
      di = !di;
    }
  }
  return di;
}
