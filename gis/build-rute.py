# -*- coding: utf-8 -*-
"""Bangun graf jaringan jalan untuk pencarian rute di peramban.

Masukan  : jalan_osm_bogor.geojson (data OpenStreetMap, lisensi ODbL)
Keluaran : public/data/rute.json

Berkas keluarannya sengaja bukan GeoJSON. Yang dibutuhkan peramban hanya
simpul, ruas, kelas jalan, dan penanda satu arah, jadi semuanya disimpan
sebagai deret bilangan bulat supaya kecil setelah gzip.

Jalankan:  python gis/build-rute.py [sumber.geojson]
"""

import json
import math
import os
import sys
from collections import deque

SUMBER_BAWAAN = (
    r"C:\Users\User\Documents\IPB 2024\Semester 5\Bogor Liveable City"
    r"\hasil_prototipe\data_input\jalan_osm_bogor.geojson"
)
KELUARAN = os.path.join(os.path.dirname(__file__), "..", "public", "data", "rute.json")
KELUARAN_TEMPAT = os.path.join(os.path.dirname(__file__), "..", "public", "data", "tempat.json")

# Kelas jalan yang disimpan. Urutannya jadi indeks pada berkas keluaran, dan
# app/lib/rute.ts membaca nama-nama ini untuk menentukan moda dan kecepatan.
KELAS = [
    "motorway", "trunk", "primary", "secondary", "tertiary",
    "unclassified", "residential", "living_street", "service",
    "track", "path", "footway", "steps", "pedestrian",
]
# Tipe yang tidak pernah bisa dilewati siapa pun.
BUANG = {"construction", "proposed", "raceway", "bus_guideway", "corridor"}
PADANAN = {"motorway_link": "motorway", "trunk_link": "trunk",
           "primary_link": "primary", "secondary_link": "secondary",
           "tertiary_link": "tertiary", "cycleway": "path", "bridleway": "path"}

SKALA = 100000  # 5 desimal, sekitar 1 meter


def muat(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)["features"]


def bangun(fitur):
    """Kumpulkan simpul unik dan ruas berarah dari tiap ruas jalan."""
    idx, lon, lat, ruas = {}, [], [], []
    for f in fitur:
        jenis = f["properties"].get("highway")
        jenis = PADANAN.get(jenis, jenis)
        if jenis in BUANG or jenis not in KELAS:
            continue
        satu_arah = 1 if f["properties"].get("oneway") == "yes" else 0
        kelas = KELAS.index(jenis)
        if f["geometry"]["type"] != "LineString":
            continue
        prev = None
        for x, y in f["geometry"]["coordinates"]:
            k = (round(x * SKALA), round(y * SKALA))
            if k not in idx:
                idx[k] = len(lon)
                lon.append(k[0])
                lat.append(k[1])
            i = idx[k]
            if prev is not None and prev != i:
                ruas.append((prev, i, kelas, satu_arah))
            prev = i
    return lon, lat, ruas


def komponen_terbesar(n, ruas):
    """Buang kepingan jaringan yang terpisah; rute hanya mungkin di dalam satu kepingan."""
    tetangga = [[] for _ in range(n)]
    for a, b, _, _ in ruas:
        tetangga[a].append(b)
        tetangga[b].append(a)
    terlihat = [False] * n
    terbaik = []
    for s in range(n):
        if terlihat[s]:
            continue
        q, kel = deque([s]), []
        terlihat[s] = True
        while q:
            u = q.popleft()
            kel.append(u)
            for v in tetangga[u]:
                if not terlihat[v]:
                    terlihat[v] = True
                    q.append(v)
        if len(kel) > len(terbaik):
            terbaik = kel
    return set(terbaik)


def tulis(lon, lat, ruas, path):
    # Delta antar simpul berurutan jauh lebih kecil daripada koordinat penuh,
    # dan deretan angka kecil itulah yang membuat gzip bekerja.
    dlon = [lon[0]] + [lon[i] - lon[i - 1] for i in range(1, len(lon))]
    dlat = [lat[0]] + [lat[i] - lat[i - 1] for i in range(1, len(lat))]
    ruas = sorted(ruas)
    datar, sebelum = [], 0
    for a, b, kelas, satu in ruas:
        datar += [a - sebelum, b, kelas * 2 + satu]
        sebelum = a
    isi = {"skala": SKALA, "kelas": KELAS, "lon": dlon, "lat": dlat, "ruas": datar}
    with open(path, "w", encoding="utf-8") as f:
        json.dump(isi, f, separators=(",", ":"))
    return isi


