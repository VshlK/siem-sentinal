// src/pages/Alerts.jsx
import { useState, useMemo } from 'react'
import { useStore } from '../store'
import Badge from '../components/Badge'
import Modal from '../components/Modal'

export default function Alerts({ notify, navigate }) {
  const { alerts, clearAlerts, deleteAlert, escalateAlert } = useStore()
  const [search, setSearch] = useState('')
  const [sevF, setSevF] = useState('')
  const [selected, setSelected] = useState(null)
  const [bulkSelected, setBulkSelected] = useState(new Set())
  const [viewMode, setViewMode] = useState('list') // 'list' or 'correlated'
  const [showWorkflow, setShowWorkflow] = useState(false)
  const [workflowAction, setWorkflowAction] = useState('resolve')

  const filtered = alerts.filter(a =>
    (!search || a.rule?.toLowerCase().includes(search.toLowerCase()) || a.message?.toLowerCase().includes(search.toLowerCase())) &&
    (!sevF || a.severity === sevF)
  )

  // Alert Correlation: Group similar alerts
  const correlatedAlerts = useMemo(() => {
    const groups = {}
    filtered.forEach(a => {
      const key = `${a.rule}-${a.category}`
      if (!groups[key]) groups[key] = []
      groups[key].push(a)
    })
    return Object.entries(groups)
      .map(([key, items]) => ({
        key,
        rule: items[0].rule,
        category: items[0].category,
        severity: items[0].severity,
        count: items.length,
        latestTime: items[0].ts,
        items
      }))
      .sort((a, b) => b.count - a.count)
  }, [filtered])

  // Smart Recommendations based on alert patterns
  const recommendations = useMemo(() => {
    const recs = []
    const severityDistribution = {
      Critical: filtered.filter(a => a.severity === 'Critical').length,
      High: filtered.filter(a => a.severity === 'High').length,
      Medium: filtered.filter(a => a.severity === 'Medium').length
    }

    if (severityDistribution.Critical > 5) {
      recs.push({
        id: 'escalate-critical',
        icon: '🚨',
        title: 'Multiple Critical Alerts',
        suggestion: `${severityDistribution.Critical} critical alerts detected. Consider escalating to incident.`,
        action: 'Escalate All Critical'
      })
    }

    if (correlatedAlerts.some(g => g.count > 3)) {
      const top = correlatedAlerts[0]
      recs.push({
        id: 'correlation',
        icon: '🔗',
        title: 'Alert Correlation Detected',
        suggestion: `"${top.rule}" appeared ${top.count} times. These may be coordinated attacks.`,
        action: 'Review Correlated Group'
      })
    }

    const highFrequency = filtered.filter(a => {
      const count = filtered.filter(x => x.source === a.source).length
      return count > 3
    })
    if (highFrequency.length > 0) {
      const topSource = highFrequency[0].source
      recs.push({
        id: 'blocked-source',
        icon: '🚫',
        title: 'Suspicious Source IP',
        suggestion: `Source ${topSource} triggered ${highFrequency.length} alerts. Consider blacklisting.`,
        action: 'Block Source'
      })
    }

    return recs
  }, [filtered, correlatedAlerts])

  const handleEscalate = async (alertId) => {
    const inc = await escalateAlert(alertId)
    setSelected(null)
    notify(`🚨 Escalated to ${inc.id}`)
    navigate('incidents')
  }

  // Bulk Actions
  const handleBulkSelect = (alertId) => {
    const newSet = new Set(bulkSelected)
    if (newSet.has(alertId)) newSet.delete(alertId)
    else newSet.add(alertId)
    setBulkSelected(newSet)
  }

  const handleSelectAll = () => {
    if (bulkSelected.size === filtered.length) {
      setBulkSelected(new Set())
    } else {
      setBulkSelected(new Set(filtered.map(a => a.id)))
    }
  }

  const handleBulkDelete = () => {
    bulkSelected.forEach(id => deleteAlert(id))
    setBulkSelected(new Set())
    notify(`✓ Deleted ${bulkSelected.size} alerts`)
  }

  const handleBulkEscalate = async () => {
    let count = 0
    for (const id of bulkSelected) {
      await escalateAlert(id)
      count++
    }
    setBulkSelected(new Set())
    notify(`🚨 Escalated ${count} alerts to incidents`)
    navigate('incidents')
  }

  const handleWorkflowAction = () => {
    if (workflowAction === 'resolve') {
      handleBulkDelete()
      notify(`✓ Workflow: Resolved ${bulkSelected.size} alerts`)
    } else if (workflowAction === 'escalate') {
      handleBulkEscalate()
    }
    setShowWorkflow(false)
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Alert Feed</h1>
        <span className="muted">{alerts.length} total</span>
      </div>

      {/* Smart Recommendations Section */}
      {recommendations.length > 0 && (
        <div className="recommendations-section">
          <div className="rec-header">💡 Smart Recommendations</div>
          {recommendations.map(rec => (
            <div key={rec.id} className="recommendation-card">
              <div className="rec-content">
                <span className="rec-icon">{rec.icon}</span>
                <div className="rec-text">
                  <div className="rec-title">{rec.title}</div>
                  <div className="rec-suggestion">{rec.suggestion}</div>
                </div>
              </div>
              <button className="btn sm" onClick={() => {
                if (rec.id === 'escalate-critical') {
                  setBulkSelected(new Set(filtered.filter(a => a.severity === 'Critical').map(a => a.id)))
                  setWorkflowAction('escalate')
                  setShowWorkflow(true)
                } else if (rec.id === 'correlation') {
                  setViewMode('correlated')
                }
              }}>
                {rec.action}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* View Mode Toggle */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              className={`btn ${viewMode === 'list' ? 'primary' : ''}`}
              onClick={() => setViewMode('list')}
            >
              📋 List View
            </button>
            <button 
              className={`btn ${viewMode === 'correlated' ? 'primary' : ''}`}
              onClick={() => setViewMode('correlated')}
            >
              🔗 Correlated ({correlatedAlerts.length})
            </button>
          </div>
          
          {bulkSelected.size > 0 && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span className="muted">{bulkSelected.size} selected</span>
              <button className="btn sm" onClick={() => { setWorkflowAction('resolve'); setShowWorkflow(true); }}>⚙ Workflow</button>
              <button className="btn sm danger" onClick={handleBulkDelete}>Delete</button>
              <button className="btn sm" onClick={handleBulkEscalate}>Escalate</button>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <input className="search-input" placeholder="Filter alerts…" value={search} onChange={e => setSearch(e.target.value)} />
          <select className="filter-sel" value={sevF} onChange={e => setSevF(e.target.value)}>
            <option value="">All severities</option>
            <option>Critical</option><option>High</option><option>Medium</option><option>Low</option>
          </select>
          {bulkSelected.size === 0 && (
            <button className="btn" onClick={() => { clearAlerts(); notify('✓ All alerts cleared') }}>Clear all</button>
          )}
        </div>

        {/* LIST VIEW */}
        {viewMode === 'list' && (
          <div className="alert-feed">
            {filtered.length === 0
              ? <div className="empty-state">No alerts match. Ingest logs first.</div>
              : (
                <>
                  <div style={{ padding: '10px 15px', display: 'flex', alignItems: 'center', gap: '10px', borderBottom: '1px solid var(--border)', fontSize: '12px' }}>
                    <input 
                      type="checkbox" 
                      checked={bulkSelected.size === filtered.length && filtered.length > 0}
                      onChange={handleSelectAll}
                      style={{ cursor: 'pointer' }}
                    />
                    <span className="muted">Select All</span>
                  </div>
                  {filtered.map(a => (
                    <div key={a.id} className="alert-feed-row" style={{ opacity: bulkSelected.has(a.id) ? 0.8 : 1, background: bulkSelected.has(a.id) ? 'rgba(0,255,100,0.05)' : 'transparent' }}>
                      <input 
                        type="checkbox"
                        checked={bulkSelected.has(a.id)}
                        onChange={() => handleBulkSelect(a.id)}
                        onClick={e => e.stopPropagation()}
                        style={{ cursor: 'pointer' }}
                      />
                      <div className={`alert-dot dot-${a.severity?.toLowerCase()}`} />
                      <div style={{ flex: 1 }} onClick={() => setSelected(a)}>
                        <div className="alert-name">{a.rule}</div>
                        <div className="alert-sub">{a.message}</div>
                      </div>
                      <Badge severity={a.severity} />
                      <span className="muted" style={{ fontSize: 11, whiteSpace: 'nowrap' }}>{a.source}</span>
                      <span className="muted" style={{ fontSize: 10, whiteSpace: 'nowrap' }}>{a.ts}</span>
                      <button className="btn sm danger" onClick={e => { e.stopPropagation(); deleteAlert(a.id) }}>✕</button>
                    </div>
                  ))}
                </>
              )
            }
          </div>
        )}

        {/* CORRELATED VIEW */}
        {viewMode === 'correlated' && (
          <div className="correlated-view">
            {correlatedAlerts.length === 0
              ? <div className="empty-state">No alerts to correlate.</div>
              : correlatedAlerts.map((group, idx) => (
                <div key={group.key} className="correlation-group" style={{ marginBottom: '20px' }}>
                  <div className="group-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 15px', background: 'rgba(0,255,100,0.05)', borderRadius: '4px', cursor: 'pointer' }}>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: '600', color: '#00ff64', marginBottom: '4px' }}>
                        🔗 {group.rule}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
                        {group.count} similar alerts • {group.category} • {group.latestTime}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <Badge severity={group.severity} />
                      <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#00ff64', marginTop: '4px' }}>{group.count}</div>
                    </div>
                  </div>
                  <div className="group-items" style={{ marginTop: '8px', paddingLeft: '10px', borderLeft: '2px solid rgba(0,255,100,0.2)' }}>
                    {group.items.map(a => (
                      <div key={a.id} className="alert-feed-row" style={{ marginBottom: '8px', cursor: 'pointer' }} onClick={() => setSelected(a)}>
                        <div className={`alert-dot dot-${a.severity?.toLowerCase()}`} style={{ marginLeft: '5px' }} />
                        <div style={{ flex: 1 }}>
                          <div className="alert-name">{a.source}</div>
                          <div className="alert-sub">{a.message}</div>
                        </div>
                        <span className="muted" style={{ fontSize: 10 }}>{a.ts}</span>
                        <button className="btn sm danger" onClick={e => { e.stopPropagation(); deleteAlert(a.id) }}>✕</button>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            }
          </div>
        )}
      </div>

      {/* Workflow Modal */}
      {showWorkflow && (
        <Modal title="⚙ Alert Workflow" onClose={() => setShowWorkflow(false)}>
          <div style={{ marginBottom: '20px' }}>
            <div className="field-label">Select Workflow Action</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input type="radio" checked={workflowAction === 'resolve'} onChange={() => setWorkflowAction('resolve')} />
                <span>✓ Resolve & Close ({bulkSelected.size} alerts)</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input type="radio" checked={workflowAction === 'escalate'} onChange={() => setWorkflowAction('escalate')} />
                <span>🚨 Escalate to Incident ({bulkSelected.size} alerts)</span>
              </label>
            </div>
            <div className="field-label" style={{ marginTop: '15px' }}>Preview Affected Alerts</div>
            <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '4px', padding: '10px' }}>
              {Array.from(bulkSelected).slice(0, 5).map(id => {
                const a = alerts.find(x => x.id === id)
                return <div key={id} style={{ fontSize: '11px', marginBottom: '6px', color: 'var(--text-tertiary)' }}>• {a?.rule}</div>
              })}
              {bulkSelected.size > 5 && <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>... and {bulkSelected.size - 5} more</div>}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn primary" onClick={handleWorkflowAction}>Apply Workflow</button>
            <button className="btn" onClick={() => setShowWorkflow(false)}>Cancel</button>
          </div>
        </Modal>
      )}

      {selected && (
        <Modal title={`Alert: ${selected.rule}`} onClose={() => setSelected(null)}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <Badge severity={selected.severity} />
            <span className="pill">{selected.category}</span>
          </div>
          <div className="field-label">Message</div>
          <p style={{ fontSize: 12, marginBottom: 10 }}>{selected.message}</p>
          <div className="field-label">Raw Log</div>
          <pre className="raw-log">{selected.raw}</pre>
          <div className="field-grid" style={{ marginTop: 10 }}>
            <div><div className="field-label">Source</div><div className="field-val">{selected.source}</div></div>
            <div><div className="field-label">Timestamp</div><div className="field-val">{selected.ts}</div></div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <button className="btn primary" onClick={() => handleEscalate(selected.id)}>Escalate to Incident</button>
            <button className="btn" onClick={() => setSelected(null)}>Dismiss</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
