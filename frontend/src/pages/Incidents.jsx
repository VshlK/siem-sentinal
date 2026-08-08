// src/pages/Incidents.jsx
import { useState, useMemo } from 'react'
import { useStore } from '../store'
import Badge from '../components/Badge'
import Modal from '../components/Modal'

const MITRE_TACTICS = {
  'Reconnaissance': { id: 'TA0043', techniques: ['Active Scanning', 'Gather Victim Identity Info', 'Search Victim-Owned Websites'] },
  'Resource Development': { id: 'TA0042', techniques: ['Acquire Infrastructure', 'Create Accounts', 'Develop Capabilities'] },
  'Initial Access': { id: 'TA0001', techniques: ['Phishing', 'Supply Chain Compromise', 'Valid Accounts'] },
  'Execution': { id: 'TA0002', techniques: ['User Execution', 'Command and Scripting', 'Scheduled Task'] },
  'Persistence': { id: 'TA0003', techniques: ['Account Manipulation', 'Backdoor', 'Scheduled Task'] },
  'Privilege Escalation': { id: 'TA0004', techniques: ['Abuse Elevation Control Mechanism', 'Access Token Manipulation', 'Boot/Logon Autostart Execution'] },
  'Defense Evasion': { id: 'TA0005', techniques: ['Masquerading', 'Obfuscated Files or Information', 'Signed Script Proxy Execution'] },
  'Credential Access': { id: 'TA0006', techniques: ['Brute Force', 'Credential Stuffing', 'Credential Dumping'] },
  'Discovery': { id: 'TA0007', techniques: ['Account Discovery', 'Application Window Discovery', 'File and Directory Discovery'] },
  'Lateral Movement': { id: 'TA0008', techniques: ['Exploitation of Remote Services', 'Internal Spearphishing', 'Pass the Hash'] },
  'Collection': { id: 'TA0009', techniques: ['Data Staged', 'Data from Local System', 'Email Collection'] },
  'Command and Control': { id: 'TA0011', techniques: ['Application Layer Protocol', 'Proxy', 'Encrypted Channel'] },
  'Exfiltration': { id: 'TA0010', techniques: ['Data Compressed', 'Data Transfer Size Limits', 'Exfiltration Over C2 Channel'] },
  'Impact': { id: 'TA0040', techniques: ['Data Destruction', 'Data Encrypted for Impact', 'Service Stop'] }
}

const RESPONSE_TEMPLATES = {
  'phishing': {
    name: 'Phishing Response',
    description: 'Standard phishing incident response template',
    steps: [
      '1. Isolate affected user accounts',
      '2. Review email logs and identify all recipients',
      '3. Block sender domain/email',
      '4. Scan for malware/payload execution',
      '5. Reset credentials for compromised accounts',
      '6. Notify affected users'
    ]
  },
  'malware': {
    name: 'Malware Response',
    description: 'Malware/ransomware incident response',
    steps: [
      '1. Isolate infected systems from network',
      '2. Preserve logs and memory dump',
      '3. Scan all connected systems',
      '4. Review file access logs from infected system',
      '5. Restore from clean backup if encrypted',
      '6. Patch vulnerabilities'
    ]
  },
  'intrusion': {
    name: 'Intrusion Response',
    description: 'Active intrusion/breach response',
    steps: [
      '1. Preserve evidence (logs, network capture)',
      '2. Block attacker IP/domain',
      '3. Review lateral movement attempts',
      '4. Check for persistent backdoors',
      '5. Identify compromised credentials',
      '6. Notify incident response team'
    ]
  },
  'ddos': {
    name: 'DDoS Response',
    description: 'Distributed Denial of Service response',
    steps: [
      '1. Identify attack source/pattern',
      '2. Enable DDoS mitigation (rate limiting)',
      '3. Route traffic through DDoS protection service',
      '4. Block malicious source IPs',
      '5. Monitor service availability',
      '6. Document attack metrics'
    ]
  }
}

