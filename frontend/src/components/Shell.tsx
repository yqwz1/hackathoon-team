import { BookOpen, Bot, FileCheck2, Home, LayoutDashboard, ListChecks, Lock, Menu, Network, PlusCircle, Wrench, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useMatch } from "react-router-dom";
import { SITE } from "../content/site";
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

/** Public site frame for the landing page: a top bar that settles into a blurred surface on scroll, and a full footer. */
function SiteFrame({ children, langBtn }: { children: ReactNode; langBtn: ReactNode }) {
  const { t, lang } = useI18n();
  const S = SITE[lang];
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const links = [["#product", S.nav.product], ["#how", S.nav.how], ["#engines", S.nav.engines], ["#about", S.nav.about]] as const;
  return (
    <div className="min-h-screen">
      <span aria-hidden className="scroll-progress no-print" />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-[6px] focus:bg-violet focus:px-3 focus:py-2 focus:text-white">{t("nav.skip")}</a>
      <header className={`no-print sticky top-0 z-40 transition-[background,border-color,backdrop-filter] duration-500 ${scrolled || open ? "border-b border-line/80 bg-navy/75 backdrop-blur-xl" : "border-b border-transparent"}`}>
        <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
          <Link to="/" aria-label="MANA'A home" className="shrink-0"><Wordmark lang={lang} /></Link>
          <nav aria-label="Site" className="hidden items-center gap-1 md:flex">
            {links.map(([href, label]) => <a key={href} href={href} className="navlink rounded-[6px] px-3 py-2 text-sm text-muted transition-colors hover:text-ink">{label}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            {langBtn}
            <Link to="/start" className="btn-quiet hidden min-h-[2.5rem] px-4 text-sm sm:inline-flex">{S.nav.open}</Link>
            <button className="btn-ghost md:hidden" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)} aria-label={open ? t("common.close") : t("nav.menu")}>
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {open && (
          <nav id="site-nav" aria-label="Site" className="tab-in border-t border-line px-5 py-3 md:hidden">
            {links.map(([href, label]) => <a key={href} href={href} onClick={() => setOpen(false)} className="block rounded-[6px] px-3 py-3 text-muted hover:bg-raised hover:text-ink">{label}</a>)}
            <Link to="/start" className="mt-2 block rounded-[6px] px-3 py-3 text-lavender hover:bg-raised">{S.nav.open}</Link>
          </nav>
        )}
      </header>
      <main id="main" className="-mt-[4.5rem]">{children}</main>
      <footer className="no-print relative mt-24 border-t border-line/80 bg-deep/60">
        <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet/60 to-transparent" />
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <LogoMark size={34} />
              <div>
                <p className="font-semibold text-ink">MANA'A <span className="text-muted">|</span> <span lang="ar">مناعة</span></p>
                <p className="mt-0.5 text-sm text-lavender/90" lang="en" dir="ltr">Build with AI. Launch with Confidence.</p>
              </div>
            </div>
            <p className="mt-5 max-w-md text-sm leading-6 text-muted">{t("footer")}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-ink">{S.footer.product}</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><a className="hover:text-ink" href="#product">{S.nav.product}</a></li>
              <li><a className="hover:text-ink" href="#how">{S.nav.how}</a></li>
              <li><Link className="hover:text-ink" to="/start">{S.footer.demo}</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-medium text-ink">{S.footer.resources}</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><Link className="hover:text-ink" to="/methodology">{S.footer.methodology}</Link></li>
              <li><Link className="hover:text-ink" to="/privacy">{S.footer.privacy}</Link></li>
              <li><a className="hover:text-ink" href="#about">{S.nav.about}</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line/70">
          <p className="mx-auto max-w-7xl px-5 py-5 text-xs text-muted sm:px-8">{S.footer.rights}</p>
        </div>
      </footer>
    </div>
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

  if (loc.pathname === "/") return <SiteFrame langBtn={langBtn}>{children}</SiteFrame>;

  return (
    <div className="min-h-screen">
      <span aria-hidden className="scroll-progress no-print" />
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
            <div className="px-2">
              <Link to="/" aria-label="MANA'A home"><Wordmark lang={lang} /></Link>
              <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-violet/30 bg-violet/10 px-2.5 py-1 text-[0.7rem] text-lavender">
                <span aria-hidden className="live-dot h-1.5 w-1.5 rounded-full bg-cyan text-cyan" />{lang === "ar" ? "عرض تقني تفاعلي" : "Interactive technical demo"}
              </p>
            </div>
            {nav}
          </div>
          <div className="flex items-center justify-between px-1">{langBtn}</div>
        </aside>
        <main id="main" className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
          <div key={loc.pathname} className="page-enter mx-auto max-w-6xl">{children}</div>
          <footer className="no-print mx-auto mt-24 max-w-6xl">
            <div className="trace" aria-hidden />
            <div className="flex flex-wrap items-start justify-between gap-6 pt-6 text-xs text-muted">
              <div className="flex items-center gap-3">
                <LogoMark size={26} />
                <div>
                  <p className="text-sm font-medium text-ink">MANA'A <span className="text-muted">|</span> <span lang="ar">مناعة</span></p>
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
