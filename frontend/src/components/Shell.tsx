import { BookOpen, Bot, FileCheck2, Home, LayoutDashboard, ListChecks, Lock, Menu, Network, PlusCircle, Wrench, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useMatch } from "react-router-dom";
import { useI18n } from "../lib/i18n";
import { Wordmark } from "./Logo";

function Item({ to, icon, children, end }: { to: string; icon: ReactNode; children: ReactNode; end?: boolean }) {
  return (
    <NavLink to={to} end={end}
      className={({ isActive }) => `flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${isActive ? "bg-raised text-ink" : "text-muted hover:bg-raised/60 hover:text-ink"}`}>
      {({ isActive }) => (<>
        <span className={isActive ? "text-emerald" : ""} aria-hidden>{icon}</span>{children}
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
          <p className="px-3 pb-1 text-xs text-muted/80">{t("nav.scan")}</p>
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
    <button className="btn-ghost text-sm" onClick={() => setLang(lang === "ar" ? "en" : "ar")} lang={lang === "ar" ? "en" : "ar"}>
      {t("nav.lang")}
    </button>
  );

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-emerald focus:px-3 focus:py-2 focus:text-navy">{t("nav.skip")}</a>
      {/* mobile bar */}
      <div className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-line bg-navy/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link to="/" aria-label="MANA'A home"><Wordmark lang={lang} /></Link>
        <div className="flex items-center gap-1">
          {langBtn}
          <button className="btn-ghost" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)} aria-label={open ? t("common.close") : t("nav.menu")}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {open && <div id="mobile-nav" className="no-print fixed inset-x-0 top-[61px] z-20 max-h-[calc(100vh-61px)] overflow-y-auto border-b border-line bg-navy p-4 lg:hidden">{nav}</div>}
      <div className="flex">
        <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-e border-line px-4 py-6 lg:flex">
          <div className="flex flex-col gap-8">
            <Link to="/" className="px-2" aria-label="MANA'A home"><Wordmark lang={lang} /></Link>
            {nav}
          </div>
          <div className="flex items-center justify-between px-1">{langBtn}</div>
        </aside>
        <main id="main" className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
          <div className="mx-auto max-w-6xl">{children}</div>
          <footer className="no-print mx-auto mt-20 max-w-6xl border-t border-line pt-6 text-xs text-muted">{t("footer")}</footer>
        </main>
      </div>
    </div>
  );
}
