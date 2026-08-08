import React, { useMemo } from 'react'
import { useStore } from '../store'

function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function downloadCSV(filename, rows) {
  if (!rows || rows.length === 0) return
  const keys = Object.keys(rows[0])
  const csv = [keys.join(',')].concat(rows.map(r => keys.map(k => `"${String(r[k] ?? '')}"`).join(','))).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

const COMPLIANCE_TEMPLATES = {
  PCI: {
    id: 'PCI-DSS',
    checks: [
      'Install and maintain a firewall configuration',
      'Do not use vendor-supplied defaults for system passwords',
      'Protect stored cardholder data',
      'Encrypt transmission of cardholder data',
      'Maintain vulnerability management program',
      'Implement access control measures'
    ]
  },
  NIST: {
    id: 'NIST-SP-800-53',
    checks: [
      'Access Control (AC) policies in place',
      'Audit and Accountability (AU) configured',
      'Incident Response (IR) process established',
      'Configuration Management (CM) implemented',
      'Risk Assessment (RA) procedures in place'
    ]
  }
}

export default function Reports({ notify }) {
  const { alerts, incidents, stats } = useStore()

  const summary = useMemo(() => {
    const totalAlerts = alerts.length
    const totalIncidents = incidents.length
    const sevCounts = alerts.reduce((acc, a) => { acc[a.severity] = (acc[a.severity] || 0) + 1; return acc }, {})
    return { totalAlerts, totalIncidents, sevCounts }
  }, [alerts, incidents])

  const buildReport = (type = 'summary') => {
    const report = {
      generated_at: new Date().toISOString(),
      type,
      stats: stats || {},
      summary,
      top_alerts: alerts.slice(0, 20),
      top_incidents: incidents.slice(0, 20)
    }
    return report
  }

  const handlePrint = () => {
    const report = buildReport('compliance-summary')
    const w = window.open('', '_blank')
    if (!w) { notify('Unable to open print window'); return }
    const html = `
      <html>
        <head>
          <title>siem-sentinal Report</title>
          <style>
            body { font-family: -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial; padding: 20px; color: #111 }
            h1 { color: #00aa55 }
            table { width: 100%; border-collapse: collapse; margin-top: 12px }
            th, td { border: 1px solid #ddd; padding: 8px; font-size: 12px }
            th { background: #f6f6f6 }
            .muted { color: #666; font-size: 12px }
          </style>
        </head>
        <body>
          <h1>siem-sentinal Report</h1>
          <div class="muted">Generated: ${new Date(report.generated_at).toLocaleString()}</div>
          <h2>Summary</h2>
          <ul>
            <li>Total alerts: ${report.summary.totalAlerts}</li>
            <li>Total incidents: ${report.summary.totalIncidents}</li>
          </ul>
          <h2>Top Alerts</h2>
          <table><thead><tr><th>Time</th><th>Rule</th><th>Severity</th><th>Source</th><th>Message</th></tr></thead><tbody>
            ${report.top_alerts.map(a => `<tr><td>${a.ts}</td><td>${a.rule}</td><td>${a.severity}</td><td>${a.source || ''}</td><td>${(a.message || '').replace(/</g,'&lt;')}</td></tr>`).join('')}
          </tbody></table>
          <h2>Top Incidents</h2>
          <table><thead><tr><th>ID</th><th>Title</th><th>Severity</th><th>Status</th><th>Created</th></tr></thead><tbody>
            ${report.top_incidents.map(i => `<tr><td>${i.id}</td><td>${i.title}</td><td>${i.severity}</td><td>${i.status}</td><td>${i.created}</td></tr>`).join('')}
          </tbody></table>
        </body>
      </html>
    `
    w.document.open()
    w.document.write(html)
    w.document.close()
    w.print()
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Reporting & Compliance</h1>
        <span className="muted">Generate audit-ready exports and compliance checklists</span>
      </div>

      <div className="card">
        <div className="card-title">Quick Exports</div>
        <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
          <button className="btn" onClick={() => downloadJSON('siem-alerts.json', alerts)}>Export Alerts (JSON)</button>
          <button className="btn" onClick={() => downloadCSV('siem-alerts.csv', alerts)}>Export Alerts (CSV)</button>
          <button className="btn" onClick={() => downloadJSON('siem-incidents.json', incidents)}>Export Incidents (JSON)</button>
          <button className="btn" onClick={() => downloadCSV('siem-incidents.csv', incidents)}>Export Incidents (CSV)</button>
          <button className="btn primary" onClick={handlePrint}>Print / PDF</button>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Compliance Templates</div>
        <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
          {Object.entries(COMPLIANCE_TEMPLATES).map(([k, v]) => (
            <div key={k} style={{ flex: 1, border: '0.5px solid var(--border)', padding: 12, borderRadius: 6 }}>
              <div style={{ fontWeight: 600 }}>{k} • {v.id}</div>
              <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 6 }}>{v.checks.length} checks included</div>
              <ul style={{ marginTop: 8, fontSize: 13 }}>
                {v.checks.map((c, i) => <li key={i}>{c}</li>)}
              </ul>
              <div style={{ marginTop: 10 }}>
                <button className="btn" onClick={() => downloadJSON(`${k}-checks.json`, v)}>Download JSON</button>
                <button className="btn" style={{ marginLeft: 8 }} onClick={() => { notify('✓ Compliance checklist saved'); }}>Mark Complete</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-title">Scheduled Reports</div>
        <div style={{ fontSize: 13, color: 'var(--text-tertiary)', marginTop: 6 }}>
          Create scheduled snapshots (daily/weekly/monthly) for audit retention. Currently supports manual export; schedule automation can be configured on the backend.
        </div>
        <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
          <button className="btn" onClick={() => { const r = buildReport('daily'); downloadJSON('report-daily.json', r); notify('✓ Daily report exported') }}>Export Daily Snapshot</button>
          <button className="btn" onClick={() => { const r = buildReport('weekly'); downloadJSON('report-weekly.json', r); notify('✓ Weekly report exported') }}>Export Weekly Snapshot</button>
        </div>
      </div>

    </div>
  )
}