def jarak_m(lon1, lat1, lon2, lat2):
    R = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = p2 - p1
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(a))


def tulis_tempat(fitur, path):
    """Nama jalan OSM jadi bahan pencarian tempat; satu koordinat wakil per nama."""
    wakil = {}
    for f in fitur:
        n = (f["properties"].get("name") or "").strip()
        if not n or f["geometry"]["type"] != "LineString":
            continue
        if n not in wakil:
            c = f["geometry"]["coordinates"]
            t = c[len(c) // 2]
            wakil[n] = [round(t[0], 5), round(t[1], 5)]
    isi = [{"n": n, "c": wakil[n]} for n in sorted(wakil)]
    with open(path, "w", encoding="utf-8") as f:
        json.dump(isi, f, separators=(",", ":"), ensure_ascii=False)
    return isi


def main():
    sumber = sys.argv[1] if len(sys.argv) > 1 else SUMBER_BAWAAN
    if not os.path.exists(sumber):
        sys.exit("Berkas sumber tidak ditemukan: %s" % sumber)

    fitur = muat(sumber)
    tempat = tulis_tempat(fitur, KELUARAN_TEMPAT)
    assert len(tempat) > 500, "nama jalan terlalu sedikit: %d" % len(tempat)
    assert all(106.5 < t["c"][0] < 107.1 and -6.9 < t["c"][1] < -6.3 for t in tempat), "ada koordinat di luar Bogor"
    print("nama jalan    :", len(tempat), "(%.0f KB)" % (os.path.getsize(KELUARAN_TEMPAT) / 1024))

    lon, lat, ruas = bangun(fitur)
    besar = komponen_terbesar(len(lon), ruas)
    pangsa = len(besar) / len(lon)

    # Nomori ulang hanya simpul pada komponen terbesar.
    urut = sorted(besar)
    baru = {lama: i for i, lama in enumerate(urut)}
    lon2 = [lon[i] for i in urut]
    lat2 = [lat[i] for i in urut]
    ruas2 = sorted({(baru[a], baru[b], k, s) for a, b, k, s in ruas if a in besar and b in besar})

    isi = tulis(lon2, lat2, ruas2, KELUARAN)
    ukuran = os.path.getsize(KELUARAN)

    # Pemeriksaan: tanpa ini berkasnya bisa saja tersimpan dalam keadaan rusak
    # dan baru ketahuan ketika pencarian rute gagal di peramban.
    assert pangsa > 0.95, "komponen terbesar hanya %.1f%%, jaringan terlalu pecah" % (pangsa * 100)
    assert all(0 <= a < len(lon2) and 0 <= b < len(lon2) for a, b, _, _ in ruas2), "ruas menunjuk simpul yang tidak ada"
    ulang = json.load(open(KELUARAN, encoding="utf-8"))
    assert len(ulang["lon"]) == len(lon2) and len(ulang["ruas"]) == len(ruas2) * 3
    # Rekonstruksi delta harus mengembalikan koordinat aslinya.
    x = 0
    for i, d in enumerate(ulang["lon"]):
        x += d
        assert x == lon2[i], "delta bujur tidak dapat dipulihkan pada simpul %d" % i
    # Panjang ruas harus wajar: tidak ada yang 0 atau lebih dari 2 km.
    panjang = [jarak_m(lon2[a] / SKALA, lat2[a] / SKALA, lon2[b] / SKALA, lat2[b] / SKALA)
               for a, b, _, _ in ruas2[:5000]]
    assert max(panjang) < 2000 and min(panjang) > 0, (min(panjang), max(panjang))

    print("simpul        :", len(lon2))
    print("ruas          :", len(ruas2))
    print("komponen besar: %.1f%%" % (pangsa * 100))
    print("satu arah     :", sum(1 for *_, s in ruas2 if s))
    print("ukuran        : %.2f MB (%.0f KB setelah gzip)"
          % (ukuran / 1048576, len(__import__("gzip").compress(open(KELUARAN, "rb").read(), 9)) / 1024))
    print("tersimpan     :", os.path.normpath(KELUARAN))


if __name__ == "__main__":
    main()
