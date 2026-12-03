"use client";

// WBS 1.5.1 + 1.5.2 + 1.5.3: Map engine Leaflet, basemap switcher (4 mode),
// label nama daerah (68 kelurahan & 6 kecamatan), dan choropleth 5 kelas.

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import type { Feature, FeatureCollection, Geometry, Position } from "geojson";
import { classify, fmt, shadeHex, type KelurahanProps, type ThemeKey } from "../lib/livability";
import { badgeHtml, SIMBOL_FASKES, SIMBOL_SEKOLAH, UKURAN_PETA, type SimbolTitik } from "../lib/simbol";
import { simbolFasilitas, type Fasilitas } from "../lib/terdekat";
import type { Titik } from "../lib/rute";

export type StatusLokasi = "diam" | "memuat" | "aktif";

/** Titik hasil pencarian yang disorot di peta, lepas dari toggle layer. */
export type TitikSorot = {
  lat: number;
  lon: number;
  nama: string;
  keterangan: string;
  jenis?: string; // jenis fasilitas, bila titiknya memang fasilitas
};

// Biru lokasi pengguna sengaja di luar palet hijau peta supaya tidak tertukar
// dengan simbol fasilitas mana pun.
const BIRU_LOKASI = "#2877DF";

export type DataTerdekat = {
  lokasi: Titik | null;
  akurasiM: number | null;
  radiusM: number | null; // lingkaran garis lurus; null berarti tidak digambar
  daftar: Fasilitas[];
  aktif: string | null;
  rute: [number, number][] | null;
  tandaB: Titik | null; // titik kedua saat mengukur jarak
  onPilih: (f: Fasilitas) => void;
};

export type OverlayKey =
  | "labels"
  | "kecamatan"
  | "rs"
  | "puskesmas"
  | "klinik"
  | "sd"
  | "smp"
  | "sma_smk"
  | "jalan";
export type Basemap = "light" | "satellite" | "osm";

// Leaflet tidak menyediakan jalan resmi ke elemen SVG-nya, padahal animasi
// garis putus-putus saat hover hanya bisa dipasang lewat kelas CSS di situ.
function jalurSvg(l: L.Path): SVGPathElement | undefined {
  return (l as L.Path & { _path?: SVGPathElement })._path;
}

// resetStyle hanya menimpa properti yang disebut gaya dasarnya, jadi dashArray
// dari hover harus dihapus sendiri kalau tidak mau ikut menempel di poligon
// yang sedang dipilih.
function bersihkanHover(l: L.Path) {
  jalurSvg(l)?.classList.remove("batas-hover");
  l.setStyle({ dashArray: undefined });
}

// Sidebar kiri selebar 272px membuat Kota Bogor tampak miring ke kanan relatif
// jendela, jadi titik pandangnya digeser separuh lebar sidebar.
const GESER_SIDEBAR = 136;

function pandanganKota(map: L.Map, batas: L.LatLngBounds) {
  const zoom = map.getBoundsZoom(batas, false, L.point(20, 20));
  const titik = map.project(batas.getCenter(), zoom).add(L.point(GESER_SIDEBAR, 0));
  return { pusat: map.unproject(titik, zoom), zoom };
}

// Poligon terpilih harus kembali paling depan setelah tetangganya diangkat
// oleh hover, kalau tidak batasnya tertimpa lagi.
function angkatTerpilih(layer: L.GeoJSON<KelurahanProps>, kode: string | null) {
  if (!kode) return;
  layer.eachLayer((l) => {
    const gl = l as L.Polygon & { feature?: Feature<Geometry, KelurahanProps> };
    if (gl.feature?.properties.kode === kode) gl.bringToFront();
  });
}

