// Pencarian tempat untuk mode Rute: nama jalan, fasilitas, dan wilayah.
//
// Semuanya dicari di dalam data proyek sendiri, tanpa layanan geocoding luar.
// Konsekuensinya jelas dan disebutkan di UI: yang dapat ditemukan adalah nama
// jalan, fasilitas, kelurahan, dan kecamatan di Kota Bogor, bukan alamat
// bernomor rumah.

import { muatFasilitas, type Fasilitas } from "./terdekat";
import { jarakLurus, type Titik } from "./rute";

export type Tempat = {
  id: string;
  nama: string;
  jenis: "jalan" | "fasilitas" | "kelurahan" | "kecamatan" | "koordinat";
  keterangan: string;
  lat: number;
  lon: number;
  jenisFasilitas?: string; // puskesmas | rs | klinik | sd | smp | sma_smk
  fasilitas?: Fasilitas;
};

type BerkasJalan = { n: string; c: [number, number] }[];

let indeks: Promise<Tempat[]> | null = null;

/** Susun indeks pencarian sekali saja dari berkas yang sudah ada. */
export function muatTempat(
  wilayah: { kelurahan: string; kecamatan: string; lat: number; lon: number }[]
): Promise<Tempat[]> {
  if (indeks) return indeks;
  indeks = Promise.all([
    fetch("/data/tempat.json").then((r) => {
      if (!r.ok) throw new Error(`Gagal memuat daftar jalan (${r.status})`);
      return r.json() as Promise<BerkasJalan>;
    }),
    muatFasilitas(),
  ])
    .then(([jalan, fasilitas]) => {
      const keluar: Tempat[] = [];
      for (const w of wilayah) {
        keluar.push({
          id: `kel-${w.kelurahan}`,
          nama: w.kelurahan,
          jenis: "kelurahan",
          keterangan: `Kelurahan · ${w.kecamatan}`,
          lat: w.lat,
          lon: w.lon,
        });
      }
      for (const f of fasilitas) {
        keluar.push({
          id: `fas-${f.id}`,
          nama: f.nama,
          jenis: "fasilitas",
          keterangan: f.kelurahan ? `${f.kelurahan}, ${f.kecamatan}` : "Kota Bogor",
          lat: f.lat,
          lon: f.lon,
          jenisFasilitas: f.jenis,
          fasilitas: f,
        });
      }
      for (const j of jalan) {
        keluar.push({
          id: `jln-${j.n}`,
          nama: j.n,
          jenis: "jalan",
          keterangan: "Nama jalan",
          lat: j.c[1],
          lon: j.c[0],
        });
      }
      return keluar;
    })
    .catch((e) => {
      indeks = null;
      throw e;
    });
  return indeks;
}

// Koordinat yang diketik langsung, misalnya "-6.595, 106.797".
const POLA_KOORDINAT = /^\s*(-?\d+(?:[.,]\d+)?)\s*[,;]\s*(-?\d+(?:[.,]\d+)?)\s*$/;

export function bacaKoordinat(teks: string): Titik | null {
  const m = POLA_KOORDINAT.exec(teks);
  if (!m) return null;
  const lat = Number(m[1].replace(",", "."));
  const lon = Number(m[2].replace(",", "."));
  if (!isFinite(lat) || !isFinite(lon)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon };
}

/**
 * Cari tempat yang namanya memuat kata kunci. Yang namanya diawali kata kunci
 * didahulukan, lalu yang terdekat dari titik acuan bila ada.
 */
export function cariTempat(
  semua: Tempat[],
  kueri: string,
  acuan: Titik | null,
  batas = 8
): Tempat[] {
  const q = kueri.trim().toLowerCase();
  if (q.length < 2) return [];

  const koor = bacaKoordinat(kueri);
  const hasil: Tempat[] = koor
    ? [
        {
          id: "koor",
          nama: `${koor.lat.toFixed(5)}, ${koor.lon.toFixed(5)}`,
          jenis: "koordinat",
          keterangan: "Koordinat yang Anda ketik",
          lat: koor.lat,
          lon: koor.lon,
        },
      ]
    : [];

  const cocok = semua
    .map((t) => {
      const n = t.nama.toLowerCase();
      const posisi = n.indexOf(q);
      if (posisi < 0) return null;
      return { t, awalan: posisi === 0 ? 0 : 1, jarak: acuan ? jarakLurus(acuan, t) : 0 };
    })
    .filter((x): x is { t: Tempat; awalan: number; jarak: number } => x !== null)
    .sort((a, b) => a.awalan - b.awalan || a.jarak - b.jarak || a.t.nama.length - b.t.nama.length)
    .slice(0, batas)
    .map((x) => x.t);

  return [...hasil, ...cocok].slice(0, batas);
}
