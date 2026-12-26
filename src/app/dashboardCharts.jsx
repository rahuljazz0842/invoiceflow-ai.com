import "./dashboard-detail.css";

const colors = ["#3d9a5a", "#1ea8e7", "#14b8c4", "#e7a13a", "#e05656"];

export function StatusRings({rows}) {
  const total = rows.reduce((sum,row) => sum + row.count,0);
  let end = 0;
  const stops = rows.map(({count}, index) => {
    const start = end;
    end += total ? count * 100 / total : 0;
    return colors[index] + " " + start + "% " + end + "%";
  });
  return <div className="invoice-mix">
    <div className="mix-wheel" style={{background: total ? "conic-gradient(" + stops.join(",") + ")" : "#e5e7eb"}}>
      <div><strong>{total}</strong><small>{total === 1 ? "invoice" : "invoices"}</small></div>
    </div>
    <ul>{rows.map(({value,count},index) => <li key={value}>
      <i aria-hidden="true" style={{background:colors[index]}}/><span>{value}</span>
      <strong>{count}</strong><small>{total ? Math.round(100 * count / total) : 0}%</small>
    </li>)}</ul>
  </div>;
}

export function CashFlowChart({points,cash}) {
  const peak = Math.max(1,...points.flatMap(p => [p.revenue,p.expenses]));
  const x = i => 62 + 520 * i / Math.max(1,points.length-1);
  const y = n => 177 - 155*n/peak;
  return <div className="cash-chart"><div className="chart-key"><span>Revenue</span><span>Expenses</span></div>
    <svg viewBox="0 0 610 210" role="img" aria-label="Revenue and expenses by period">
      {[0,1,2,3,4].map(i => <g key={i}><line x1="62" x2="582" y1={y(i*peak/4)} y2={y(i*peak/4)} stroke="#cbd5e1" strokeDasharray="3 4"/><text x="56" y={y(i*peak/4)+4} textAnchor="end">{Intl.NumberFormat(undefined,{notation:"compact",maximumFractionDigits:1}).format(i*peak/4)}</text></g>)}
      <defs>{["#1ea8e7","#3d9a5a"].map((color,j) => <linearGradient key={color} id={"cash-fill-"+j} x2="0" y2="1">
        <stop offset="0%" stopColor={color} stopOpacity=".22"/><stop offset="100%" stopColor={color} stopOpacity=".015"/>
      </linearGradient>)}</defs>
      {["revenue","expenses"].map((key,j) => {
        const line = points.map((p,i) => (i ? "L" : "M")+x(i)+" "+y(p[key])).join(" ");
        return <g key={key}><path d={line+" L582 177 L62 177 Z"} fill={"url(#cash-fill-"+j+")"}/><path d={line} fill="none" stroke={j ? "#3d9a5a" : "#1ea8e7"} strokeWidth="2.5" strokeLinejoin="round"/>
        {points.map((p,i) => <circle key={i} cx={x(i)} cy={y(p[key])} r="4" fill="transparent"><title>{p.label+" "+key+": "+cash(p[key])}</title></circle>)}</g>;
      })}
      {points.map((p,i) => (i % Math.ceil(points.length/6) === 0 || i === points.length-1) && <text key={i} x={x(i)} y="198" textAnchor="middle">{p.label}</text>)}
    </svg></div>;
}