type Props = {
  data: FeatureCollection<Geometry, KelurahanProps>;
  theme: ThemeKey;
  overlays: Record<OverlayKey, boolean>;
  basemap: Basemap;
  fillOpacity: number;
  selectedKode: string | null;
  visibleKodes: Set<string> | null; // null = semua tampil
  onSelect: (kode: string | null) => void;
  onSiap?: () => void; // dipanggil sekali setelah kanvas peta benar-benar terbentuk
  terdekat?: DataTerdekat;
  statusLokasi?: StatusLokasi;
  modePilihLokasi?: boolean;
  onLokasiKlik?: () => void;
  onPetaKlik?: (t: Titik) => void;
  onTitikKlik?: (f: Fasilitas) => void;
  fokusRute?: number; // dinaikkan pemanggil tiap kali rute perlu dimuat ke layar
  sorot?: TitikSorot | null;
};

const BASEMAPS: Record<
  Basemap,
  { url: string; labelUrl?: string; attribution: string; maxZoom: number; maxNativeZoom?: number }
> = {
  // CARTO menutup basemap gratisnya; tile-nya sekarang dibalas gambar "API key required".
  light: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    labelUrl:
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors",
    maxZoom: 19,
    maxNativeZoom: 16, // Esri Light Gray berhenti di level 16, selebihnya tile diperbesar
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    labelUrl:
      "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri, Source: Esri, Maxar, Earthstar Geographics",
    maxZoom: 19,
  },
  osm: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
};


const ROAD_WEIGHT: Record<string, number> = {
  "Jalan Tol Dua Jalur Dengan Pemisah Fisik": 3.2,
  "Jalan Arteri": 2.8,
  "Jalan Kolektor": 2.2,
  "Jalan Lokal": 0.9,
  "Jalan Lain": 0.6,
};

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Hitung titik pusat poligon terbesar agar label nama daerah jatuh pas di tengah wilayah
function featureCenterLatLng(geom: Geometry): [number, number] {
  const rings: Position[][] =
    geom.type === "Polygon"
      ? [geom.coordinates[0]]
      : geom.type === "MultiPolygon"
      ? geom.coordinates.map((p) => p[0])
      : [];

  let bestLat = -6.597;
  let bestLon = 106.799;
  let bestArea = -1;

  for (const ring of rings) {
    let area = 0;
    let cx = 0;
    let cy = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x0, y0] = ring[j];
      const [x1, y1] = ring[i];
      const f = x0 * y1 - x1 * y0;
      area += f;
      cx += (x0 + x1) * f;
      cy += (y0 + y1) * f;
    }
    const absA = Math.abs(area) * 0.5;
    if (absA > bestArea && Math.abs(area) > 1e-11) {
      bestArea = absA;
      bestLon = cx / (3 * area);
      bestLat = cy / (3 * area);
    }
  }
  return [bestLat, bestLon];
}

