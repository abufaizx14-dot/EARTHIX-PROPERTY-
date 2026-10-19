"use client";
import React from "react";
import Link from "next/link";
import { useLang } from "@/components/core/lang";
import { pathFor } from "@/lib/app/nav";
import { openMeeting } from "@/components/core/Logo";

// Drop-in for <a>: "#/..." hrefs become real, crawlable /{locale}/... links; everything else stays a plain anchor.
export function A({ href, children, onClick, ...rest }) {
  const { lang } = useLang();
  if (typeof href === "string" && href.startsWith("#/")) {
    if (href === "#/book-meeting") {
      return (
        <a href={"/" + lang + "/contact"} {...rest} onClick={(e) => { if (onClick) onClick(e); if (e.defaultPrevented) return; e.preventDefault(); openMeeting("consult"); }}>{children}</a>
      );
    }
    return <Link href={pathFor(href, lang)} prefetch={false} onClick={onClick} {...rest}>{children}</Link>;
  }
  return <a href={href} onClick={onClick} {...rest}>{children}</a>;
}
