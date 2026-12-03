"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FeatureCollection, Geometry } from "geojson";
import type { Basemap, OverlayKey, StatusLokasi, TitikSorot } from "../components/leaflet-map";
import Map3D from "../components/map-3d";
import { LegendaPeta } from "../components/legenda";
import { SelectAnimasi } from "../components/select";
import { Header, Icon } from "../components/ui";
import { districts, kelurahanData } from "../data";
import { SIMBOL_FASKES, SIMBOL_SEKOLAH } from "../lib/simbol";
import { jarakLurus } from "../lib/rute";
import {
  areaJangkauan,
  formatDurasi,
  formatJarak,
  hitungJangkauan,
  jalurKe,
  LABEL_MODA,
  muatGraf,
  type HasilRute,
  type Jangkauan,
  type Moda,
  type Titik,
} from "../lib/rute";
import {
  cariTerdekat,
  kelurahanDiTitik,
  muatFasilitas,
  simbolFasilitas,
  KATEGORI,
  RADIUS_PILIHAN,
  type Fasilitas,
  type FasilitasBerjarak,
} from "../lib/terdekat";
import { cariTempat, muatTempat, type Tempat } from "../lib/tempat";
import {
  classes,
  classify,
  dimensionKeys,
  fmt,
  slugify,
  themes,
  type KelurahanProps,
  type ThemeKey,
} from "../lib/livability";

const LeafletMap = dynamic(() => import("../components/leaflet-map"), {
  ssr: false,
  loading: () => (
    <div className="map-canvas map-status-box" role="status" aria-live="polite">
      <p>Memuat kanvas peta Kota Bogor...</p>
    </div>
  ),
});

// Grup yang punya judul tampil sebagai dropdown; sisanya jadi baris biasa.
// Item fasilitas memakai warna dari lib/simbol supaya seragam dengan titik di peta.
const OVERLAY_GROUPS: {
  judul?: string;
  items: { key: OverlayKey; label: string; symbol?: string; warna?: string }[];
}[] = [
  {
    items: [
      { key: "labels", label: "Nama dan Batas Kelurahan", symbol: "symbol-0" },
      { key: "kecamatan", label: "Nama dan Batas Kecamatan", symbol: "symbol-0" },
      { key: "jalan", label: "Jaringan Jalan", symbol: "symbol-jalan" },
    ],
  },
  {
    judul: "Fasilitas Kesehatan",
    items: [
      { key: "rs", label: SIMBOL_FASKES.rs.label, warna: SIMBOL_FASKES.rs.warna },
      { key: "puskesmas", label: SIMBOL_FASKES.puskesmas.label, warna: SIMBOL_FASKES.puskesmas.warna },
      { key: "klinik", label: SIMBOL_FASKES.klinik.label, warna: SIMBOL_FASKES.klinik.warna },
    ],
  },
  {
    judul: "Fasilitas Pendidikan",
    items: [
      { key: "sd", label: SIMBOL_SEKOLAH.sd.label, warna: SIMBOL_SEKOLAH.sd.warna },
      { key: "smp", label: SIMBOL_SEKOLAH.smp.label, warna: SIMBOL_SEKOLAH.smp.warna },
      { key: "sma_smk", label: SIMBOL_SEKOLAH.sma_smk.label, warna: SIMBOL_SEKOLAH.sma_smk.warna },
    ],
  },
];


// Tidak semua koordinat hasil survei; kolom `kualitas` dibawa dari gpkg.
const LETAK_TITIK: Record<string, string> = {
  terverifikasi: "Sudah diverifikasi",
  meragukan: "Perkiraan, hasil geocode",
  fallback: "Perkiraan dari kelurahan",
};

type HasilCari =
  | { tipe: "kelurahan"; id: string; nama: string; ket: string; nilai: string }
  | { tipe: "titik"; id: string; nama: string; ket: string; lat: number; lon: number; jenis?: string };

/** Titik wakil sebuah poligon: rata-rata cincin luarnya, cukup untuk sasaran pencarian. */
function pusatFitur(geom: Geometry): [number, number] {
  const cincin =
    geom.type === "Polygon"
      ? geom.coordinates[0]
      : geom.type === "MultiPolygon"
      ? geom.coordinates[0][0]
      : [];
  if (!cincin.length) return [-6.597, 106.799];
  let sx = 0;
  let sy = 0;
  for (const t of cincin) {
    sx += t[0];
    sy += t[1];
  }
  return [sy / cincin.length, sx / cincin.length];
}

/**
 * Kolom pencarian tempat dengan saran. Pencariannya lokal (lib/tempat.ts),
 * jadi tidak ada permintaan jaringan per ketikan; debounce tetap dipakai
 * supaya daftar saran tidak dihitung ulang pada tiap huruf.
 */
