"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    map: (
      <>
        <path d="m3 6 5-3 8 3 5-3v15l-5 3-8-3-5 3Z" />
        <path d="M8 3v15M16 6v15" />
      </>
    ),
    chart: (
      <>
        <path d="M4 19V9M10 19V5M16 19v-7M22 19H2" />
      </>
    ),
    rank: (
      <>
        <path d="M8 21V11h8v10M12 11V3M9 6l3-3 3 3M3 21h18" />
      </>
    ),
    compare: (
      <>
        <path d="M7 4 3 8l4 4M3 8h11M17 20l4-4-4-4M21 16H10" />
      </>
    ),
    sliders: (
      <>
        <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3" />
        <path d="M1 14h6M9 8h6M17 16h6" />
      </>
    ),
    bot: (
      <>
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    layers: (
      <>
        <path d="m12 2 9 5-9 5-9-5 9-5Z" />
        <path d="m3 12 9 5 9-5M3 17l9 5 9-5" />
      </>
    ),
    compass: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m15.6 8.4-2.1 5.1-5.1 2.1 2.1-5.1z" />
      </>
    ),
    arrow: (
      <>
        <path d="M5 12h14M13 6l6 6-6 6" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v12M7 10l5 5 5-5" />
        <path d="M5 21h14" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),
    health: <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z" />,
    education: (
      <>
        <path d="m3 9 9-5 9 5-9 5-9-5Z" />
        <path d="M7 12v4c3 2 7 2 10 0v-4M21 9v6" />
      </>
    ),
    people: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5" />
      </>
    ),
    leaf: (
      <>
        <path d="M20 4C11 4 5 9 5 16c0 2 1 4 3 5 7-2 11-7 12-17Z" />
        <path d="M4 21c3-5 7-8 12-11" />
      </>
    ),
    transport: (
      <>
        <path d="M5 17h14l-1-6-2-4H8l-2 4-1 6ZM3 13h18M7 17v2M17 17v2" />
        <circle cx="8" cy="14" r="1" />
        <circle cx="16" cy="14" r="1" />
      </>
    ),
    economy: (
      <>
        <path d="M4 10h16v10H4ZM3 10l2-6h14l2 6M8 20v-6h5v6" />
        <path d="M3 10c0 2 3 2 3 0 0 2 3 2 3 0 0 2 3 2 3 0 0 2 3 2 3 0 0 2 3 2 3 0" />
      </>
    ),
    edit: (
      <>
        <path d="m4 20 4.5-1 10-10-3.5-3.5-10 10L4 20Z" />
        <path d="m13.5 7 3.5 3.5" />
      </>
    ),
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5M12 7v5l3 2" />
      </>
    ),
    logout: (
      <>
        <path d="M10 17l5-5-5-5M15 12H3M21 3v18h-7" />
      </>
    ),
    menu: (
      <>
        <path d="M4 7h16M4 12h16M4 17h16" />
      </>
    ),
    close: (
      <>
        <path d="M6 6l12 12M18 6L6 18" />
      </>
    ),
    chevron: (
      <>
        <path d="m9 18 6-6-6-6" />
      </>
    ),
    check: (
      <>
        <path d="m5 12 4 4L19 6" />
      </>
    ),
    rain: (
      <>
        <path d="M7 17a4 4 0 1 1 1-7.9A6 6 0 0 1 19 12a3 3 0 0 1-1 5H7Z" />
        <path d="m8 20-1 2M13 20l-1 2M18 20l-1 2" />
      </>
    ),
    pin: (
      <>
        <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" />
        <circle cx="12" cy="10" r="2.6" />
      </>
    ),
    locate: (
      <>
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="1.6" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
      </>
    ),
    walk: (
      <>
        <circle cx="13" cy="4" r="1.8" />
        <path d="m11 21 2-6-3-3 1-5 3 3 3 1" />
        <path d="m10 12-3 3-1 6" />
      </>
    ),
    bike: (
      <>
        <circle cx="5.5" cy="17" r="3.5" />
        <circle cx="18.5" cy="17" r="3.5" />
        <path d="M15 5h3M12 17l3-8 3.5 8M12 17H5.5l6-6h4" />
      </>
    ),
    route: (
      <>
        <circle cx="5" cy="19" r="2.4" />
        <circle cx="19" cy="5" r="2.4" />
        <path d="M16.6 5H10a3 3 0 0 0 0 6h4a3 3 0 0 1 0 6H7.4" />
      </>
    ),
    hospital: (
      <>
        <path d="M4 21V8l8-5 8 5v13" />
        <path d="M12 9v6M9 12h6" />
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name] ?? paths.info}
    </svg>
  );
}

