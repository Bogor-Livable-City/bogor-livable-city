// Daftar fasilitas publik untuk panel "Terdekat" di halaman peta.
// Sumbernya berkas yang sama dengan layer titik di peta, jadi tidak ada data
// baru dan tidak mungkin berbeda dengan yang tergambar.

import { SIMBOL_FASKES, SIMBOL_SEKOLAH, type SimbolTitik } from "./simbol";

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

const PIN_LOKASI = "M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z";

const SIMBOL_LAIN: Record<string, SimbolTitik> = {
  jalan: { label: "Nama jalan", warna: "#2563EB", path: PIN_LOKASI },
  koordinat: { label: "Titik koordinat", warna: "#2563EB", path: PIN_LOKASI },
};

export function simbolFasilitas(jenis: string): SimbolTitik {
  return SIMBOL_FASKES[jenis] ?? SIMBOL_SEKOLAH[jenis] ?? SIMBOL_LAIN[jenis] ?? SIMBOL_FASKES.klinik;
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