export default function Incidents({ notify, navigate }) {
  const { incidents, createIncident, updateIncident, alerts } = useStore()
  const [search, setSearch] = useState('')
  const [statusF, setStatusF] = useState('')
  const [sevF, setSevF] = useState('')
  const [selected, setSelected] = useState(null)
  const [newEntry, setNewEntry] = useState('')
  const [newComment, setNewComment] = useState('')
  const [showTemplates, setShowTemplates] = useState(false)
  const [showMitre, setShowMitre] = useState(false)
  const [selectedTactic, setSelectedTactic] = useState('')

  const filtered = incidents.filter(i =>
    (!search || i.title.toLowerCase().includes(search.toLowerCase()) || i.id.toLowerCase().includes(search.toLowerCase())) &&
    (!statusF || i.status === statusF) &&
    (!sevF || i.severity === sevF)
  )

  // Auto-calculate severity based on related alerts
  const calculateSeverity = (incidentId) => {
    const relatedAlerts = alerts.filter(a => a.incident_id === incidentId)
    const severityScore = {
      'Critical': 100,
      'High': 50,
      'Medium': 25,
      'Low': 10
    }
    
    const totalScore = relatedAlerts.reduce((sum, a) => sum + (severityScore[a.severity] || 0), 0)
    
    if (totalScore >= 100) return 'Critical'
    if (totalScore >= 50) return 'High'
    if (totalScore >= 25) return 'Medium'
    return 'Low'
  }

  // Calculate incident metrics
  const incidentMetrics = useMemo(() => {
    return incidents.map(inc => {
      const relatedAlerts = alerts.filter(a => a.incident_id === inc.id)
      const autoSeverity = calculateSeverity(inc.id)
      return {
        ...inc,
        relatedAlertCount: relatedAlerts.length,
        autoSeverity,
        severity: inc.severity || autoSeverity
      }
    })
  }, [incidents, alerts])

  const filteredWithMetrics = incidentMetrics.filter(i =>
    (!search || i.title.toLowerCase().includes(search.toLowerCase()) || i.id.toLowerCase().includes(search.toLowerCase())) &&
    (!statusF || i.status === statusF) &&
    (!sevF || i.severity === sevF)
  )

  const handleCreate = async () => {
    const inc = await createIncident({ title: 'New Investigation', severity: 'Medium' })
    notify(`✓ Incident ${inc.id} created`)
  }

  const handleStatusChange = async (id, status) => {
    await updateIncident(id, { status })
    setSelected(s => s?.id === id ? { ...s, status } : s)
    notify('✓ Status updated')
  }

  const handleAddEntry = async () => {
    if (!newEntry.trim() || !selected) return
    const time = new Date().toLocaleTimeString()
    const timeline = [...(selected.timeline || []), { time, text: newEntry }]
    const updated = await updateIncident(selected.id, { timeline })
    setSelected(updated)
    setNewEntry('')
    notify('✓ Timeline updated')
  }

  const handleAddComment = async () => {
    if (!newComment.trim() || !selected) return
    const timestamp = new Date().toISOString()
    const comments = [...(selected.comments || []), { text: newComment, timestamp, author: 'Security Team' }]
    const updated = await updateIncident(selected.id, { comments })
    setSelected(updated)
    setNewComment('')
    notify('✓ Comment added')
  }

  const handleApplyTemplate = async (templateKey) => {
    if (!selected) return
    const template = RESPONSE_TEMPLATES[templateKey]
    const timeline = [...(selected.timeline || [])]
    template.steps.forEach(step => {
      const time = new Date().toLocaleTimeString()
      timeline.push({ time, text: `[Template] ${step}` })
    })
    const updated = await updateIncident(selected.id, { timeline })
    setSelected(updated)
    setShowTemplates(false)
    notify(`✓ Applied "${template.name}" template`)
  }

  const handleApplyMitre = async (tactic) => {
    if (!selected) return
    const updated = await updateIncident(selected.id, { mitre_tactic: tactic })
    setSelected(updated)
    setShowMitre(false)
    notify(`✓ Mapped to MITRE ATT&CK: ${tactic}`)
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Incident Management</h1>
        <span className="muted">{filteredWithMetrics.length} incidents</span>
      </div>

      <div className="card">
        <div className="toolbar">
          <input className="search-input" placeholder="Search incidents…" value={search} onChange={e => setSearch(e.target.value)} />
          <select className="filter-sel" value={statusF} onChange={e => setStatusF(e.target.value)}>
            <option value="">All status</option>
            <option>Open</option><option>Investigating</option><option>Resolved</option>
          </select>
          <select className="filter-sel" value={sevF} onChange={e => setSevF(e.target.value)}>
            <option value="">All severity</option>
            <option>Critical</option><option>High</option><option>Medium</option><option>Low</option>
          </select>
          <button className="btn primary" onClick={handleCreate}>+ New Incident</button>
        </div>

        <table className="data-table">
          <thead><tr><th>ID</th><th>Title</th><th>Severity</th><th>Status</th><th>Alerts</th><th>Assigned</th><th>Created</th><th></th></tr></thead>
          <tbody>
            {filteredWithMetrics.map(i => (
              <tr key={i.id} onClick={() => setSelected(i)} style={{ cursor: 'pointer' }}>
                <td><span className="mono-id">{i.id}</span></td>
                <td>{i.title}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Badge severity={i.severity} />
                    {i.relatedAlertCount > 0 && <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>({i.relatedAlertCount})</span>}
                  </div>
                </td>
                <td><Badge status={i.status} /></td>
                <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{i.relatedAlertCount}</td>
                <td>{i.assigned || '—'}</td>
                <td className="muted">{i.created}</td>
                <td><button className="btn sm" onClick={e => { e.stopPropagation(); setSelected(i) }}>View</button></td>
              </tr>
            ))}
            {filteredWithMetrics.length === 0 && <tr><td colSpan={8}><div className="empty-state">No incidents match.</div></td></tr>}
          </tbody>
        </table>
      </div>

      {selected && (
        <Modal title={`${selected.id} · ${selected.title}`} onClose={() => setSelected(null)}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <Badge severity={selected.severity} />
            <Badge status={selected.status} />
            {selected.mitre_tactic && <span className="pill" style={{ background: 'rgba(100, 150, 255, 0.2)', border: '1px solid rgba(100, 150, 255, 0.4)' }}>🎯 {selected.mitre_tactic}</span>}
            {selected.relatedAlertCount > 0 && <span className="pill" style={{ background: 'rgba(255, 200, 0, 0.2)', border: '1px solid rgba(255, 200, 0, 0.4)' }}>⚠ {selected.relatedAlertCount} alerts</span>}
          </div>

          {selected.description && <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>{selected.description}</p>}

          <div className="field-grid">
            <div><div className="field-label">Affected</div><div className="field-val">{selected.affected || 'N/A'}</div></div>
            <div><div className="field-label">Assigned</div><div className="field-val">{selected.assigned || 'Unassigned'}</div></div>
            <div><div className="field-label">IOCs</div><div className="field-val mono">{selected.ioc || 'None'}</div></div>
            <div><div className="field-label">Created</div><div className="field-val">{selected.created}</div></div>
          </div>

          {/* Response Templates Section */}
          <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
            <button 
              className="btn sm" 
              onClick={() => setShowTemplates(!showTemplates)}
              style={{ marginBottom: '8px', width: '100%' }}
            >
              📋 {showTemplates ? 'Hide' : 'Apply'} Response Templates
            </button>
            {showTemplates && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                {Object.entries(RESPONSE_TEMPLATES).map(([key, template]) => (
                  <div 
                    key={key}
                    style={{ 
                      background: 'var(--bg-secondary)', 
                      border: '0.5px solid var(--border)', 
                      borderRadius: '4px', 
                      padding: '8px',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                    onClick={() => handleApplyTemplate(key)}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-tertiary)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-secondary)'}
                  >
                    <div style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-primary)' }}>{template.name}</div>
                    <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginTop: '2px' }}>{template.steps.length} steps</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* MITRE ATT&CK Mapping */}
          <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
            <button 
              className="btn sm" 
              onClick={() => setShowMitre(!showMitre)}
              style={{ marginBottom: '8px', width: '100%' }}
            >
              🎯 {showMitre ? 'Hide' : 'Map'} MITRE ATT&CK Tactic
            </button>
            {showMitre && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', maxHeight: '200px', overflowY: 'auto', marginBottom: '12px' }}>
                {Object.keys(MITRE_TACTICS).map(tactic => (
                  <div 
                    key={tactic}
                    onClick={() => handleApplyMitre(tactic)}
                    style={{
                      background: selected.mitre_tactic === tactic ? 'rgba(100, 150, 255, 0.2)' : 'var(--bg-secondary)',
                      border: selected.mitre_tactic === tactic ? '1px solid rgba(100, 150, 255, 0.5)' : '0.5px solid var(--border)',
                      borderRadius: '4px',
                      padding: '6px 8px',
                      cursor: 'pointer',
                      fontSize: '10px',
                      fontWeight: '500',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={e => !selected.mitre_tactic && (e.currentTarget.style.background = 'var(--bg-tertiary)')}
                    onMouseLeave={e => !selected.mitre_tactic && (e.currentTarget.style.background = 'var(--bg-secondary)')}
                  >
                    {tactic}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Timeline Section */}
          <div className="field-label" style={{ marginTop: '16px', marginBottom: '8px' }}>📅 Timeline</div>
          <div className="timeline" style={{ maxHeight: '200px', overflowY: 'auto', marginBottom: '10px' }}>
            {(selected.timeline || []).map((t, i) => (
              <div key={i} className="tl-item">
                <div className="tl-dot" />
                <div className="tl-time">{t.time}</div>
                <div className="tl-text">{t.text}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6, marginBottom: '16px' }}>
            <input className="search-input" style={{ flex: 1 }} placeholder="Add timeline entry…" value={newEntry} onChange={e => setNewEntry(e.target.value)} />
            <button className="btn" onClick={handleAddEntry}>Add</button>
          </div>

          {/* Comments Section */}
          <div className="field-label" style={{ marginBottom: '8px' }}>💬 Comments & Notes</div>
          <div style={{ background: 'var(--bg-secondary)', borderRadius: '4px', padding: '10px', maxHeight: '200px', overflowY: 'auto', marginBottom: '10px' }}>
            {(selected.comments || []).map((c, i) => (
              <div key={i} style={{ marginBottom: '8px', paddingBottom: '8px', borderBottom: i < (selected.comments?.length - 1) ? '0.5px solid var(--border)' : 'none' }}>
                <div style={{ fontSize: '10px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '2px' }}>
                  {c.author} · {new Date(c.timestamp).toLocaleString()}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-primary)' }}>{c.text}</div>
              </div>
            ))}
            {(!selected.comments || selected.comments.length === 0) && (
              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', textAlign: 'center', padding: '12px' }}>No comments yet</div>
            )}
          </div>
          <div style={{ display: 'flex', gap: 6, marginBottom: '16px' }}>
            <input className="search-input" style={{ flex: 1 }} placeholder="Add comment…" value={newComment} onChange={e => setNewComment(e.target.value)} />
            <button className="btn" onClick={handleAddComment}>Post</button>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: 8 }}>
            <select className="filter-sel" value={selected.status} onChange={e => handleStatusChange(selected.id, e.target.value)} style={{ flex: 1 }}>
              <option>Open</option><option>Investigating</option><option>Resolved</option>
            </select>
            <button className="btn primary" onClick={() => { notify('✓ Incident saved'); setSelected(null) }}>Close</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
