import { useEffect, useRef, useState } from "react";
import "./service-page.css";

function currentService(owner) {
  const page = history.state?.invoiceflowService;
  const action = new URL(location.href).searchParams.get("action");
  return page?.owner === owner && page.action.type === action ? page.action : null;
}

export function useServicePage(owner) {
  const [page, render] = useState(() => currentService(owner));
  const active = useRef(page);
  useEffect(() => {
    function restore() {
      active.current = currentService(owner);
      render(active.current);
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [owner]);

  function setPage(update) {
    const previous = active.current;
    const next = typeof update === "function" ? update(previous) : update;
    const url = new URL(location.href);
    const state = { ...history.state };
    if (next) {
      url.searchParams.set("action", next.type);
      if (next.entry?.id) url.searchParams.set("record", next.entry.id);
      else url.searchParams.delete("record");
      state.invoiceflowService = { owner, action: next };
      if (previous) history.replaceState(state, "", url);
      else history.pushState(state, "", url);
    } else if (state.invoiceflowService) {
      delete state.invoiceflowService;
      url.searchParams.delete("action");
      url.searchParams.delete("record");
      history.replaceState(state, "", url);
    }
    active.current = next;
    render(next);
    if (!previous || !next) window.scrollTo(0, 0);
  }
  return [page, setPage];
}

export function ServicePage({ title, close, children }) {
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus(); }, [title]);
  return <section className="service-page" aria-labelledby="service-page-title">
    <header><h1 id="service-page-title" ref={heading} tabIndex={-1}>{title}</h1>
      <nav className="workspace-crumb" aria-label="Breadcrumb">
        <button type="button" onClick={close}>Workspace</button>
        <span aria-hidden="true">/</span><span aria-current="page">{title}</span>
      </nav></header>
    <div className="service-body">{children}</div>
  </section>;
}
