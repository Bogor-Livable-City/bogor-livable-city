# -*- coding: utf-8 -*-
"""Pemeriksa mesin rute: memastikan jalur yang dihasilkan benar-benar
mengikuti jaringan jalan, bukan memotong lurus.

Membaca public/data/rute.json dan menjalankan Dijkstra yang sama persis
dengan app/lib/rute.ts, lalu memeriksa tiga hal pada jalur hasilnya:

  1. tiap penggal antar simpul adalah ruas jalan yang memang ada;
  2. tidak ada penggal yang panjangnya tidak wajar;
  3. panjang jalur jauh lebih besar daripada garis lurus, tetapi masih masuk akal.

Jalankan: python gis/cek-rute.py
"""

import heapq
import json
import math
import os

BERKAS = os.path.join(os.path.dirname(__file__), "..", "public", "data", "rute.json")

# Harus sama dengan ATURAN pada app/lib/rute.ts
LARANG = {
    "kaki": {"motorway", "trunk"},
    "sepeda": {"motorway", "trunk", "steps"},
    "mobil": {"path", "footway", "steps", "pedestrian", "track"},
}
PATUH_SATU_ARAH = {"kaki": False, "sepeda": True, "mobil": True}


def jarak_m(a, b):
    R = 6371000.0
    p1, p2 = math.radians(a[1]), math.radians(b[1])
    dp = p2 - p1
    dl = math.radians(b[0] - a[0])
    s = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(s))


def muat():
    with open(BERKAS, encoding="utf-8") as f:
        b = json.load(f)
    skala = b["skala"]
    lon, lat, x, y = [], [], 0, 0
    for dx, dy in zip(b["lon"], b["lat"]):
        x += dx
        y += dy
        lon.append(x / skala)
        lat.append(y / skala)
    ruas, a = [], 0
    for i in range(0, len(b["ruas"]), 3):
        a += b["ruas"][i]
        ruas.append((a, b["ruas"][i + 1], b["ruas"][i + 2] >> 1, b["ruas"][i + 2] & 1))
    return lon, lat, ruas, b["kelas"]


def jaringan(lon, lat, ruas, kelas, moda):
    larang = LARANG[moda]
    patuh = PATUH_SATU_ARAH[moda]
    adj = {}
    for a, b, k, satu in ruas:
        if kelas[k] in larang:
            continue
        m = jarak_m((lon[a], lat[a]), (lon[b], lat[b]))
        adj.setdefault(a, []).append((b, m))
        if not (patuh and satu):
            adj.setdefault(b, []).append((a, m))
    return adj


def terdekat(lon, lat, adj, t):
    kos = math.cos(math.radians(t[1]))
    best, bd = -1, float("inf")
    for i in adj:
        dx = (lon[i] - t[0]) * kos
        dy = lat[i] - t[1]
        d = dx * dx + dy * dy
        if d < bd:
            bd, best = d, i
    return best


def rute(lon, lat, adj, asal, tujuan):
    s = terdekat(lon, lat, adj, asal)
    g = terdekat(lon, lat, adj, tujuan)
    jarak = {s: 0.0}
    sebelum = {s: -1}
    antre = [(0.0, s)]
    selesai = set()
    while antre:
        d, u = heapq.heappop(antre)
        if u in selesai:
            continue
        selesai.add(u)
        if u == g:
            break
        for v, w in adj.get(u, ()):
            nd = d + w
            if nd < jarak.get(v, float("inf")):
                jarak[v] = nd
                sebelum[v] = u
                heapq.heappush(antre, (nd, v))
    if g not in selesai:
        return None
    jalur = []
    k = g
    while k != -1:
        jalur.append(k)
        k = sebelum[k]
    jalur.reverse()
    return jalur, jarak[g], s, g


def main():
    lon, lat, ruas, kelas = muat()
    # Dua titik nyata di Kota Bogor: Kebun Raya dan Stasiun Bogor.
    asal = (106.7991, -6.5970)
    tujuan = (106.7900, -6.5950)

    for moda in ("kaki", "mobil"):
        adj = jaringan(lon, lat, ruas, kelas, moda)
        tetangga = {(a, b) for a in adj for b, _ in adj[a]}
        hasil = rute(lon, lat, adj, asal, tujuan)
        assert hasil, "rute %s tidak ditemukan" % moda
        jalur, panjang, s, g = hasil

        penggal = [
            jarak_m((lon[jalur[i - 1]], lat[jalur[i - 1]]), (lon[jalur[i]], lat[jalur[i]]))
            for i in range(1, len(jalur))
        ]
        lurus = jarak_m(asal, tujuan)
        snap_awal = jarak_m(asal, (lon[s], lat[s]))
        snap_akhir = jarak_m(tujuan, (lon[g], lat[g]))

        # 1. Tiap penggal jalur harus benar-benar ruas jalan di graf.
        for i in range(1, len(jalur)):
            assert (jalur[i - 1], jalur[i]) in tetangga, "penggal ke-%d bukan ruas jalan" % i
        # 2. Tidak ada penggal yang panjangnya tidak wajar untuk satu ruas.
        assert max(penggal) < 600, "ada penggal sepanjang %.0f m, terlalu panjang" % max(penggal)
        # 3. Lewat jalan selalu lebih panjang daripada garis lurus, tapi tidak berlipat-lipat.
        assert panjang >= lurus, "jarak jalan %.0f m lebih pendek daripada garis lurus" % panjang
        assert panjang < lurus * 3, "jarak jalan %.0f m terlalu memutar" % panjang

        print("moda %-6s simpul %4d  penggal terpanjang %5.0f m  rata-rata %4.0f m"
              % (moda, len(jalur), max(penggal), sum(penggal) / len(penggal)))
        print("            garis lurus %5.0f m   lewat jalan %5.0f m   rasio %.2f"
              % (lurus, panjang, panjang / lurus))
        print("            penggal lurus di ujung: awal %.0f m, akhir %.0f m"
              % (snap_awal, snap_akhir))

    print()
    print("Semua pemeriksaan lolos: jalur mengikuti ruas jalan yang ada.")


if __name__ == "__main__":
    main()