export default function LeafletMap({
  data,
  theme,
  overlays,
  basemap,
  fillOpacity,
  selectedKode,
  visibleKodes,
  onSelect,
  onSiap,
  terdekat,
  statusLokasi = "diam",
  modePilihLokasi = false,
  onLokasiKlik,
  onPetaKlik,
  onTitikKlik,
  fokusRute = 0,
  sorot = null,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.LayerGroup | null>(null);
  const choroplethRef = useRef<L.GeoJSON<KelurahanProps> | null>(null);
  const labelGroupRef = useRef<L.LayerGroup | null>(null);
  const overlayRefs = useRef<Partial<Record<OverlayKey, L.Layer>>>({});
  const overlayLoading = useRef<Partial<Record<OverlayKey, Promise<L.Layer>>>>({});
  const terdekatRef = useRef<L.LayerGroup | null>(null);
  const sorotRef = useRef<L.Marker | null>(null);
  const tombolLokasiRef = useRef<HTMLAnchorElement | null>(null);

  const state = useRef({ theme, fillOpacity, selectedKode, visibleKodes, onSelect, onSiap });
  state.current = { theme, fillOpacity, selectedKode, visibleKodes, onSelect, onSiap };

  // Dipegang di ref supaya handler Leaflet yang dipasang sekali tetap memanggil
  // callback terbaru tanpa perlu membangun ulang peta.
  const aksi = useRef({ onLokasiKlik, onPetaKlik, onTitikKlik, modePilihLokasi });
  aksi.current = { onLokasiKlik, onPetaKlik, onTitikKlik, modePilihLokasi };

  const stateOverlays = useRef(overlays);
  stateOverlays.current = overlays;

  // ---- Inisialisasi peta (sekali) ------------------------------------------
  useEffect(() => {
    if (!containerRef.current) return;
    // zoomSnap 0,5 supaya batas zoom terjauh bisa setengah tingkat lebih lebar
    // daripada "seluruh kota pas muat", yang terasa terlalu rapat.
    const map = L.map(containerRef.current, {
      zoomControl: false,
      minZoom: 10,
      zoomSnap: 0.5,
      preferCanvas: false,
    });
    // Ditambahkan sebelum kontrol zoom supaya tombolnya duduk tepat di atasnya,
    // mengikuti penumpukan bawaan Leaflet, bukan posisi absolut yang ditebak.
    const KontrolLokasi = L.Control.extend({
      onAdd() {
        const kotak = L.DomUtil.create("div", "leaflet-bar leaflet-control tombol-lokasi");
        const a = L.DomUtil.create("a", "", kotak) as HTMLAnchorElement;
        a.href = "#";
        a.title = "Lokasi Saya";
        a.setAttribute("role", "button");
        a.setAttribute("aria-label", "Lokasi Saya");
        a.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" ' +
          'stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="6"/>' +
          '<circle cx="12" cy="12" r="1.6"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>';
        L.DomEvent.on(a, "click", (e) => {
          L.DomEvent.stop(e);
          aksi.current.onLokasiKlik?.();
        });
        tombolLokasiRef.current = a;
        return kotak;
      },
    });
    new KontrolLokasi({ position: "bottomright" }).addTo(map);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.control.scale({ position: "bottomright", imperial: false }).addTo(map);

    map.createPane("choropleth").style.zIndex = "400";
    map.createPane("jalan").style.zIndex = "420";
    map.createPane("batas").style.zIndex = "430";
    map.createPane("regionLabels").style.zIndex = "450";
    // Titik fasilitas di atas segalanya; sebelumnya ikut overlayPane bawaan (400)
    // dan tertimbun poligon choropleth yang panenya dibuat belakangan.
    map.createPane("titik").style.zIndex = "470";
    // Rute dan lingkaran radius di bawah titik fasilitas supaya markernya
    // tetap bisa diklik, tetapi di atas choropleth agar garisnya terbaca.
    map.createPane("rute").style.zIndex = "455";
    map.getPane("jalan")!.style.pointerEvents = "none";
    map.getPane("batas")!.style.pointerEvents = "none";
    map.getPane("rute")!.style.pointerEvents = "none";

    const styleFor = (f?: Feature<Geometry, KelurahanProps>): L.PathOptions => {
      if (!f) return {};
      const { theme, fillOpacity, selectedKode, visibleKodes } = state.current;
      const p = f.properties;
      const selected = p.kode === selectedKode;
      const visible = !visibleKodes || visibleKodes.has(p.kode);
      // Begitu ada yang dipilih, sisanya dipudarkan supaya pilihannya menonjol.
      const redup = selectedKode !== null && !selected;
      return {
        pane: "choropleth",
        fillColor: classify(p[theme]).color,
        fillOpacity: visible ? (redup ? fillOpacity * 0.4 : fillOpacity) : 0.1,
        color: selected ? "#173b38" : "#ffffff",
        weight: selected ? 3 : 1.1,
        opacity: visible ? (redup ? 0.7 : 1) : 0.35,
      };
    };

    const choropleth = L.geoJSON<KelurahanProps>(data, {
      style: styleFor as L.StyleFunction<KelurahanProps>,
      onEachFeature: (feature, layer) => {
        const p = feature.properties;
        layer.bindTooltip(
          () => {
            const score = p[state.current.theme];
            return `<b>${escapeHtml(p.kelurahan)}</b><br/><span>${escapeHtml(p.kecamatan)} · #${p.peringkat}</span><br/>Skor ${fmt(score)} · ${classify(score).label}`;
          },
          { sticky: true, direction: "top", className: "rb-tooltip" }
        );
        layer.on({
          mouseover: (e) => {
            const l = e.target as L.Path;
            if (p.kode === state.current.selectedKode) return;
            l.setStyle({
              weight: 2.6,
              color: "#173b38",
              dashArray: "7 5",
              fillColor: shadeHex(classify(p[state.current.theme]).color, 1.12),
            });
            // Tetangga menimpa separuh garis batas kalau urutannya tidak diangkat.
            l.bringToFront();
            jalurSvg(l)?.classList.add("batas-hover");
          },
          mouseout: (e) => {
            const l = e.target as L.Path;
            bersihkanHover(l);
            choropleth.resetStyle(l);
            angkatTerpilih(choropleth, state.current.selectedKode);
          },
          // Saat pengguna sedang menentukan titik lokasinya, klik pada poligon
          // hanya boleh menetapkan titik, bukan sekaligus membuka kelurahan.
          click: () => {
            if (aksi.current.modePilihLokasi) return;
            state.current.onSelect(p.kode);
          },
        });
      },
    }).addTo(map);

    choroplethRef.current = choropleth;
    labelGroupRef.current = L.layerGroup([], { pane: "regionLabels" });
    const batasKota = choropleth.getBounds();
    const awal = pandanganKota(map, batasKota);
    map.setView(awal.pusat, awal.zoom);
    // Paling jauh cukup sampai seluruh kota muat. Lebih dari itu yang tampil
    // hanya Kabupaten Bogor, dan batasnya ikut lebar peta supaya 68 kelurahan
    // tetap terlihat utuh di layar sempit.
    // getBoundsZoom ikut membulatkan menurut zoomSnap, jadi dikurangi satu
    // tingkat penuh supaya benar-benar lebih lebar daripada "pas muat".
    const kunciMinZoom = () => map.setMinZoom(map.getBoundsZoom(batasKota) - 1);
    kunciMinZoom();
    // Batas panning harus lebih lebar daripada layar. Kalau lebih sempit,
    // Leaflet memaksa peta ke tengah batasnya, geseran di atas batal, dan
    // pergeseran sidebar pada pandanganKota ikut terbuang sehingga kota
    // terlempar ke tepi layar. Sudah dicoba dengan sabuk 3 km dan gagal begitu.
    map.setMaxBounds(batasKota.pad(1.6));
    terdekatRef.current = L.layerGroup().addTo(map);
    map.on("click", (e: L.LeafletMouseEvent) => {
      if (!aksi.current.modePilihLokasi) return;
      aksi.current.onPetaKlik?.({ lat: e.latlng.lat, lon: e.latlng.lng });
    });
    mapRef.current = map;
    state.current.onSiap?.();

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
      kunciMinZoom();
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      choroplethRef.current = null;
      baseLayerRef.current = null;
      labelGroupRef.current = null;
      terdekatRef.current = null;
      sorotRef.current = null;
      tombolLokasiRef.current = null;
      overlayRefs.current = {};
      overlayLoading.current = {};
    };
  }, [data]);

  // ---- Tombol "Lokasi Saya": keadaan dan kursor mode pilih titik -----------
  useEffect(() => {
    const a = tombolLokasiRef.current;
    if (a) {
      a.classList.toggle("memuat", statusLokasi === "memuat");
      a.classList.toggle("aktif", statusLokasi === "aktif");
      a.setAttribute("aria-busy", statusLokasi === "memuat" ? "true" : "false");
    }
    const wadah = containerRef.current;
    if (wadah) wadah.classList.toggle("pilih-titik", modePilihLokasi);
  }, [statusLokasi, modePilihLokasi]);

  // ---- Lokasi pengguna, radius pencarian, fasilitas terdekat, dan rute ------
  useEffect(() => {
    const map = mapRef.current;
    const grup = terdekatRef.current;
    if (!map || !grup) return;
    grup.clearLayers();
    if (!terdekat) return;
    const { lokasi, akurasiM, radiusM, daftar, aktif, rute, tandaB, onPilih } = terdekat;

    // Lingkaran radius hanya muncul setelah pengguna memilih jaraknya pada
    // lapisan Fasilitas Terdekat, bukan begitu lokasinya terdeteksi.
    if (lokasi && radiusM) {
      L.circle([lokasi.lat, lokasi.lon], {
        pane: "rute",
        radius: radiusM,
        color: BIRU_LOKASI,
        weight: 1.6,
        dashArray: "6 6",
        fillColor: BIRU_LOKASI,
        fillOpacity: 0.08,
      }).addTo(grup);
    }

    if (rute && rute.length > 1) {
      // Garis putih di bawah supaya rute tetap terbaca di atas basemap mana pun.
      L.polyline(rute, {
        pane: "rute", color: "#ffffff", weight: 8, opacity: 0.9,
        lineCap: "round", lineJoin: "round",
      }).addTo(grup);
      L.polyline(rute, {
        pane: "rute", color: BIRU_LOKASI, weight: 4.5, opacity: 1,
        lineCap: "round", lineJoin: "round",
      }).addTo(grup);
    }

    if (lokasi) {
      const pusat: L.LatLngExpression = [lokasi.lat, lokasi.lon];
      if (akurasiM && akurasiM > 15) {
        // Lingkaran akurasi GPS dibedakan dari area jangkauan: utuh, bukan poligon.
        L.circle(pusat, {
          pane: "rute", radius: akurasiM, color: BIRU_LOKASI, weight: 1,
          opacity: 0.5, dashArray: "3 4", fillColor: BIRU_LOKASI, fillOpacity: 0.1,
        }).addTo(grup);
      }
      L.marker(pusat, {
        pane: "titik",
        icon: L.divIcon({
          className: "titik-saya",
          html: "<span></span>",
          iconSize: [18, 18],
        }),
        keyboard: false,
      })
        .bindTooltip("Lokasi Anda", { direction: "top", className: "rb-tooltip" })
        .addTo(grup);
    }

    if (tandaB) {
      L.marker([tandaB.lat, tandaB.lon], {
        pane: "titik",
        icon: L.divIcon({
          className: "titik-tujuan",
          html: '<span class="huruf">B</span>',
          iconSize: [18, 18],
        }),
        keyboard: false,
      })
        .bindTooltip("Titik pengukuran", { direction: "top", className: "rb-tooltip" })
        .addTo(grup);
    }

    for (const f of daftar) {
      const s = simbolFasilitas(f.jenis);
      const dipilih = f.id === aktif;
      const m = L.marker([f.lat, f.lon], {
        pane: "titik",
        icon: L.divIcon({
          className: `titik-marker titik-terdekat ${dipilih ? "titik-aktif" : ""}`,
          html: badgeHtml(s, dipilih ? UKURAN_PETA + 8 : UKURAN_PETA),
          iconSize: [0, 0],
        }),
        title: f.nama,
      });
      m.on("click", () => onPilih(f));
      m.addTo(grup);
    }
  }, [terdekat]);

  // ---- Titik hasil pencarian: terbang ke sana lalu buka detailnya ---------
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    sorotRef.current?.remove();
    sorotRef.current = null;
    if (!sorot) return;

    const simbol = sorot.jenis ? simbolFasilitas(sorot.jenis) : null;
    const m = L.marker([sorot.lat, sorot.lon], {
      pane: "titik",
      zIndexOffset: 1000,
      icon: L.divIcon({
        className: "titik-sorot",
        html: simbol ? badgeHtml(simbol, UKURAN_PETA + 6) : '<span class="pin-sorot"></span>',
        iconSize: [0, 0],
      }),
    })
      .bindPopup(
        `<b>${escapeHtml(sorot.nama)}</b><br/><span>${escapeHtml(sorot.keterangan)}</span>`,
        { className: "rb-popup", offset: [0, -14] }
      )
      .addTo(map);
    sorotRef.current = m;
    // Zoom 17 kira-kira satu blok, cukup untuk melihat titiknya sendiri.
    map.flyTo([sorot.lat, sorot.lon], 17, { duration: 0.8 });
    map.once("moveend", () => m.openPopup());
  }, [sorot]);

  // ---- Muat rute ke layar atas permintaan pemanggil ------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !fokusRute || !terdekat) return;
    const batas = L.latLngBounds([]);
    if (terdekat.rute?.length) for (const t of terdekat.rute) batas.extend(t);
    else {
      if (terdekat.lokasi) batas.extend([terdekat.lokasi.lat, terdekat.lokasi.lon]);
      if (terdekat.tandaB) batas.extend([terdekat.tandaB.lat, terdekat.tandaB.lon]);
    }
    // Padding kiri lebih besar karena sidebar menutupi bagian itu.
    if (batas.isValid()) {
      map.flyToBounds(batas, { paddingTopLeft: [70, 60], paddingBottomRight: [60, 60], maxZoom: 16, duration: 0.7 });
    }
    // Hanya penanda fokusRute yang boleh memicu; isi terdekat berubah terlalu sering.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fokusRute]);

  // ---- Basemap switcher (Terang / Satelit / Jalan OSM) ---------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    baseLayerRef.current?.remove();
    const cfg = BASEMAPS[basemap];
    const group = L.layerGroup();
    L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
      maxNativeZoom: cfg.maxNativeZoom,
    }).addTo(group);
    if (cfg.labelUrl) {
      L.tileLayer(cfg.labelUrl, {
        maxZoom: cfg.maxZoom,
        maxNativeZoom: cfg.maxNativeZoom,
          opacity: 0.85,
      }).addTo(group);
    }
    group.addTo(map);
    baseLayerRef.current = group;
  }, [basemap, data]);

  // ---- Restyle choropleth saat tema / transparansi / filter / seleksi berubah
  useEffect(() => {
    const layer = choroplethRef.current;
    if (!layer) return;
    layer.eachLayer((l) => {
      const p = l as L.Path;
      layer.resetStyle(p);
      bersihkanHover(p);
      jalurSvg(p)?.classList.remove("poligon-terpilih");
    });
    if (selectedKode) {
      layer.eachLayer((l) => {
        const gl = l as L.Polygon & { feature?: Feature<Geometry, KelurahanProps> };
        if (gl.feature?.properties.kode === selectedKode) {
          gl.bringToFront();
          jalurSvg(gl)?.classList.add("poligon-terpilih");
        }
      });
    }
  }, [theme, fillOpacity, visibleKodes, selectedKode]);

  // ---- Render label nama 68 kelurahan di atas poligon ----------------------
  useEffect(() => {
    const map = mapRef.current;
    const labelGroup = labelGroupRef.current;
    if (!map || !labelGroup) return;

    labelGroup.clearLayers();
    if (!overlays.labels) {
      map.removeLayer(labelGroup);
      return;
    }

    // Garis batas kelurahan ikut tombol yang sama dengan namanya, seperti kecamatan.
    L.geoJSON(data, {
      pane: "batas",
      interactive: false,
      filter: (f) => !visibleKodes || visibleKodes.has(f.properties.kode),
      style: { color: "#2f6f66", weight: 1, fill: false, opacity: 0.7 },
    }).addTo(labelGroup);

    for (const f of data.features) {
      const p = f.properties;
      if (visibleKodes && !visibleKodes.has(p.kode)) continue;
      const [lat, lon] = featureCenterLatLng(f.geometry);
      const isSelected = p.kode === selectedKode;
      const score = fmt(p[theme]);

      const marker = L.marker([lat, lon], {
        pane: "regionLabels",
        icon: L.divIcon({
          className: `kel-label ${isSelected ? "kel-label-active" : ""}`,
          html: `<span><b>${escapeHtml(p.kelurahan)}</b><small>${score}</small></span>`,
          iconSize: [0, 0],
        }),
      });
      marker.on("click", () => state.current.onSelect(p.kode));
      marker.addTo(labelGroup);
    }

    labelGroup.addTo(map);
  }, [data, overlays.labels, theme, selectedKode, visibleKodes]);

  // ---- Fly-to wilayah terpilih ---------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    const layer = choroplethRef.current;
    if (!map || !layer) return;
    // Panel ditutup: pandangan dikembalikan ke seluruh kota, seperti di 3D.
    if (!selectedKode) {
      const v = pandanganKota(map, layer.getBounds());
      map.flyTo(v.pusat, v.zoom, { duration: 0.8 });
      return;
    }
    layer.eachLayer((l) => {
      const gl = l as L.Polygon & { feature?: Feature<Geometry, KelurahanProps> };
      if (gl.feature?.properties.kode === selectedKode) {
        map.flyToBounds(gl.getBounds(), { padding: [60, 60], maxZoom: 15, duration: 0.8 });
      }
    });
  }, [selectedKode]);

  // ---- Fit ke wilayah hasil filter -------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    const layer = choroplethRef.current;
    if (!map || !layer || !visibleKodes || visibleKodes.size === 0) return;
    const bounds = L.latLngBounds([]);
    layer.eachLayer((l) => {
      const gl = l as L.Polygon & { feature?: Feature<Geometry, KelurahanProps> };
      if (gl.feature && visibleKodes.has(gl.feature.properties.kode)) bounds.extend(gl.getBounds());
    });
    if (bounds.isValid()) map.flyToBounds(bounds, { padding: [40, 40], duration: 0.8 });
  }, [visibleKodes]);

  // ---- Layer pendukung (faskes, jangkauan, sekolah, jalan, kecamatan) ------
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    (["rs", "puskesmas", "klinik", "sd", "smp", "sma_smk", "jalan", "kecamatan"] as OverlayKey[]).forEach(async (key) => {
      const existing = overlayRefs.current[key];
      if (!overlays[key]) {
        if (existing) map.removeLayer(existing);
        return;
      }
      if (existing) {
        existing.addTo(map);
        return;
      }
      overlayLoading.current[key] ??= buildOverlay(key, (f) => aksi.current.onTitikKlik?.(f));
      const layer = await overlayLoading.current[key]!;
      overlayRefs.current[key] = layer;
      if (mapRef.current === map && stateOverlays.current[key]) layer.addTo(map);
    });
  }, [overlays, data]);

  return <div ref={containerRef} className="leaflet-host" aria-label="Peta interaktif kelayakhunian Kota Bogor" />;
}