export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span className={`brand-mark ${className}`.trim()} aria-hidden="true">
      <img src="/logo.png" alt="" width="32" height="32" />
    </span>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link
      href="/"
      className={`logo ${light ? "logo-light" : ""}`}
      aria-label="Ruang Bogor, kembali ke beranda"
    >
      <BrandMark className="logo-mark" />
      <span>
        ruang<b>bogor</b>
      </span>
    </Link>
  );
}

const nav: [string, string, string][] = [
  ["/peta", "Peta", "map"],
  ["/dashboard", "Statistik", "chart"],
  ["/peringkat", "Peringkat", "rank"],
  ["/perbandingan", "Bandingkan", "compare"],
  ["/asisten", "Tanya Bogor", "bot"],
  ["/metodologi", "Metodologi", "info"],
];

export function Header() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <header className="site-header">
      <div className="header-inner">
        <Logo />
        <nav className="main-nav" aria-label="Navigasi utama">
          {nav.map(([href, label]) => (
            <Link
              key={href}
              className={pathname.startsWith(href) ? "active" : ""}
              href={href}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <button
            type="button"
            className="mobile-menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <Icon name={menuOpen ? "close" : "menu"} size={20} />
            <span>Menu</span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          className="mobile-nav-drawer"
          aria-label="Navigasi seluler"
        >
          {nav.map(([href, label, icon]) => (
            <Link
              key={href}
              href={href}
              className={pathname.startsWith(href) ? "active" : ""}
              onClick={() => setMenuOpen(false)}
            >
              <Icon name={icon} size={18} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export function PageShell({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <>
      <Header />
      <main className={`page-shell ${className}`}>{children}</main>
      <Footer />
    </>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div>
        <Logo light />
        <p>
          Atlas WebGIS kelayakhunian 68 kelurahan dan 6 kecamatan di Kota Bogor.
        </p>
      </div>
      <div className="footer-halaman">
        <span>Halaman</span>
        {/* Tujuh tautan terbagi empat di kolom kiri dan tiga di kanan; daftarnya
            dari nav yang sama dengan header supaya cukup diubah di satu tempat. */}
        <div>
          <Link href="/">Landing Page</Link>
          {nav.map(([href, label]) => (
            <Link key={href} href={href}>
              {label}
            </Link>
          ))}
        </div>
      </div>
      <div className="footer-note">
        <Icon name="map" />
        <p>
          Sumber: RBI BIG, OpenStreetMap, SIMDATA Kota Bogor &amp; Kemendikbud
          (Data 2023 sampai 2026)
        </p>
      </div>
    </footer>
  );
}

export function PageIntro({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-intro">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

const adminNav: [string, string, string][] = [
  ["/admin", "Ringkasan", "chart"],
  ["/admin/data", "Data indikator", "map"],
  ["/admin/periode", "Tambah periode", "plus"],
  ["/admin/riwayat", "Riwayat perubahan", "history"],
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin/login") return <>{children}</>;
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Logo light />
        <div className="admin-profile">
          <span aria-hidden="true">ADM</span>
          <div>
            <b>Pengelola Data</b>
            <small>[ADMIN] · Ruang Bogor</small>
          </div>
        </div>
        <nav aria-label="Navigasi admin">
          {adminNav.map(([href, label, icon]) => (
            <Link
              key={href}
              href={href}
              className={
                pathname === href ||
                (href !== "/admin" && pathname.startsWith(href))
                  ? "active"
                  : ""
              }
            >
              <Icon name={icon} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <Link href="/peta">
            <Icon name="map" />
            Lihat situs publik
          </Link>
          <Link href="/admin/login">
            <Icon name="logout" />
            Keluar
          </Link>
        </div>
      </aside>
      <main className="admin-main">{children}</main>
    </div>
  );
}

export function AdminHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="admin-header">
      <div>
        <p className="eyebrow">Panel pengelola data</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </header>
  );
}

export function TombolKembali() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="tombol-kembali"
      // Kembali ke halaman sebelumnya; kalau halaman ini dibuka langsung dari
      // tautan, riwayatnya kosong sehingga dialihkan ke peta.
      onClick={() =>
        window.history.length > 1 ? router.back() : router.push("/peta")
      }
    >
      <Icon name="arrow" size={16} />
      Kembali
    </button>
  );
}
