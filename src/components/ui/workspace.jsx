import { useEffect, useRef } from "react";
import { X } from "@phosphor-icons/react";
import { Button } from "./button";

export function Card({ className = "", ...props }) {
  return <section className={`rounded-2xl border border-border bg-white p-5 ${className}`} {...props} />;
}

export function Field({ label, options, multiline, children, ...props }) {
  return <label className="field"><span>{label}</span>{children ?? (options
    ? <select {...props}>{options.map(option => {
      const [value, text] = Array.isArray(option) ? option : [option, option];
      return <option key={value} value={value}>{text}</option>;
    })}</select>
    : multiline ? <textarea {...props} /> : <input {...props} />)}</label>;
}

export function Dialog({ title, close, children, sheet = false, busy = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} aria-label={title} className={sheet ? "workspace-dialog workspace-sheet" : "workspace-dialog"} onCancel={event => {
    event.preventDefault();
    if (!busy) close();
  }}>
    <div className="dialog-heading"><h2>{title}</h2><Button variant="outline" aria-label="Close dialog" disabled={busy} onClick={close}><X weight="bold" size={19} aria-hidden="true" /></Button></div>
    {children}
  </dialog>;
}

export function Table({ headers, rows, empty = "Nothing to show yet." }) {
  if (!rows.length) return <p className="empty-state">{empty}</p>;
  return <div className="table-scroll"><table className="data-table w-full text-sm"><thead><tr>{headers.map(name => <th scope="col" key={name}>{name}</th>)}</tr></thead>
    <tbody>{rows.map(([id, ...cells]) => <tr key={id}>{cells.map((cell, index) => <td key={index} data-label={headers[index]}>{cell}</td>)}</tr>)}</tbody>
  </table></div>;
}