async function fetchJson(name: string) {
  const res = await fetch(`/data/${name}.geojson`);
  if (!res.ok) throw new Error(`Gagal memuat ${name}`);
  return res.json() as Promise<FeatureCollection>;
}

// Tidak semua titik koordinatnya hasil survei. Kolom `kualitas` dibawa dari gpkg
// (lihat gis/sql/sekolah.sql), dan pembaca perlu tahu titik mana yang letaknya
// cuma perkiraan supaya tidak menganggap semuanya sama telitinya.
// Satu titik fasilitas = badge ikon di pane "titik", dengan ringkasan saat
// disorot dan rincian saat diklik.
function layerTitik(
  fc: FeatureCollection,
  jenis: string,
  s: SimbolTitik,
  onTitik: (f: Fasilitas) => void
) {
  const ikon = L.divIcon({
    className: "titik-ikon",
    html: badgeHtml(s),
    iconSize: [UKURAN_PETA, UKURAN_PETA],
    iconAnchor: [UKURAN_PETA / 2, UKURAN_PETA / 2],
  });
  return L.geoJSON(fc, {
    filter: (f) => f.properties?.jenis === jenis,
    pointToLayer: (_f, latlng) => L.marker(latlng, { icon: ikon, pane: "titik", riseOnHover: true }),
    onEachFeature: (f, layer) => {
      const p = (f.properties ?? {}) as Record<string, unknown>;
      const nama = escapeHtml(String(p.nama ?? "-"));
      const tempat = `${escapeHtml(String(p.kelurahan ?? ""))}, ${escapeHtml(String(p.kecamatan ?? ""))}`;
      layer.bindTooltip(`<b>${nama}</b><br/><span>${s.label}</span><br/><span>${tempat}</span>`, {
        direction: "top",
        offset: [0, -UKURAN_PETA / 2],
        className: "rb-tooltip",
      });
      // Rinciannya pindah ke panel samping, mengikuti perilaku klik kelurahan,
      // jadi marker ini tidak lagi membuka popup sendiri.
      // filter di atas sudah memastikan fiturnya Point, tapi tipe GeoJSON
      // tetap mencakup GeometryCollection yang tidak punya coordinates.
      if (f.geometry.type !== "Point") return;
      const titik = f.geometry.coordinates as [number, number];
      layer.on("click", () =>
        onTitik({
          id: `${jenis}-${titik[0]}-${titik[1]}`,
          nama: String(p.nama ?? "-"),
          jenis,
          kelurahan: String(p.kelurahan ?? ""),
          kecamatan: String(p.kecamatan ?? ""),
          kualitas: String(p.kualitas ?? ""),
          lon: titik[0],
          lat: titik[1],
        })
      );
    },
  });
}