function KolomTempat({
  nilai,
  tempat,
  acuan,
  placeholder,
  onPilih,
}: {
  nilai: string;
  tempat: Tempat[] | null;
  acuan: Titik | null;
  placeholder: string;
  onPilih: (t: Tempat) => void;
}) {
  const [teks, setTeks] = useState(nilai);
  const [saran, setSaran] = useState<Tempat[]>([]);
  const [buka, setBuka] = useState(false);
  // Menyesuaikan state saat render, bukan lewat effect: nilai dari induk
  // berubah ketika titik dipilih di peta, dan kolom harus ikut.
  const [nilaiTerakhir, setNilaiTerakhir] = useState(nilai);
  if (nilai !== nilaiTerakhir) {
    setNilaiTerakhir(nilai);
    setTeks(nilai);
  }

  useEffect(() => {
    if (!buka || !tempat) return;
    const id = setTimeout(() => setSaran(cariTempat(tempat, teks, acuan)), 180);
    return () => clearTimeout(id);
  }, [teks, tempat, acuan, buka]);

  return (
    <div className="kolom-tempat">
      <input
        value={teks}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => {
          setTeks(e.target.value);
          setBuka(true);
        }}
        onFocus={() => setBuka(true)}
        onBlur={() => setTimeout(() => setBuka(false), 160)}
      />
      {buka && saran.length > 0 && (
        <div className="saran-tempat" role="listbox" aria-label="Saran tempat">
          {saran.map((t) => (
            <button
              key={t.id}
              type="button"
              role="option"
              aria-selected={false}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onPilih(t);
                setTeks(t.nama);
                setBuka(false);
              }}
            >
              <b>{t.nama}</b>
              <small>{t.keterangan}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MapPage() {
  const [panel, setPanel] = useState<"layers" | "filters" | "akses">("layers");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"2d" | "3d">("2d");
  const [theme, setTheme] = useState<ThemeKey>("skor_livable");
  const [basemap, setBasemap] = useState<Basemap>("light");
  const [fillOpacity, setFillOpacity] = useState(0.75);
  const [overlays, setOverlays] = useState<Record<OverlayKey, boolean>>({
    labels: false,
    kecamatan: true,
    rs: false,
    puskesmas: false,
    klinik: false,
    sd: false,
    smp: false,
    sma_smk: false,
    jalan: false,
  });

  const [geoData, setGeoData] = useState<FeatureCollection<
    Geometry,
    KelurahanProps
  > | null>(null);
  const [geoLoading, setGeoLoading] = useState(true);
  const [geoError, setGeoError] = useState<string | null>(null);
  // Petunjuk memudar 5 detik setelah kanvas peta benar-benar terbentuk, bukan
  // setelah geojson tiba: menggambar 68 poligon masih makan belasan detik lagi,
  // dan petunjuknya jadi hilang sebelum petanya kelihatan.
  const [petunjuk, setPetunjuk] = useState<"tampil" | "pudar" | "hilang">("tampil");
  const [petaSiap, setPetaSiap] = useState(false);
  const [selectedKode, setSelectedKode] = useState<string | null>(null);

  // Dibaca dari window, bukan useSearchParams, supaya halaman ini tidak perlu
  // dibungkus Suspense hanya demi satu parameter.
  useEffect(() => {
    const kel = new URLSearchParams(window.location.search).get("kel");
    if (!kel) return;
    const target = kelurahanData.find((k) => slugify(k.kelurahan) === kel);
    if (target) setSelectedKode(target.kode);
  }, []);

  // Pencarian & filter
  const [searchQuery, setSearchQuery] = useState("");
  const [filterKecamatan, setFilterKecamatan] = useState("Semua kecamatan");
  const [filterKelurahan, setFilterKelurahan] = useState("Semua kelurahan");
  const [filterKelas, setFilterKelas] = useState("Semua klasifikasi");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  // ---- Aksesibilitas: lokasi, jangkauan jaringan jalan, dan rute ----------
  const [modeAkses, setModeAkses] = useState<"fasilitas" | "rute">("fasilitas");
  const [lokasi, setLokasi] = useState<Titik | null>(null);
  const [labelAsal, setLabelAsal] = useState("Lokasi Saya");
  const [akurasi, setAkurasi] = useState<number | null>(null);
  const [lokasiManual, setLokasiManual] = useState(false);
  const [statusLokasi, setStatusLokasi] = useState<StatusLokasi>("diam");
  const [pesanLokasi, setPesanLokasi] = useState<string | null>(null);
  const [pilihUntuk, setPilihUntuk] = useState<"asal" | "tujuan" | null>(null);

  const [tujuan, setTujuan] = useState<Titik | null>(null);
  const [labelTujuan, setLabelTujuan] = useState("");

  const [kategori, setKategori] = useState<string>("semua");
  const [batasM, setBatasM] = useState<number>(3000);
  const [moda, setModa] = useState<Moda>("kaki");

  const [fasilitas, setFasilitas] = useState<Fasilitas[] | null>(null);
  const [daftar, setDaftar] = useState<FasilitasBerjarak[]>([]);
  const [area, setArea] = useState<[number, number][][]>([]);
  const [statusJangkauan, setStatusJangkauan] = useState<"diam" | "memuat" | "gagal">("diam");
  const [galatJangkauan, setGalatJangkauan] = useState<string | null>(null);

  const [aktif, setAktif] = useState<string | null>(null);
  const [rute, setRute] = useState<HasilRute | null>(null);
  const [statusRute, setStatusRute] = useState<"diam" | "memuat" | "gagal">("diam");
  const [galatRute, setGalatRute] = useState<string | null>(null);
  const [fokusRute, setFokusRute] = useState(0);

  // Hasil Dijkstra terakhir disimpan di ref: dipakai lihatRute tanpa membuat
  // komponen ini dirender ulang setiap kali jangkauan dihitung.
  const jangkauanRef = useRef<Jangkauan | null>(null);
  // Penanda permintaan, satu untuk tiap jenis pekerjaan. Keduanya tidak boleh
  // berbagi penanda: perubahan moda memicu hitung jangkauan DAN hitung rute,
  // dan kalau penandanya sama yang satu membatalkan yang lain.
  const tiketJangkauan = useRef(0);
  const tiketRute = useRef(0);

  const [sorot, setSorot] = useState<TitikSorot | null>(null);
  const [titikAktif, setTitikAktif] = useState<Fasilitas | null>(null);
  // Mode ukur: titik kedua diklik di peta, jaraknya ditampilkan di panel.
  const [modeUkur, setModeUkur] = useState(false);
  const [titikUkur, setTitikUkur] = useState<Titik | null>(null);

  // Izin lokasi diminta sekali saat peta dibuka, seperti aplikasi peta pada
  // umumnya, supaya titik biru langsung muncul tanpa menekan tombol apa pun.
  // Panel tidak ikut dibuka: ini hanya menandai posisi, bukan memulai pencarian.
  useEffect(() => {
    if (!("geolocation" in navigator)) return;
    let batal = false;
    void (async () => {
      try {
        // Kalau izinnya sudah pernah ditolak, jangan tanya lagi tiap kunjungan.
        const izin = await navigator.permissions?.query({ name: "geolocation" as PermissionName });
        if (izin?.state === "denied") return;
      } catch {
        // Permissions API tidak tersedia; langsung minta saja.
      }
      if (batal) return;
      setStatusLokasi("memuat");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (batal) return;
          setLokasi({ lat: pos.coords.latitude, lon: pos.coords.longitude });
          setAkurasi(pos.coords.accuracy ?? null);
          setLokasiManual(false);
          setLabelAsal("Lokasi Saya");
          setStatusLokasi("aktif");
        },
        () => {
          if (!batal) setStatusLokasi("diam");
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 300000 }
      );
    })();
    return () => {
      batal = true;
    };
  }, []);

  // Titik fasilitas baru diunduh ketika tab Aksesibilitas benar-benar dibuka.
  useEffect(() => {
    if (panel !== "akses" || fasilitas) return;
    muatFasilitas()
      .then(setFasilitas)
      .catch((e: unknown) =>
        setGalatJangkauan(e instanceof Error ? e.message : "Gagal memuat data fasilitas.")
      );
  }, [panel, fasilitas]);

  // Satu Dijkstra per perubahan asal/moda/batas memberi jarak jaringan ke
  // seluruh simpul sekaligus, sehingga daftar fasilitas, area jangkauan, dan
  // rute detail memakai hasil pencarian yang sama.
  useEffect(() => {
    const tiket = ++tiketJangkauan.current;
    let batal = false;
    void (async () => {
      // Menunggu satu microtask: badan effect selesai dulu, baru state diubah.
      await Promise.resolve();
      if (batal) return;
      if (!lokasi || panel !== "akses") {
        jangkauanRef.current = null;
        setDaftar([]);
        setArea([]);
        setStatusJangkauan("diam");
        return;
      }
      setStatusJangkauan("memuat");
      setGalatJangkauan(null);
      try {
        const jk = await hitungJangkauan(lokasi, moda, batasM);
        if (batal || tiket !== tiketJangkauan.current) return;
        if (!jk) {
          setGalatJangkauan("Tidak ada jalan di dekat titik ini.");
          setStatusJangkauan("gagal");
          return;
        }
        jangkauanRef.current = jk;
        setArea(areaJangkauan(jk));
        setDaftar(fasilitas ? cariTerdekat(jk, fasilitas, kategori) : []);
        setStatusJangkauan("diam");
      } catch (e: unknown) {
        if (batal || tiket !== tiketJangkauan.current) return;
        jangkauanRef.current = null;
        setGalatJangkauan(e instanceof Error ? e.message : "Jaringan jalan gagal dimuat.");
        setStatusJangkauan("gagal");
      }
    })();
    return () => {
      batal = true;
    };
  }, [lokasi, moda, batasM, kategori, fasilitas, panel]);

  // Nama wilayah dibaca dari poligon kelurahan yang sudah dimuat halaman,
  // jadi tidak ada panggilan ke layanan reverse geocoding mana pun.
  const wilayahSaya = useMemo(
    () => (lokasi && geoData ? kelurahanDiTitik(lokasi, geoData.features) : null),
    [lokasi, geoData]
  );

  // Indeks pencarian tempat baru disusun ketika mode Rute dibuka.
  const [tempatIdx, setTempatIdx] = useState<Tempat[] | null>(null);
  useEffect(() => {
    const perlu = (panel === "akses" && modeAkses === "rute") || searchQuery.trim().length >= 2;
    if (!perlu || tempatIdx || !geoData) return;
    const wilayah = geoData.features.map((f) => {
      const [lat, lon] = pusatFitur(f.geometry);
      return { kelurahan: f.properties.kelurahan, kecamatan: f.properties.kecamatan, lat, lon };
    });
    muatTempat(wilayah)
      .then(setTempatIdx)
      .catch(() => setTempatIdx([]));
  }, [panel, modeAkses, tempatIdx, geoData, searchQuery]);

  const namaTujuanAktif = useMemo(() => {
    if (aktif) return daftar.find((f) => f.id === aktif)?.nama ?? "Tujuan";
    return labelTujuan || "Titik tujuan";
  }, [aktif, daftar, labelTujuan]);

  useEffect(() => {
    if (panel === "akses") void muatGraf().catch(() => {});
  }, [panel]);

  const bukaTitik = useCallback((f: Fasilitas) => {
    setTitikAktif(f);
    setSelectedKode(null); // dua panel detail tidak pernah tampil bersamaan
    setModeUkur(false);
    setTitikUkur(null);
  }, []);

  const tutupTitik = useCallback(() => {
    setTitikAktif(null);
    setModeUkur(false);
    setTitikUkur(null);
  }, []);

  const bersihkanRute = useCallback(() => {
    setRute(null);
    setAktif(null);
    setStatusRute("diam");
    setGalatRute(null);
  }, []);

  const pasangAsal = useCallback(
    (t: Titik, akurasiM: number | null, manual: boolean, label: string) => {
      setLokasi(t);
      setAkurasi(akurasiM);
      setLokasiManual(manual);
      setLabelAsal(label);
      setStatusLokasi("aktif");
      setPesanLokasi(null);
      setPilihUntuk(null);
      setRute(null);
      setAktif(null);
      setGalatRute(null);
      setPanel("akses");
      setSidebarOpen(true);
    },
    []
  );

  const mintaLokasi = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setStatusLokasi("diam");
      setPesanLokasi("Peramban ini tidak menyediakan layanan lokasi.");
      setPanel("akses");
      return;
    }
    setStatusLokasi("memuat");
    setPesanLokasi(null);
    setPanel("akses");
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        pasangAsal(
          { lat: pos.coords.latitude, lon: pos.coords.longitude },
          pos.coords.accuracy ?? null,
          false,
          "Lokasi Saya"
        ),
      (err) => {
        setStatusLokasi(lokasi ? "aktif" : "diam");
        setPesanLokasi(
          err.code === err.PERMISSION_DENIED
            ? "Izin lokasi ditolak. Anda masih bisa menentukan titik sendiri di peta."
            : "Lokasi tidak dapat dideteksi. Coba lagi atau tentukan titik sendiri di peta."
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  }, [lokasi, pasangAsal]);

  /** Hitung rute ke satu tujuan. Dipakai kartu, marker, dan mode Rute. */
  const gambarRute = useCallback(
    async (ke: Titik, modaDipakai: Moda) => {
      const jk = jangkauanRef.current;
      // Angka lama dibuang dulu supaya ringkasan tidak sempat memakai jarak
      // moda sebelumnya dengan label moda yang baru.
      setRute(null);
      setStatusRute("memuat");
      setGalatRute(null);
      const tiket = ++tiketRute.current;
      try {
        // Jangkauan terbatas tidak dapat menjawab tujuan di luar batas, jadi
        // untuk mode Rute dihitung sekali lagi tanpa batas.
        const sumber =
          jk && jk.moda === modaDipakai && jk.asal === lokasi && isFinite(jk.batasM)
            ? jk
            : lokasi
            ? await hitungJangkauan(lokasi, modaDipakai)
            : null;
        if (tiket !== tiketRute.current) return;
        const hasil = sumber ? jalurKe(sumber, ke) : null;
        if (!hasil) {
          const lagi = lokasi ? await hitungJangkauan(lokasi, modaDipakai) : null;
          if (tiket !== tiketRute.current) return;
          const kedua = lagi ? jalurKe(lagi, ke) : null;
          if (!kedua) {
            setRute(null);
            setStatusRute("gagal");
            setGalatRute("Rute perjalanan tidak ditemukan. Coba pilih moda perjalanan atau titik tujuan lainnya.");
            return;
          }
          setRute(kedua);
          setStatusRute("diam");
          setFokusRute((n) => n + 1);
          return;
        }
        setRute(hasil);
        setStatusRute("diam");
        setFokusRute((n) => n + 1);
      } catch (e: unknown) {
        if (tiket !== tiketRute.current) return;
        setRute(null);
        setStatusRute("gagal");
        setGalatRute(e instanceof Error ? e.message : "Jaringan jalan gagal dimuat.");
      }
    },
    [lokasi]
  );

  /** Klik kartu atau marker fasilitas: rute langsung dihitung, tanpa tombol. */
  const pilihFasilitas = useCallback(
    (id: string) => {
      const f = daftar.find((x) => x.id === id);
      if (!f) return;
      setAktif(id);
      setTujuan(null);
      setLabelTujuan("");
      void gambarRute({ lat: f.lat, lon: f.lon }, moda);
    },
    [daftar, gambarRute, moda]
  );

  const petaDiklik = useCallback(
    (t: Titik) => {
      if (modeUkur) {
        setTitikUkur(t);
        setModeUkur(false);
        return;
      }
      if (pilihUntuk === "tujuan") {
        setTujuan(t);
        setLabelTujuan(`${t.lat.toFixed(5)}, ${t.lon.toFixed(5)}`);
        setAktif(null);
        setPilihUntuk(null);
        if (lokasi) void gambarRute(t, moda);
        return;
      }
      pasangAsal(t, null, true, `${t.lat.toFixed(5)}, ${t.lon.toFixed(5)}`);
    },
    [modeUkur, pilihUntuk, lokasi, gambarRute, pasangAsal, moda]
  );

  const gantiModa = useCallback(
    (m: Moda) => {
      setModa(m);
      // Jangkauan ikut dihitung ulang lewat effect; rute aktif disusul di sini.
      if (modeAkses === "rute" && lokasi && tujuan) {
        void gambarRute(tujuan, m);
      } else if (aktif) {
        const f = daftar.find((x) => x.id === aktif);
        if (f) void gambarRute({ lat: f.lat, lon: f.lon }, m);
      }
    },
    [modeAkses, lokasi, tujuan, aktif, daftar, gambarRute]
  );

  const tukarTitik = useCallback(() => {
    if (!lokasi || !tujuan) return;
    const a = lokasi;
    const la = labelAsal;
    setTujuan(a);
    setLabelTujuan(la);
    pasangAsal(tujuan, null, true, labelTujuan || "Titik pilihan");
  }, [lokasi, tujuan, labelAsal, labelTujuan, pasangAsal]);


  const loadGeoData = useCallback(() => {
    setGeoLoading(true);
    setGeoError(null);
    fetch("/data/kelurahan.geojson")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Gagal memuat kelurahan.geojson (${res.status})`);
        }
        return res.json();
      })
      .then((fc: FeatureCollection<Geometry, KelurahanProps>) => {
        setGeoData(fc);
        setGeoLoading(false);
      })
      .catch((err: unknown) => {
        setGeoError(
          err instanceof Error
            ? err.message
            : "Tidak dapat memuat data geometri peta."
        );
        setGeoLoading(false);
      });
  }, []);

  useEffect(() => {
    loadGeoData();
  }, [loadGeoData]);

  // Mode 3D tidak memakai LeafletMap, jadi tidak ada onSiap yang memanggil.
  useEffect(() => {
    if (viewMode === "3d" && !geoLoading && geoData) setPetaSiap(true);
  }, [viewMode, geoLoading, geoData]);

  useEffect(() => {
    if (!petaSiap) return;
    const mulaiPudar = setTimeout(() => setPetunjuk("pudar"), 4000);
    const lepas = setTimeout(() => setPetunjuk("hilang"), 5000);
    return () => {
      clearTimeout(mulaiPudar);
      clearTimeout(lepas);
    };
  }, [petaSiap]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const mobileLandscape = window.matchMedia(
          "(max-width: 1000px) and (max-height: 600px) and (orientation: landscape)"
        ).matches;
        (mobileLandscape
          ? mobileSearchInputRef.current
          : searchInputRef.current
        )?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Satu daftar untuk kelurahan, fasilitas, nama jalan, dan koordinat yang
  // diketik. Kelurahan didahulukan karena itu isi utama peta ini.
  const searchMatches = useMemo((): HasilCari[] => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 1) return [];
    const wilayah: HasilCari[] = kelurahanData
      .filter((k) => k.kelurahan.toLowerCase().includes(q) || k.kecamatan.toLowerCase().includes(q))
      .slice(0, 6)
      .map((k) => ({
        tipe: "kelurahan",
        id: k.kode,
        nama: k.kelurahan,
        ket: `${k.kecamatan} · #${k.peringkat}`,
        nilai: fmt(k[theme]),
      }));
    const titik: HasilCari[] = (tempatIdx ? cariTempat(tempatIdx, searchQuery, lokasi, 6) : [])
      .filter((t) => t.jenis !== "kelurahan")
      .map((t) => ({
        tipe: "titik",
        id: t.id,
        nama: t.nama,
        ket: t.keterangan,
        lat: t.lat,
        lon: t.lon,
        jenis: t.jenisFasilitas,
      }));
    return [...wilayah, ...titik].slice(0, 10);
  }, [searchQuery, theme, tempatIdx, lokasi]);

  /** Buka hasil pencarian: kelurahan dipilih, titik disorot dan dizoom. */
  const bukaHasil = useCallback((h: HasilCari) => {
    setSearchQuery("");
    if (h.tipe === "kelurahan") {
      setSorot(null);
      setSelectedKode(h.id);
      return;
    }
    setSelectedKode(null);
    setSorot({ lat: h.lat, lon: h.lon, nama: h.nama, keterangan: h.ket, jenis: h.jenis });
  }, []);

  const daftarHasil = (
    <div className="search-results" role="listbox" aria-label="Hasil pencarian">
      {searchMatches.length > 0 ? (
        searchMatches.map((h) => (
          <button
            key={`${h.tipe}-${h.id}`}
            type="button"
            role="option"
            aria-selected={false}
            onClick={() => bukaHasil(h)}
          >
            <div>
              <b>{h.nama}</b>
              <small>{h.ket}</small>
            </div>
            {h.tipe === "kelurahan" ? <strong>{h.nilai}</strong> : <Icon name="pin" size={14} />}
          </button>
        ))
      ) : (
        <div className="search-empty">
          Tidak ada kelurahan, kecamatan, atau titik lokasi yang cocok dengan &ldquo;
          {searchQuery}&rdquo;.
        </div>
      )}
    </div>
  );

  const kelurahanOptions = useMemo(() => {
    if (filterKecamatan === "Semua kecamatan") return kelurahanData;
    return kelurahanData.filter((k) => k.kecamatan === filterKecamatan);
  }, [filterKecamatan]);

  const visibleKodes = useMemo(() => {
    const hasFilter =
      filterKecamatan !== "Semua kecamatan" ||
      filterKelurahan !== "Semua kelurahan" ||
      filterKelas !== "Semua klasifikasi";
    if (!hasFilter) return null;

    const matched = kelurahanData.filter((k) => {
      if (
        filterKecamatan !== "Semua kecamatan" &&
        k.kecamatan !== filterKecamatan
      )
        return false;
      if (
        filterKelurahan !== "Semua kelurahan" &&
        k.kelurahan !== filterKelurahan
      )
        return false;
      if (
        filterKelas !== "Semua klasifikasi" &&
        classify(k[theme]).label !== filterKelas
      )
        return false;
      return true;
    });
    return new Set(matched.map((k) => k.kode));
  }, [filterKecamatan, filterKelurahan, filterKelas, theme]);

  const selectedPlace = useMemo(
    () => kelurahanData.find((k) => k.kode === selectedKode) ?? null,
    [selectedKode]
  );

  const currentTheme = themes.find((t) => t.key === theme) ?? themes[0];

  const toggleOverlay = (key: OverlayKey) =>
    setOverlays((prev) => ({ ...prev, [key]: !prev[key] }));

  const setGrupAktif = (keys: OverlayKey[], nilai: boolean) =>
    setOverlays((prev) => ({
      ...prev,
      ...Object.fromEntries(keys.map((k) => [k, nilai])),
    }));

  const switchBasemap = (next: Basemap) => {
    setBasemap(next);
    if (next === "satellite" && fillOpacity > 0.65) {
      setFillOpacity(0.55);
    } else if (next === "light" && fillOpacity < 0.6) {
      setFillOpacity(0.75);
    }
  };

  const resetFilters = () => {
    setFilterKecamatan("Semua kecamatan");
    setFilterKelurahan("Semua kelurahan");
    setFilterKelas("Semua klasifikasi");
    setSearchQuery("");
  };

  const applyFilterSelection = () => {
    if (filterKelurahan !== "Semua kelurahan") {
      const target = kelurahanData.find((k) => k.kelurahan === filterKelurahan);
      if (target) setSelectedKode(target.kode);
    } else if (visibleKodes && visibleKodes.size > 0) {
      const firstKode = Array.from(visibleKodes)[0];
      setSelectedKode(firstKode);
    }
  };

  return (
    <div className="map-page">
      <Header />
      <main className="map-workspace">
        <div className="map-mobile-tools">
          <button
            type="button"
            className="map-sidebar-toggle"
            onClick={() => setSidebarOpen(true)}
            aria-label="Buka layer dan filter"
            aria-expanded={sidebarOpen}
            aria-controls="map-control-drawer"
          >
            <Icon name="menu" />
          </button>
          <div className="map-mobile-search-wrap">
            <div className="map-mobile-search">
              <Icon name="search" />
              <input
                ref={mobileSearchInputRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchMatches.length) bukaHasil(searchMatches[0]);
              }}
                aria-label="Cari kelurahan, kecamatan, atau titik lokasi"
                placeholder="Cari Kelurahan / Kecamatan / Titik Lokasi"
              />
            </div>
            {searchQuery.trim().length > 0 && daftarHasil}
          </div>
        </div>

        <button
          type="button"
          className={`map-sidebar-backdrop ${sidebarOpen ? "visible" : ""}`}
          onClick={() => setSidebarOpen(false)}
          aria-label="Tutup layer dan filter"
        />

        <aside
          id="map-control-drawer"
          className={`map-sidebar ${sidebarOpen ? "mobile-open" : ""}`}
          aria-label="Kontrol peta dan filter"
        >
          <button
            type="button"
            className="map-sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Tutup layer dan filter"
          >
            <Icon name="close" />
          </button>
          <div className="map-search">
            <Icon name="search" />
            <input
              ref={searchInputRef}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchMatches.length) bukaHasil(searchMatches[0]);
              }}
              aria-label="Cari kelurahan, kecamatan, atau titik lokasi"
              placeholder="Cari Kelurahan / Kecamatan / Titik Lokasi"
            />
          </div>
          {searchQuery.trim().length > 0 && daftarHasil}

          <div className="map-tabs" role="tablist" aria-label="Mode panel">
            <button
              type="button"
              role="tab"
              aria-selected={panel === "layers"}
              className={panel === "layers" ? "active" : ""}
              onClick={() => setPanel("layers")}
            >
              <Icon name="layers" />
              Layer
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panel === "filters"}
              className={panel === "filters" ? "active" : ""}
              onClick={() => setPanel("filters")}
            >
              <Icon name="sliders" />
              Filter
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panel === "akses"}
              className={panel === "akses" ? "active" : ""}
              onClick={() => setPanel("akses")}
            >
              <Icon name="pin" />
              Aksesibilitas
            </button>
          </div>

          {panel === "akses" ? (
            <div className="layer-list panel-terdekat">
              <h2 className="terdekat-judul">
                {modeAkses === "fasilitas" ? "Aksesibilitas Fasilitas" : "Rute Perjalanan"}
              </h2>
              <p className="terdekat-sub">
                {modeAkses === "fasilitas"
                  ? "Temukan fasilitas publik dan jangkauannya dari lokasi Anda."
                  : "Cari rute dari lokasi Anda ke tujuan yang dipilih."}
              </p>

              <div className="segmen segmen-mode">
                <button
                  type="button"
                  className={modeAkses === "fasilitas" ? "active" : ""}
                  aria-pressed={modeAkses === "fasilitas"}
                  onClick={() => setModeAkses("fasilitas")}
                >
                  <Icon name="pin" size={15} />
                  Fasilitas
                </button>
                <button
                  type="button"
                  className={modeAkses === "rute" ? "active" : ""}
                  aria-pressed={modeAkses === "rute"}
                  onClick={() => setModeAkses("rute")}
                >
                  <Icon name="route" size={15} />
                  Rute
                </button>
              </div>

              {modeAkses === "fasilitas" ? (
                <div className={`kartu-lokasi ${lokasi ? "ada" : ""}`}>
                  <div className="kartu-lokasi-kepala">
                    <Icon name="locate" size={16} />
                    <div>
                      <b>Lokasi Anda</b>
                      <small>
                        {statusLokasi === "memuat"
                          ? "Mendeteksi lokasi..."
                          : lokasi
                          ? `${lokasiManual ? "Dipilih di peta" : "Terdeteksi"}${
                              wilayahSaya?.kelurahan
                                ? ` · ${wilayahSaya.kelurahan}, ${wilayahSaya.kecamatan}`
                                : " · di luar batas Kota Bogor"
                            }`
                          : "Belum terdeteksi"}
                      </small>
                      {lokasi && !lokasiManual && akurasi && (
                        <small>Akurasi GPS sekitar {formatJarak(akurasi)}</small>
                      )}
                    </div>
                  </div>
                  {pesanLokasi && (
                    <p className="kartu-lokasi-pesan" role="status">
                      {pesanLokasi}
                    </p>
                  )}
                  <div className="kartu-lokasi-aksi">
                    <button
                      type="button"
                      className="button button-small"
                      onClick={mintaLokasi}
                      disabled={statusLokasi === "memuat"}
                    >
                      {statusLokasi === "memuat"
                        ? "Mendeteksi..."
                        : lokasi
                        ? "Perbarui lokasi"
                        : "Deteksi lokasi"}
                    </button>
                    <button
                      type="button"
                      className={`quiet-button button-small ${pilihUntuk === "asal" ? "aktif" : ""}`}
                      onClick={() => setPilihUntuk(pilihUntuk === "asal" ? null : "asal")}
                      aria-pressed={pilihUntuk === "asal"}
                    >
                      Pilih di peta
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="baris-titik">
                    <span className="tanda-titik tanda-a" aria-hidden="true">A</span>
                    <KolomTempat
                      nilai={labelAsal}
                      tempat={tempatIdx}
                      acuan={lokasi}
                      placeholder="Titik awal"
                      onPilih={(t) => pasangAsal({ lat: t.lat, lon: t.lon }, null, true, t.nama)}
                    />
                  </div>
                  <div className="aksi-titik">
                    <button type="button" onClick={mintaLokasi}>
                      Gunakan Lokasi Saya
                    </button>
                    <button
                      type="button"
                      aria-pressed={pilihUntuk === "asal"}
                      onClick={() => setPilihUntuk(pilihUntuk === "asal" ? null : "asal")}
                    >
                      Pilih titik di peta
                    </button>
                  </div>

                  <button
                    type="button"
                    className="tombol-tukar"
                    onClick={tukarTitik}
                    disabled={!lokasi || !tujuan}
                  >
                    <Icon name="compare" size={14} />
                    Tukar titik awal dan tujuan
                  </button>

                  <div className="baris-titik">
                    <span className="tanda-titik tanda-b" aria-hidden="true">B</span>
                    <KolomTempat
                      nilai={labelTujuan}
                      tempat={tempatIdx}
                      acuan={lokasi}
                      placeholder="Cari tempat atau alamat"
                      onPilih={(t) => {
                        setTujuan({ lat: t.lat, lon: t.lon });
                        setLabelTujuan(t.nama);
                        setAktif(null);
                        if (lokasi) void gambarRute({ lat: t.lat, lon: t.lon }, moda);
                      }}
                    />
                  </div>
                  <div className="aksi-titik">
                    <button
                      type="button"
                      aria-pressed={pilihUntuk === "tujuan"}
                      onClick={() => setPilihUntuk(pilihUntuk === "tujuan" ? null : "tujuan")}
                    >
                      Pilih titik di peta
                    </button>
                  </div>
                </>
              )}

              {modeAkses === "fasilitas" && (
                <>
                  <label className="control-label" htmlFor="kategori-select">
                    Jenis fasilitas
                  </label>
                  <SelectAnimasi
                    id="kategori-select"
                    label="Jenis fasilitas"
                    value={kategori}
                    options={KATEGORI.map((k) => ({ value: k.nilai, label: k.label }))}
                    onChange={(v) => {
                      setKategori(v);
                      bersihkanRute();
                    }}
                  />

                  <p className="control-label">Batas jangkauan</p>
                  <div className="segmen">
                    {RADIUS_PILIHAN.map((r) => (
                      <button
                        key={r}
                        type="button"
                        className={batasM === r ? "active" : ""}
                        aria-pressed={batasM === r}
                        onClick={() => {
                          setBatasM(r);
                          bersihkanRute();
                        }}
                      >
                        {r / 1000} km
                      </button>
                    ))}
                  </div>
                  <p className="terdekat-hitung">
                    Berdasarkan jarak tempuh melalui jaringan jalan.
                  </p>
                </>
              )}

              <p className="control-label">Moda perjalanan</p>
              <div className="segmen segmen-moda">
                {([
                  ["kaki", "walk", "Jalan kaki"],
                  ["sepeda", "bike", "Sepeda"],
                  ["mobil", "transport", "Mobil"],
                ] as [Moda, string, string][]).map(([m, ikon, label]) => (
                  <button
                    key={m}
                    type="button"
                    className={moda === m ? "active" : ""}
                    aria-pressed={moda === m}
                    onClick={() => gantiModa(m)}
                  >
                    <Icon name={ikon} size={15} />
                    {label}
                  </button>
                ))}
              </div>

              {modeAkses === "rute" && (
                <button
                  type="button"
                  className="button full"
                  style={{ marginTop: 14 }}
                  disabled={!lokasi || !tujuan || statusRute === "memuat"}
                  onClick={() => tujuan && void gambarRute(tujuan, moda)}
                >
                  {statusRute === "memuat" ? "Menghitung rute..." : "Cari Rute"}
                </button>
              )}

              {galatRute && (
                <p className="terdekat-kosong" role="alert">
                  {galatRute}
                </p>
              )}

              {rute && (
                <div className="ringkas-rute">
                  <h3>{namaTujuanAktif}</h3>
                  <p>
                    <b>{formatJarak(rute.jarakM)}</b> jarak tempuh · estimasi{" "}
                    <b>{formatDurasi(rute.durasiDetik)}</b> {LABEL_MODA[moda]}
                  </p>
                  <button type="button" className="quiet-button" onClick={bersihkanRute}>
                    Hapus Rute
                  </button>
                </div>
              )}

              {modeAkses === "fasilitas" && (
                <>
                  {galatJangkauan ? (
                    <p className="terdekat-kosong" role="alert">
                      {galatJangkauan}
                    </p>
                  ) : !lokasi ? (
                    <p className="terdekat-kosong">
                      Aktifkan lokasi Anda atau pilih satu titik di peta untuk melihat
                      fasilitas yang terjangkau.
                    </p>
                  ) : statusJangkauan === "memuat" || !fasilitas ? (
                    <p className="terdekat-kosong" role="status">
                      Menghitung jangkauan lewat jaringan jalan...
                    </p>
                  ) : daftar.length === 0 ? (
                    <p className="terdekat-kosong">
                      Tidak ada fasilitas yang dapat dijangkau dalam batas jarak tempuh ini.
                      Coba tingkatkan batas jangkauan atau ubah moda perjalanan.
                    </p>
                  ) : (
                    <>
                      <p className="terdekat-hitung">
                        <b>{daftar.length} fasilitas</b> terjangkau dalam {batasM / 1000} km,
                        diurutkan menurut jarak tempuh.
                      </p>
                      <ul className="daftar-terdekat">
                        {daftar.slice(0, 40).map((f, i) => (
                          <li key={f.id} className={`kartu-fasilitas ${f.id === aktif ? "aktif" : ""}`}>
                            <button
                              type="button"
                              className="kartu-fasilitas-utama"
                              onClick={() => pilihFasilitas(f.id)}
                              aria-current={f.id === aktif}
                            >
                              <i
                                className="layer-symbol"
                                style={{ background: simbolFasilitas(f.jenis).warna }}
                                aria-hidden="true"
                              />
                              <span>
                                <b>{f.nama}</b>
                                <small>
                                  {simbolFasilitas(f.jenis).label}
                                  {f.kelurahan ? ` · ${f.kelurahan}` : ""}
                                </small>
                                <small>
                                  {formatJarak(f.jarakTempuhM)} jarak tempuh ·{" "}
                                  {formatDurasi(f.durasiDetik)} {LABEL_MODA[moda]}
                                </small>
                              </span>
                              {i === 0 && <em className="lencana">Terdekat</em>}
                              <Icon name="chevron" size={14} />
                            </button>
                          </li>
                        ))}
                      </ul>
                      {daftar.length > 40 && (
                        <p className="terdekat-kosong">
                          Menampilkan 40 terdekat dari {daftar.length} fasilitas terjangkau.
                        </p>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          ) : panel === "layers" ? (
            <div className="layer-list">
              <label className="control-label" htmlFor="theme-select">
                Peta tematik
              </label>
              <SelectAnimasi
                id="theme-select"
                label="Peta tematik"
                value={theme}
                options={themes.map((t) => ({ value: t.key, label: t.label }))}
                onChange={(v) => setTheme(v as ThemeKey)}
              />

              <label className="opacity-row">
                <span>Transparansi poligon</span>
                <strong>{Math.round(fillOpacity * 100)}%</strong>
                <input
                  type="range"
                  min={15}
                  max={100}
                  aria-label="Transparansi poligon"
                  value={Math.round(fillOpacity * 100)}
                  onChange={(e) =>
                    setFillOpacity(Number(e.target.value) / 100)
                  }
                />
              </label>

              <p className="control-label">Layer &amp; label daerah</p>
              {OVERLAY_GROUPS.map((grup) => {
                const baris = grup.items.map((item) => (
                  <label className="toggle-row" key={item.key}>
                    <span>
                      <i
                        className={`layer-symbol ${item.symbol ?? ""}`}
                        style={item.warna ? { background: item.warna } : undefined}
                      />
                      {item.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={overlays[item.key]}
                      onChange={() => toggleOverlay(item.key)}
                    />
                    <b />
                  </label>
                ));
                if (!grup.judul) return baris;
                const kunci = grup.items.map((i) => i.key);
                const semuaAktif = kunci.every((k) => overlays[k]);
                return (
                  <div className="layer-group-wrap" key={grup.judul}>
                    <details className="layer-group">
                      <summary>
                        <span>{grup.judul}</span>
                      </summary>
                      {baris}
                    </details>
                    {/* Di luar <details> supaya tetap tampil saat tertutup, dan
                        di luar <summary> supaya kliknya tidak membuka dropdown. */}
                    <label className="toggle-row group-toggle">
                      <input
                        type="checkbox"
                        aria-label={`Tampilkan semua ${grup.judul}`}
                        checked={semuaAktif}
                        onChange={() => setGrupAktif(kunci, !semuaAktif)}
                      />
                      <b />
                    </label>
                  </div>
                );
              })}

              <p className="control-label">Mode peta dasar (2D)</p>
              <div className="basemap-grid">
                <button
                  type="button"
                  className={
                    basemap === "light" && viewMode === "2d" ? "active" : ""
                  }
                  onClick={() => {
                    setViewMode("2d");
                    switchBasemap("light");
                  }}
                >
                  <span className="base-light" />
                  Terang
                </button>
                <button
                  type="button"
                  className={
                    basemap === "satellite" && viewMode === "2d" ? "active" : ""
                  }
                  onClick={() => {
                    setViewMode("2d");
                    switchBasemap("satellite");
                  }}
                >
                  <span className="base-satellite" />
                  Satelit
                </button>
                <button
                  type="button"
                  className={
                    basemap === "osm" && viewMode === "2d" ? "active" : ""
                  }
                  onClick={() => {
                    setViewMode("2d");
                    switchBasemap("osm");
                  }}
                >
                  <span className="base-osm" />
                  OpenStreetMap
                </button>
              </div>
            </div>
          ) : (
            <div className="filter-panel">
              <div className="filter-field">
                <span>Kecamatan</span>
                <SelectAnimasi
                  label="Kecamatan"
                  value={filterKecamatan}
                  options={[
                    { value: "Semua kecamatan", label: "Semua kecamatan" },
                    ...districts.map((d) => ({ value: d.name, label: `${d.name} (${d.villages})` })),
                  ]}
                  onChange={(v) => {
                    setFilterKecamatan(v);
                    setFilterKelurahan("Semua kelurahan");
                  }}
                />
              </div>

              <div className="filter-field">
                <span>Kelurahan</span>
                <SelectAnimasi
                  label="Kelurahan"
                  value={filterKelurahan}
                  options={[
                    { value: "Semua kelurahan", label: "Semua kelurahan" },
                    ...kelurahanOptions.map((k) => ({ value: k.kelurahan, label: k.kelurahan })),
                  ]}
                  onChange={setFilterKelurahan}
                />
              </div>

              <div className="filter-field">
                <span>Klasifikasi</span>
                <SelectAnimasi
                  label="Klasifikasi"
                  value={filterKelas}
                  options={[
                    { value: "Semua klasifikasi", label: "Semua klasifikasi" },
                    ...classes.map((c) => ({ value: c.label, label: c.label })),
                  ]}
                  onChange={setFilterKelas}
                />
              </div>

              <button
                type="button"
                className="button full"
                onClick={applyFilterSelection}
              >
                Terapkan filter
              </button>
              <button
                type="button"
                className="reset-button"
                onClick={resetFilters}
              >
                Reset semua filter
              </button>
            </div>
          )}
        </aside>

        <section className="interactive-map" aria-label="Peta interaktif Kota Bogor">
          {pilihUntuk && (
            <div className="pita-pilih" role="status">
              <span>
                Klik peta untuk menentukan {pilihUntuk === "tujuan" ? "tujuan" : "titik awal"}
              </span>
              <button type="button" onClick={() => setPilihUntuk(null)}>
                Batal
              </button>
            </div>
          )}
          {geoError ? (
            <div className="map-canvas map-status-box" role="alert">
              <p>
                <b>Gagal memuat geometri peta.</b> {geoError}
              </p>
              <button
                type="button"
                className="button button-small"
                onClick={loadGeoData}
              >
                Coba muat ulang
              </button>
            </div>
          ) : geoLoading || !geoData ? (
            <div
              className="map-canvas map-status-box"
              role="status"
              aria-live="polite"
            >
              <p>Memuat geometri 68 kelurahan Kota Bogor...</p>
            </div>
          ) : viewMode === "3d" ? (
            <Map3D
              data={geoData}
              theme={theme}
              selectedKode={selectedKode}
              visibleKodes={visibleKodes}
              showLabels={overlays.labels}
              onSelect={(k) => {
                setSelectedKode(k);
                if (k) tutupTitik();
              }}
            />
          ) : (
            <LeafletMap
              data={geoData}
              theme={theme}
              overlays={overlays}
              basemap={basemap}
              fillOpacity={fillOpacity}
              selectedKode={selectedKode}
              visibleKodes={visibleKodes}
              onSelect={(k) => {
                setSelectedKode(k);
                if (k) tutupTitik();
              }}
              onSiap={() => setPetaSiap(true)}
              statusLokasi={statusLokasi}
              modePilihLokasi={pilihUntuk !== null || modeUkur}
              onLokasiKlik={mintaLokasi}
              onPetaKlik={petaDiklik}
              onTitikKlik={bukaTitik}
              fokusRute={fokusRute}
              sorot={sorot}
              terdekat={{
                lokasi,
                akurasiM: akurasi,
                area: modeAkses === "fasilitas" ? area : [],
                daftar: modeAkses === "fasilitas" ? daftar.slice(0, 40) : [],
                aktif,
                rute: rute?.titik ?? null,
                tujuan,
                labelTujuan,
                onPilih: (id) => {
                  setPanel("akses");
                  setModeAkses("fasilitas");
                  setSidebarOpen(true);
                  pilihFasilitas(id);
                },
              }}
            />
          )}

          {visibleKodes && visibleKodes.size === 0 && (
            <div className="map-empty-filter" role="status">
              <span>Tidak ada kelurahan yang cocok dengan kombinasi filter.</span>
              <button type="button" onClick={resetFilters}>
                Reset filter
              </button>
            </div>
          )}

          <div className="map-topbar">
            <span>
              <Icon name="map" size={16} />
              {currentTheme.label}
            </span>

            <div className="mode-switch" role="group" aria-label="Mode tampilan peta">
              <button
                type="button"
                className={viewMode === "2d" ? "active" : ""}
                onClick={() => setViewMode("2d")}
              >
                2D Peta
              </button>
              <button
                type="button"
                className={viewMode === "3d" ? "active" : ""}
                onClick={() => setViewMode("3d")}
              >
                3D Ekstrusi
              </button>
            </div>
          </div>

          <LegendaPeta />
          {petunjuk !== "hilang" && (
            <div className={petunjuk === "pudar" ? "map-hint pudar" : "map-hint"}>
              {viewMode === "3d"
                ? "Geser untuk memutar 3D · Scroll untuk zoom · Klik balok kelurahan untuk detail"
                : "Klik poligon atau nama kelurahan pada peta untuk melihat detail"}
            </div>
          )}
        </section>

        {titikAktif && (
          <aside className="place-panel" aria-label="Detail fasilitas terpilih">
            <div className="place-cover">
              <div>
                <p className="eyebrow">{simbolFasilitas(titikAktif.jenis).label}</p>
                <h1>{titikAktif.nama}</h1>
                <span>
                  {titikAktif.kelurahan
                    ? `${titikAktif.kelurahan}, ${titikAktif.kecamatan}`
                    : "Kota Bogor"}
                </span>
              </div>
              <div className="place-cover-kanan">
                <button
                  type="button"
                  className="panel-close"
                  onClick={tutupTitik}
                  aria-label="Tutup panel detail fasilitas"
                >
                  <Icon name="close" size={15} />
                </button>
                <i
                  className="titik-lencana"
                  style={{ background: simbolFasilitas(titikAktif.jenis).warna }}
                  aria-hidden="true"
                />
              </div>
            </div>
            <div className="place-content">
              {lokasi ? (
                <div className="score-lockup">
                  <strong>{formatJarak(jarakLurus(lokasi, titikAktif))}</strong>
                  <span>
                    <b>dari lokasi Anda</b>
                    <small>Jarak garis lurus, bukan jarak tempuh lewat jalan</small>
                  </span>
                </div>
              ) : (
                <p className="terdekat-kosong">
                  Lokasi Anda belum terdeteksi, jadi jaraknya belum dapat dihitung.{" "}
                  <button type="button" className="tautan-sebaris" onClick={mintaLokasi}>
                    Aktifkan lokasi
                  </button>
                </p>
              )}

              <div className="place-facts">
                <div>
                  <span>Jenis</span>
                  <b>{simbolFasilitas(titikAktif.jenis).label}</b>
                </div>
                <div>
                  <span>Kelurahan</span>
                  <b>{titikAktif.kelurahan || "Tidak tercatat"}</b>
                </div>
                <div>
                  <span>Kecamatan</span>
                  <b>{titikAktif.kecamatan || "Tidak tercatat"}</b>
                </div>
                <div>
                  <span>Letak titik</span>
                  <b>{LETAK_TITIK[titikAktif.kualitas ?? ""] ?? "Hasil survei"}</b>
                </div>
              </div>

              {titikUkur && (
                <div className="ringkas-rute">
                  <h3>Jarak ke titik yang Anda pilih</h3>
                  <p>
                    <b>{formatJarak(jarakLurus(titikAktif, titikUkur))}</b> garis lurus ·{" "}
                    {titikUkur.lat.toFixed(5)}, {titikUkur.lon.toFixed(5)}
                  </p>
                  <button
                    type="button"
                    className="quiet-button"
                    onClick={() => setTitikUkur(null)}
                  >
                    Hapus pengukuran
                  </button>
                </div>
              )}

              <button
                type="button"
                className="button full"
                onClick={() => {
                  setPanel("akses");
                  setModeAkses("rute");
                  setSidebarOpen(true);
                  setTujuan({ lat: titikAktif.lat, lon: titikAktif.lon });
                  setLabelTujuan(titikAktif.nama);
                  setAktif(null);
                  if (lokasi) void gambarRute({ lat: titikAktif.lat, lon: titikAktif.lon }, moda);
                }}
              >
                <Icon name="route" size={16} /> Rute
              </button>
              <button
                type="button"
                className={`compare-add ${modeUkur ? "aktif" : ""}`}
                aria-pressed={modeUkur}
                onClick={() => setModeUkur((v) => !v)}
              >
                <Icon name="compare" />
                {modeUkur ? "Klik titik di peta..." : "Ukur jarak ke titik lain"}
              </button>
            </div>
          </aside>
        )}

        {selectedPlace && (
          <aside className="place-panel" aria-label="Detail kelurahan terpilih">
            <div className="place-cover">
              <div>
                <p className="eyebrow">Kelurahan terpilih</p>
                <h1>{selectedPlace.kelurahan}</h1>
                <span>{selectedPlace.kecamatan}</span>
              </div>
              <div className="place-cover-kanan">
                <button
                  type="button"
                  className="panel-close"
                  onClick={() => setSelectedKode(null)}
                  aria-label="Tutup panel detail kelurahan"
                >
                  <Icon name="close" size={15} />
                </button>
                <b>#{selectedPlace.peringkat}</b>
              </div>
            </div>
            <div className="place-content">
              <div className="score-lockup">
                <strong>{fmt(selectedPlace[theme])}</strong>
                <span>
                  <b>{classify(selectedPlace[theme]).label}</b>
                  <small>
                    Peringkat {selectedPlace.peringkat} dari 68 kelurahan
                  </small>
                </span>
              </div>

              <div className="mini-dimensions">
                {dimensionKeys.map((d) => {
                  const val = selectedPlace[d.key];
                  return (
                    <div key={d.key}>
                      <span>{d.label}</span>
                      <i>
                        <b
                          style={{
                            width: `${Math.max(2, val * 100)}%`,
                            background: d.color,
                          }}
                        />
                      </i>
                      <strong>{fmt(val)}</strong>
                    </div>
                  );
                })}
              </div>

              <div className="place-facts">
                <div>
                  <span>Populasi</span>
                  <b>{selectedPlace.penduduk.toLocaleString("id-ID")} jiwa</b>
                </div>
                <div>
                  <span>Luas</span>
                  <b>{fmt(selectedPlace.luas_km2)} km²</b>
                </div>
                <div>
                  <span>Kepadatan</span>
                  <b>
                    {Math.round(
                      selectedPlace.kepadatan_jiwa_km2
                    ).toLocaleString("id-ID")}{" "}
                    jiwa/km²
                  </b>
                </div>
                <div>
                  <span>Cakupan faskes</span>
                  <b>{fmt(selectedPlace.cakupan_faskes_pct, 1)}%</b>
                </div>
              </div>

              <Link
                className="button full"
                href={`/wilayah/${slugify(selectedPlace.kelurahan)}`}
              >
                Lihat profil lengkap <Icon name="arrow" />
              </Link>
              <Link
                className="compare-add"
                href={`/perbandingan?a=${encodeURIComponent(
                  selectedPlace.kelurahan
                )}`}
              >
                <Icon name="compare" />
                Bandingkan kelurahan ini
              </Link>
            </div>
          </aside>
        )}
      </main>

      <div
        className="map-portrait-lock"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rotate-device-title"
      >
        <div>
          <span className="rotate-device-icon" aria-hidden="true">↻</span>
          <h1 id="rotate-device-title">Tolong rotate device</h1>
          <p>Halaman peta tersedia dalam orientasi horizontal.</p>
        </div>
      </div>
    </div>
  );
}
