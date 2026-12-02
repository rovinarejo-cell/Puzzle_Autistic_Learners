import type { ChartRow } from './progressMetrics'

export function ProgressChart({ title, series, rows }: { title: string; series: string[]; rows: ChartRow[] }) {
  const max = Math.max(1, ...rows.flatMap(row => row.values))
  return (
    <figure className="progress-chart">
      <figcaption>{title}</figcaption>
      {rows.length === 0 ? <p>No activity recorded yet.</p> : (
        <ul role="list">
          {rows.map(row => (
            <li key={row.id}>
              <p className="chart-label">{row.label}</p>
              {row.values.map((value, index) => (
                <div key={series[index]} className="chart-line">
                  <span>{series[index]}</span>
                  <span className="chart-track" aria-hidden="true">
                    <span className={`chart-bar chart-tone-${index}`} style={{ width: `${value / max * 100}%` }} />
                  </span>
                  <strong>{value}</strong>
                </div>
              ))}
            </li>
          ))}
        </ul>
      )}
    </figure>
  )
}