async function buildOverlay(key: OverlayKey, onTitik: (f: Fasilitas) => void): Promise<L.Layer> {
  switch (key) {
    case "labels":
      return L.layerGroup();
    case "rs":
    case "puskesmas":
    case "klinik":
      return layerTitik(await fetchJson("faskes"), key, SIMBOL_FASKES[key], onTitik);
    case "sd":
    case "smp":
    case "sma_smk":
return layerTitik(await fetchJson("sekolah"), key, SIMBOL_SEKOLAH[key], onTitik);
    case "jalan": {
      const fc = await fetchJson("jalan");
      return L.geoJSON(fc, {
        pane: "jalan",
        // 10 dari 4.236 fitur bukan garis (Point, MultiPoint, GeometryCollection).
        // Tanpa saringan ini Leaflet menggambarnya sebagai marker default yang ikonnya
        // tidak termuat, jadi yang tampil teks "Marker" berserakan di peta.
        filter: (f) => (f.geometry?.type ?? "").includes("Line"),
        style: (f) => {
          const w = ROAD_WEIGHT[f?.properties?.kelas] ?? 0.6;
          return { color: w >= 2 ? "#8a5a3c" : "#6f6f6f", weight: w, opacity: w >= 2 ? 0.9 : 0.55 };
        },
      });
    }
    case "kecamatan": {
      const fc = await fetchJson("kecamatan");
      const group = L.layerGroup();
      L.geoJSON(fc, {
        pane: "batas",
        style: { color: "#173b38", weight: 2.2, fill: false, dashArray: "6 4" },
      }).addTo(group);

      // Tambahkan label nama 6 kecamatan
      for (const f of fc.features) {
        const kecName = f.properties?.kecamatan ?? "";
        const [lat, lon] = featureCenterLatLng(f.geometry);
        L.marker([lat, lon], {
          pane: "batas",
          interactive: false,
          icon: L.divIcon({
            className: "kec-label",
            html: `<span>${escapeHtml(kecName)}</span>`,
            iconSize: [0, 0],
          }),
        }).addTo(group);
      }
      return group;
    }
  }
}
