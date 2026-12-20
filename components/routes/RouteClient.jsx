"use client";
import { Slot } from "@/components/home/Placements";
import React from "react";
import dynamic from "next/dynamic";
import { useApp } from "@/components/AppShell";
import { useLang } from "@/components/core/lang";
import { LANG_NOW } from "@/lib/i18n";
import { Home, BuyPage, DetailPage, ToolsPage, NotFound } from "@/components/pages/PropertyPages";
import { BackBar } from "@/components/layout/Misc";
import { getDb, hydrateStore } from "@/lib/app/store";
import { allProps } from "@/lib/app/live";

// Every route loads only its own code (the admin, forms and info pages are separate chunks), so the first page opens much faster.
const Skel = () => <div className="wrap rt-skel" aria-busy="true"><div className="sk sk-h" /><div className="sk sk-p" /><div className="sk-grid"><div className="sk sk-c" /><div className="sk sk-c" /><div className="sk sk-c" /></div></div>;
const BuyRequestPage = dynamic(() => import("@/components/forms/BuyRequest").then((m) => m.BuyRequestPage), { loading: Skel });
const SellPage = dynamic(() => import("@/components/forms/Sell").then((m) => m.SellPage), { loading: Skel });
const TrackPage = dynamic(() => import("@/components/forms/Sell").then((m) => m.TrackPage), { loading: Skel });
const RentPage = dynamic(() => import("@/components/forms/Rent").then((m) => m.RentPage), { loading: Skel });
const FaqPage = dynamic(() => import("@/components/pages/MorePages").then((m) => m.FaqPage), { loading: Skel });
const LegalPage = dynamic(() => import("@/components/pages/MorePages").then((m) => m.LegalPage), { loading: Skel });
const AboutPage = dynamic(() => import("@/components/pages/MorePages").then((m) => m.AboutPage), { loading: Skel });
const HowPage = dynamic(() => import("@/components/pages/MorePages").then((m) => m.HowPage), { loading: Skel });
const SafetyPage = dynamic(() => import("@/components/pages/MorePages").then((m) => m.SafetyPage), { loading: Skel });
const CategoriesPage = dynamic(() => import("@/components/pages/MorePages").then((m) => m.CategoriesPage), { loading: Skel });
const SavedPage = dynamic(() => import("@/components/pages/MorePages").then((m) => m.SavedPage), { loading: Skel });
const ContactPage = dynamic(() => import("@/components/pages/MorePages").then((m) => m.ContactPage), { loading: Skel });
const SuccessPage = dynamic(() => import("@/components/pages/MorePages2").then((m) => m.SuccessPage), { loading: Skel });
const LoginPage = dynamic(() => import("@/components/pages/Account").then((m) => m.LoginPage), { loading: Skel });
const DashboardPage = dynamic(() => import("@/components/pages/Account").then((m) => m.DashboardPage), { loading: Skel });
const AdminPage = dynamic(() => import("@/components/admin/Admin").then((m) => m.AdminPage), { loading: Skel });

// One client entry for every route: it turns the Next.js route into the props the original pages expect.
export function RouteClient({ name, parts = [], params = {}, slug = "", initial }) {
  const app = useApp();
  const { lang } = useLang();
  LANG_NOW.v = lang;
  if (initial) hydrateStore(initial);
  const { settings, saved, toggle, onBook, toast, db, setDb, logout } = app;
  const route = { path: "/" + parts.join("/"), parts, params };
  let page;
  switch (name) {
    case "home": return <Home settings={settings} saved={saved} toggle={toggle} onBook={onBook} toast={toast} />;
    case "buy": page = <BuyPage key={parts[1] || "all"} route={route} saved={saved} toggle={toggle} />; break;
    case "property": { const p = allProps().find((x) => x.slug === slug || String(x.id) === slug); page = p ? <DetailPage id={p.id} settings={settings} saved={saved} toggle={toggle} onBook={onBook} toast={toast} /> : <NotFound />; break; }
    case "buy-request": page = <BuyRequestPage settings={settings} toast={toast} />; break;
    case "sell": page = <SellPage settings={settings} toast={toast} />; break;
    case "rent": page = <RentPage settings={settings} toast={toast} />; break;
    case "track": page = <TrackPage />; break;
    case "tools": page = <ToolsPage settings={settings} />; break;
    case "admin": page = <AdminPage db={db} setDb={setDb} toast={toast} />; break;
    case "faq": page = <FaqPage />; break;
    case "legal": page = <LegalPage route={route} />; break;
    case "about": page = <AboutPage settings={settings} />; break;
    case "how-it-works": page = <HowPage route={route} />; break;
    case "safety": page = <SafetyPage />; break;
    case "categories": page = <CategoriesPage />; break;
    case "saved": page = <SavedPage saved={saved} toggle={toggle} />; break;
    case "contact": page = <ContactPage settings={settings} toast={toast} />; break;
    case "success-stories": page = <SuccessPage />; break;
    case "login": page = <LoginPage onLogin={() => setDb({ ...getDb() })} toast={toast} />; break;
    case "dashboard": page = <DashboardPage db={db} saved={saved} toggle={toggle} onLogout={logout} />; break;
    default: page = <NotFound />;
  }
  return <><BackBar />{name !== "admin" && <Slot settings={settings} page={name} slot="top" />}{page}{name !== "admin" && <Slot settings={settings} page={name} slot="bottom" />}</>;
}
