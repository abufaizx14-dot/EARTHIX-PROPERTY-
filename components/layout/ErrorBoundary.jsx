"use client";
import React from "react";
import { NAV } from "@/lib/app/nav";
import { tr } from "@/lib/i18n";


class ErrorBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: false, msg: "" }; }
  static getDerivedStateFromError(e) { return { err: true, msg: String((e && e.message) || e).slice(0, 200) }; }
  reset() {
    try { window.localStorage.removeItem("pm_cookie"); } catch (e) { /* ignore */ }
    NAV.stack = []; NAV.cur = "";
    this.setState({ err: false, msg: "" });
  }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div style={{ padding: "48px 20px", textAlign: "center", fontFamily: "Inter,system-ui,sans-serif" }}>
        <h2 style={{ margin: 0 }}>{tr("Something went wrong")}</h2>
        <p style={{ color: "#8A6F5A", fontSize: 13, wordBreak: "break-word" }}>{this.state.msg}</p>
        <p><button type="button" onClick={() => this.setState({ err: false, msg: "" })} style={{ height: 44, padding: "0 20px", marginRight: 8 }}>{tr("Try again")}</button><button type="button" onClick={() => this.reset()} style={{ height: 44, padding: "0 20px" }}>{tr("Reset saved data")}</button></p>
      </div>
    );
  }
}

export { ErrorBoundary };
