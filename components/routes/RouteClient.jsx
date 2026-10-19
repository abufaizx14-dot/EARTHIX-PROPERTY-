"use client";
import React from "react";
import { useApp } from "@/components/AppShell";
import { useLang } from "@/components/core/lang";
import { LANG_NOW } from "@/lib/i18n";
import { Home, BuyPage, DetailPage, ToolsPage, NotFound } from "@/components/pages/PropertyPages";
import { BuyRequestPage } from "@/components/forms/BuyRequest";
import { SellPage, TrackPage } from "@/components/forms/Sell";
import { RentPage } from "@/components/forms/Rent";
import { FaqPage, LegalPage, AboutPage, HowPage, CategoriesPage, SavedPage, ContactPage } from "@/components/pages/MorePages";
import { SuccessPage } from "@/components/pages/MorePages2";
import { LoginPage, DashboardPage } from "@/components/pages/Account";
import { AdminPage } from "@/components/admin/Admin";
import { BackBar } from "@/components/layout/Misc";
import { getDb, hydrateStore } from "@/lib/app/store";
import { allProps } from "@/components/admin/Admin";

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
    case "categories": page = <CategoriesPage />; break;
    case "saved": page = <SavedPage saved={saved} toggle={toggle} />; break;
    case "contact": page = <ContactPage settings={settings} toast={toast} />; break;
    case "success-stories": page = <SuccessPage />; break;
    case "login": page = <LoginPage onLogin={() => setDb({ ...getDb() })} toast={toast} />; break;
    case "dashboard": page = <DashboardPage db={db} saved={saved} toggle={toggle} onLogout={logout} />; break;
    default: page = <NotFound />;
  }
  return <><BackBar />{page}</>;
}
