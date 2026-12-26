import { useState } from "react";
import { List, X } from "@phosphor-icons/react";
import { Button } from "./components/ui/button";

export function Navigation() {
  const [open, setOpen] = useState(false);
  return <>
    <Button className="menu-trigger" variant="outline" aria-expanded={open} aria-controls="main-navigation" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
      {open ? <X weight="fill"/> : <List weight="fill"/>}
    </Button>
    <nav id="main-navigation" aria-label="Main navigation" data-open={open} onClick={() => setOpen(false)}>
      <a href="/features" aria-current={location.pathname.replace(/\/$/, "") === "/features" ? "page" : undefined}>Features</a><a href="/screenshots" aria-current={location.pathname.replace(/\/$/, "") === "/screenshots" ? "page" : undefined}>Screenshots</a><a href="/faq" aria-current={location.pathname.replace(/\/$/, "") === "/faq" ? "page" : undefined}>FAQ</a>
      <a className="workspace-link" href="/app">Open InvoiceFlow ↗</a>
    </nav>
  </>;
}

export function Screenshot({image, title}) {
  return <>
    <a className="zoom-shot" aria-label={`Open full-size ${title} screenshot`} href={`/images/${image}.jpeg`}>
      <img src={`/images/${image}.jpeg`} alt={`InvoiceFlow ${title} with sample data`} width="702" height="1600" loading="lazy"/>
    </a>
  </>;
}

