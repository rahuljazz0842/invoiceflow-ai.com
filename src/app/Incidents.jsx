import { Stats } from "./Stats";
import { useEffect, useState } from "react";
import { requireSupabase } from "./lib/supabase";
import "./incidents.css";

export function Incidents() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(false);
  const [source, setSource] = useState("All sources");
  const [query, setQuery] = useState("");
  useEffect(() => {
    let active = true, timer;
    async function refresh() {
      try {
        const { data, error } = await requireSupabase().rpc("incident_overview");
        if (error) throw error;
        if (active) { setRows(data); setError(false); }
      } catch (failure) {
        if (active) setError(failure?.code === "PGRST202"
          ? "Monitoring setup is pending. Apply the incident monitoring migration to connect this dashboard."
          : "Monitoring data could not be refreshed. We will retry in 30 seconds.");
      }
      finally { if (active) timer = setTimeout(refresh, 30000); }
    }
    refresh();
    return () => { active = false; clearTimeout(timer); };
  }, []);
  const sources = ["Android", "Website", "Backend"];
  const groups = new Map();
  const hours = Array(24).fill(0);
  for (const row of rows || []) {
    if (source !== "All sources" && source !== row.source) continue;
    const key = [row.source,row.service,row.kind,row.location,row.status_code].join("/");
    const group = groups.get(key) || { ...row, count: 0 };
    group.count += Number(row.occurrences);
    groups.set(key,group);
    const age = Math.floor(Date.now()/3600000) - Math.floor(Date.parse(row.bucket)/3600000);
    if (age >= 0 && age < 24) hours[23-age] += Number(row.occurrences);
  }
  const reports = [...groups.values()];
  const peak = Math.max(1,...hours);
  return <section className="incident-monitor"><header><h2>Incident overview</h2><span>Last 24 hours</span></header>
    {error && <p role="alert" className="alert">{error}</p>}
    {!rows && !error && <p role="status">Loading incident reports…</p>}
    {rows && <><Stats cards={sources.map(name => ({
      name, value: rows.filter(row => row.source === name).reduce((count, row) => count + Number(row.occurrences), 0),
      detail: "Reported errors", action: () => setSource(source === name ? "All sources" : name),
      actionLabel: "Filter incidents by " + name, pressed: source === name,
    }))} />
    {hours.some(n => n > 0) && <article><h3>Error activity</h3><div className="monitor-chart" aria-label="Errors per hour">{hours.map((n,i)=><div key={i} title={i===23 ? n+" this hour" : n+" errors, "+(23-i)+" hours ago"}><i style={{height:(100*n/peak)+"%"}} /></div>)}</div><footer><span>23 hours ago</span><span>This hour</span></footer></article>}
    <article><h3>Incident reports</h3><div className="actions"><input aria-label="Search reports" placeholder="Search reports" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Filter source" value={source} onChange={e=>setSource(e.target.value)}>{["All sources",...sources].map(s=><option key={s}>{s}</option>)}</select></div>
    {reports.length > 0 && <div className="monitor-table"><table><thead><tr>{["Error","Source","Service","Where","Occurrences","Last seen"].map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>{reports.filter(r=>[r.kind,r.source,r.service,r.location,r.status_code].join(" ").toLowerCase().includes(query.toLowerCase())).map(r=><tr key={[r.source,r.service,r.kind,r.location,r.status_code].join("/")}><td><details><summary>{r.kind}{r.status_code ? " · HTTP " + r.status_code : ""}</summary><p>{r.kind === "Unhandled error" ? "The browser encountered an uncaught JavaScript error." : r.kind === "Network failure" ? "The request could not reach the service or receive a response." : "The service returned a server error."}</p></details></td><td>{r.source}</td><td>{r.service}</td><td>{!r.location || r.location === "Unavailable" ? "Not recorded" : r.location}</td><td>{r.count}</td><td>{new Date(r.last_seen).toLocaleString()}</td></tr>)}</tbody></table></div>}
    {!reports.some(r=>[r.kind,r.source,r.service,r.location,r.status_code].join(" ").toLowerCase().includes(query.toLowerCase())) && <p className="monitor-empty">{reports.length ? "No reports match your search." : "No errors reported for this view in the last 24 hours."}</p>}</article></>}
  </section>;
}
