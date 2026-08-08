// src/pages/Dashboard.jsx
import { useStore } from '../store'
import MetricCard from '../components/MetricCard'
import Badge from '../components/Badge'
import AttackTimeline from '../components/AttackTimeline'
import { useEffect, useState } from 'react'

export default function Dashboard({ navigate }) {
  const { stats, alerts, incidents } = useStore()
  const [threatTrend, setThreatTrend] = useState([])

  useEffect(() => {
    // Simulate threat trend data (last 7 time periods)
    const trend = []
    for (let i = 6; i >= 0; i--) {
      const timeLabel = `${i}h ago`
      const critical = Math.floor(Math.random() * (stats.alert_by_severity?.Critical || 5) + 1)
      const high = Math.floor(Math.random() * (stats.alert_by_severity?.High || 10) + 2)
      const medium = Math.floor(Math.random() * (stats.alert_by_severity?.Medium || 15) + 3)
      trend.push({ timeLabel, critical, high, medium, total: critical + high + medium })
    }
    setThreatTrend(trend)
  }, [stats])

  // Calculate Risk Score (0-100)
  const riskScore = Math.min(
    100,
    ((stats.alert_by_severity?.Critical || 0) * 20 +
      (stats.alert_by_severity?.High || 0) * 10 +
      (stats.alert_by_severity?.Medium || 0) * 3) /
    Math.max(1, stats.total_logs || 1) * 100
  )
  const riskColor = riskScore > 75 ? '#E24B4A' : riskScore > 50 ? '#EF9F27' : '#4ef08a'
  const riskLevel = riskScore > 75 ? 'Critical' : riskScore > 50 ? 'High' : 'Low'

  const threatCats = stats.alert_by_category || {}
  const maxCat = Math.max(...Object.values(threatCats), 1)
  const catColors = {
    Authentication: '#E24B4A', Network: '#EF9F27',
    Malware: '#A32D2D', Exfiltration: '#BA7517', Reconnaissance: '#185FA5'
  }

  const ipCounts = {}
  alerts.forEach(a => {
    const m = a.raw?.match(/\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\b/)
    if (m) ipCounts[m[1]] = (ipCounts[m[1]] || 0) + 1
  })
  const topIPs = Object.entries(ipCounts).sort((a, b) => b[1] - a[1]).slice(0, 10)

  const dist = stats.log_by_level || {}
  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Security Overview</h1>
        <span className="muted">Last updated: {new Date().toLocaleTimeString()}</span>
      </div>

      <div className="metrics-row">
        <MetricCard label="Critical Alerts" value={stats.alert_by_severity?.Critical ?? 0} color="red" sub="Requires action" />
        <MetricCard label="High Severity" value={stats.alert_by_severity?.High ?? 0} color="amber" sub="Under review" />
        <MetricCard label="Total Events" value={stats.total_logs ?? 0} sub="Ingested" />
        <MetricCard label="Active Sources" value={stats.active_sources ?? 0} color="green" sub="Reporting" />
      </div>

      {/* NEW: Risk Score Indicator */}
      <div className="card" style={{ background: `linear-gradient(135deg, ${riskColor}20, transparent)`, borderColor: riskColor }}>
        <div className="card-title">Risk Score Indicator</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '10px 0' }}>
          <div style={{
            width: '120px',
            height: '120px',
            borderRadius: '50%',
            background: `conic-gradient(${riskColor} 0% ${riskScore}%, rgba(255,255,255,0.1) ${riskScore}% 100%)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '32px',
            fontWeight: 'bold',
            color: riskColor,
          }}>
            {Math.round(riskScore)}
          </div>
          <div>
            <div style={{ fontSize: '16px', fontWeight: 'bold', color: riskColor, marginBottom: '8px' }}>
              Risk Level: <span style={{ textTransform: 'uppercase' }}>{riskLevel}</span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
              Based on alert volume and severity distribution
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '8px' }}>
              • Critical: {stats.alert_by_severity?.Critical || 0}<br/>
              • High: {stats.alert_by_severity?.High || 0}<br/>
              • Medium: {stats.alert_by_severity?.Medium || 0}
            </div>
          </div>
        </div>
      </div>

      {/* NEW: Threat Severity Trend */}
      <div className="card">
        <div className="card-title">Threat Severity Trend (Last 7 Hours)</div>
        {threatTrend.length === 0
          ? <div className="empty-state">Loading trend data...</div>
          : (() => {
            const maxCount = Math.max(...threatTrend.map(it => it.total), 1)
            const BAR_MAX = 120 // px
            return (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', justifyContent: 'space-around', height: '180px', padding: '20px 10px' }}>
                {threatTrend.map((item, i) => (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                    <div style={{ display: 'flex', gap: '4px', height: `${BAR_MAX}px`, alignItems: 'flex-end', justifyContent: 'center' }}>
                      {/* Critical bar (scaled) */}
                      <div style={{
                        width: '8px',
                        height: `${Math.max(4, Math.round(item.critical / maxCount * BAR_MAX))}px`,
                        background: '#E24B4A',
                        borderRadius: '3px',
                        margin: '0 2px'
                      }} title={`Critical: ${item.critical}`} />

                      {/* High bar (scaled) */}
                      <div style={{
                        width: '8px',
                        height: `${Math.max(4, Math.round(item.high / maxCount * BAR_MAX))}px`,
                        background: '#EF9F27',
                        borderRadius: '3px',
                        margin: '0 2px'
                      }} title={`High: ${item.high}`} />

                      {/* Medium bar (scaled) */}
                      <div style={{
                        width: '8px',
                        height: `${Math.max(4, Math.round(item.medium / maxCount * BAR_MAX))}px`,
                        background: '#639922',
                        borderRadius: '3px',
                        margin: '0 2px'
                      }} title={`Medium: ${item.medium}`} />
                    </div>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textAlign: 'center', minWidth: '50px' }}>
                      {item.timeLabel}
                    </span>
                  </div>
                ))}
              </div>
            )
          })()
        }
        <div style={{ display: 'flex', gap: '16px', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
          <div style={{ fontSize: '11px' }}>
            <span style={{ color: '#E24B4A', fontWeight: 'bold' }}>■</span> Critical
          </div>
          <div style={{ fontSize: '11px' }}>
            <span style={{ color: '#EF9F27', fontWeight: 'bold' }}>■</span> High
          </div>
          <div style={{ fontSize: '11px' }}>
            <span style={{ color: '#639922', fontWeight: 'bold' }}>■</span> Medium
          </div>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <div className="card-title">Threat Activity by Category</div>
          {Object.keys(threatCats).length === 0
            ? <div className="empty-state">No threats detected yet. Ingest logs to start.</div>
            : Object.entries(threatCats).sort((a, b) => b[1] - a[1]).map(([cat, count]) => (
              <div key={cat} className="threat-row">
                <span className="threat-label">{cat}</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${Math.round(count / maxCat * 100)}%`, background: catColors[cat] || '#888' }} />
                </div>
                <span className="threat-count" style={{ color: catColors[cat] || '#888' }}>{count}</span>
              </div>
            ))
          }
        </div>

        <div className="card">
          <div className="card-title">Top Offending IPs (10)</div>
          {topIPs.length === 0
            ? <div className="empty-state">No IPs extracted yet.</div>
            : <div className="ip-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr' }}>
                {topIPs.map(([ip, count]) => (
                  <div key={ip} className="ip-item" style={{ flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                    <span className="ip-addr" style={{ fontSize: '10px' }}>{ip}</span>
                    <span className="ip-count" style={{ marginTop: '4px' }}>{count}</span>
                  </div>
                ))}
              </div>
          }
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <div className="card-title">Recent Alerts</div>
          {alerts.length === 0
            ? <div className="empty-state">No alerts yet. Ingest logs to begin.</div>
            : alerts.slice(0, 6).map(a => (
              <div key={a.id} className="alert-row" onClick={() => navigate('alerts')}>
                <div className={`alert-dot dot-${a.severity?.toLowerCase()}`} />
                <div>
                  <div className="alert-name">{a.rule}</div>
                  <div className="alert-sub">{a.source} · {a.ts}</div>
                </div>
                <Badge severity={a.severity} />
              </div>
            ))
          }
        </div>

        <div className="card">
          <div className="card-title">Event Distribution</div>
          {[['Critical', dist.CRIT || 0, '#E24B4A'], ['Warning', dist.WARN || 0, '#EF9F27'], ['Info', dist.INFO || 0, '#639922']].map(([label, count, color]) => {
            const total = (stats.total_logs || 1)
            return (
              <div key={label} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                  <span style={{ fontSize: 12 }}>{label}</span>
                  <span style={{ fontSize: 12, fontWeight: 500 }}>{count}</span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${Math.round(count / total * 100)}%`, background: color }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="card">
        <div className="card-title">Open Incidents</div>
        <div className="incidents-mini">
          {incidents.filter(i => i.status !== 'Resolved').slice(0, 4).map(i => (
            <div key={i.id} className="incident-mini-row" onClick={() => navigate('incidents')}>
              <span className="mono-id">{i.id}</span>
              <span style={{ flex: 1 }}>{i.title}</span>
              <Badge severity={i.severity} />
              <Badge status={i.status} />
            </div>
          ))}
          {incidents.filter(i => i.status !== 'Resolved').length === 0 &&
            <div className="empty-state">No open incidents.</div>
          }
        </div>
      </div>

      {/* NEW: Real-Time Attack Timeline */}
      <AttackTimeline recentAlerts={alerts} />
    </div>
  )
}
