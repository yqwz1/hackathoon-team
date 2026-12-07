import { BookOpen, Bot, FileCheck2, Home, LayoutDashboard, ListChecks, Lock, Menu, Network, PlusCircle, Wrench, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useMatch } from "react-router-dom";
import { useI18n } from "../lib/i18n";
import { LogoMark, Wordmark } from "./Logo";

function Item({ to, icon, children, end }: { to: string; icon: ReactNode; children: ReactNode; end?: boolean }) {
  return (
    <NavLink to={to} end={end}
      className={({ isActive }) => `group relative flex min-h-[2.5rem] items-center gap-3 rounded-[6px] px-3 py-2 text-sm transition-colors ${isActive ? "bg-violet-soft text-ink" : "text-muted hover:bg-raised/70 hover:text-ink"}`}>
      {({ isActive }) => (<>
        {/* active indicator: a short violet → cyan trace on the inline-start edge */}
        <span aria-hidden className={`absolute inset-y-2 start-0 w-[3px] rounded-full ${isActive ? "bg-gradient-to-b from-lavender to-cyan" : "bg-transparent"}`} />
        <span className={isActive ? "text-lavender" : "text-muted group-hover:text-lavender/80"} aria-hidden>{icon}</span>{children}
      </>)}
    </NavLink>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const m = useMatch("/scan/:id/*");
  const sid = m?.params.id;
  useEffect(() => setOpen(false), [loc.pathname]);
  const ic = 17;

  const nav = (
    <nav aria-label="Main" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Item to="/" end icon={<Home size={ic} />}>{t("nav.home")}</Item>
        <Item to="/start" icon={<PlusCircle size={ic} />}>{t("nav.start")}</Item>
      </div>
      {sid && (
        <div className="flex flex-col gap-1">
          <p className="flex items-center gap-2 px-3 pb-1 text-xs text-lavender/80">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-cyan" />{t("nav.scan")}
          </p>
          <Item to={`/scan/${sid}`} end icon={<LayoutDashboard size={ic} />}>{t("nav.dashboard")}</Item>
          <Item to={`/scan/${sid}/findings`} icon={<ListChecks size={ic} />}>{t("nav.findings")}</Item>
          <Item to={`/scan/${sid}/map`} icon={<Network size={ic} />}>{t("nav.map")}</Item>
          <Item to={`/scan/${sid}/assistant`} icon={<Bot size={ic} />}>{t("nav.assistant")}</Item>
          <Item to={`/scan/${sid}/remediation`} icon={<Wrench size={ic} />}>{t("nav.remediation")}</Item>
          <Item to={`/scan/${sid}/report`} icon={<FileCheck2 size={ic} />}>{t("nav.report")}</Item>
        </div>
      )}
      <div className="flex flex-col gap-1">
        <Item to="/methodology" icon={<BookOpen size={ic} />}>{t("nav.methodology")}</Item>
        <Item to="/privacy" icon={<Lock size={ic} />}>{t("nav.privacy")}</Item>
      </div>
    </nav>
  );

  const langBtn = (
    <button className="btn-ghost min-h-[2.5rem] rounded-[6px] border border-line text-sm hover:border-lavender/50" onClick={() => setLang(lang === "ar" ? "en" : "ar")} lang={lang === "ar" ? "en" : "ar"}>
      {t("nav.lang")}
    </button>
  );

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-[6px] focus:bg-violet focus:px-3 focus:py-2 focus:text-white">{t("nav.skip")}</a>
      {/* mobile bar */}
      <div className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-line bg-navy/90 px-4 py-3 backdrop-blur lg:hidden">
        <Link to="/" aria-label="MANA'A home"><Wordmark lang={lang} /></Link>
        <div className="flex items-center gap-2">
          {langBtn}
          <button className="btn-ghost" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)} aria-label={open ? t("common.close") : t("nav.menu")}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {open && <div id="mobile-nav" className="no-print fixed inset-x-0 top-[65px] z-20 max-h-[calc(100vh-65px)] overflow-y-auto border-b border-line bg-navy p-4 lg:hidden">{nav}</div>}
      <div className="flex">
        <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between bg-deep/80 px-4 py-6 lg:flex">
          {/* edge trace instead of a flat border */}
          <span aria-hidden className="pointer-events-none absolute inset-y-0 end-0 w-px bg-gradient-to-b from-violet/50 via-line to-cyan/30" />
          <div className="flex flex-col gap-9">
            <Link to="/" className="px-2" aria-label="MANA'A home"><Wordmark lang={lang} /></Link>
            {nav}
          </div>
          <div className="flex items-center justify-between px-1">{langBtn}</div>
        </aside>
        <main id="main" className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
          <div className="mx-auto max-w-6xl">{children}</div>
          <footer className="no-print mx-auto mt-24 max-w-6xl">
            <div className="trace" aria-hidden />
            <div className="flex flex-wrap items-start justify-between gap-6 pt-6 text-xs text-muted">
              <div className="flex items-center gap-3">
                <LogoMark size={26} />
                <div>
                  <p className="text-sm font-medium text-ink">MANA'A · <span lang="ar">مناعة</span></p>
                  <p className="mt-0.5 text-lavender/80" lang="en" dir="ltr">Build with AI. Launch with Confidence.</p>
                </div>
              </div>
              <p className="max-w-md leading-6">{t("footer")}</p>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
