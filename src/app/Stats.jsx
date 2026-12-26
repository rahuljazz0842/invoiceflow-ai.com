import { ArrowUpRight, BellRinging, ChartBar, FileText, Receipt, Users, Wallet } from "@phosphor-icons/react";

const icons = [Wallet, FileText, BellRinging, ChartBar, Receipt, Users];
const tones = ["blue", "teal", "amber", "green", "violet", "rose"];

export function Stats({ values, cards }) {
  const metrics = cards ?? values.map(([name, value]) => ({ name, value }));
  return <div className="stat-grid dashboard-stats">
    {metrics.map(({ name, value, detail, Icon: MetricIcon, tone, action, actionLabel, pressed, trend = [] }, index) => {
      const Icon = MetricIcon ?? icons[index % icons.length];
      const peak = Math.max(1, ...trend);
      const points = trend.map((amount, position) =>
        (2 + 96 * position / Math.max(1, trend.length - 1)) + "," + (36 - 32 * amount / peak)
      ).join(" ");
      return <article key={name} className="kpi" data-tone={tone ?? tones[index % tones.length]}>
        <div className="dashboard-stat-title">
          <span className="kpi-icon"><Icon size={16} aria-hidden="true" /></span>
          <h2>{name}</h2>
          {action && <button type="button" aria-label={actionLabel ?? "View " + name.toLowerCase() + " details"} aria-pressed={pressed} onClick={action}><ArrowUpRight size={15} aria-hidden="true" /></button>}
        </div>
        <strong>{value}</strong>
        {(detail || trend.length > 1) && <div className="dashboard-stat-detail"><span>{detail}</span>
          {trend.length > 1 && <svg viewBox="0 0 100 40" role="img" aria-label={name + " trend"}>
            <polygon points={"2,38 " + points + " 98,38"} fill="currentColor" opacity=".10" />
            <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
          </svg>}
        </div>}
      </article>;
    })}
  </div>;
}

