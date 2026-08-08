// src/pages/Rules.jsx
import { useState, useMemo } from 'react'
import { useStore } from '../store'
import Badge from '../components/Badge'
import Modal from '../components/Modal'

export default function Rules({ notify }) {
  const { rules, toggleRule, addRule, deleteRule, alerts } = useStore()
  const [catF, setCatF] = useState('')
  const [showNew, setShowNew] = useState(false)
  const [showTest, setShowTest] = useState(null)
  const [showMetrics, setShowMetrics] = useState(false)
  const [form, setForm] = useState({ name: '', pattern: '', severity: 'Medium', category: 'Authentication', desc: '', schedule: 'realtime', tags: '' })
  const [testInput, setTestInput] = useState('')
  const [testResult, setTestResult] = useState(null)
  const [scheduleType, setScheduleType] = useState('realtime')

  const filtered = catF ? rules.filter(r => r.category === catF) : rules

  // Calculate rule effectiveness metrics
  const ruleMetrics = useMemo(() => {
    return rules.map(rule => {
      const rulAlerts = alerts.filter(a => a.rule === rule.name)
      const alertsByDay = {}
      
      rulAlerts.forEach(a => {
        const day = new Date(a.ts).toLocaleDateString()
        alertsByDay[day] = (alertsByDay[day] || 0) + 1
      })

      const totalAlerts = rulAlerts.length
      const avgAlertsPerDay = totalAlerts > 0 ? (totalAlerts / Math.max(1, Object.keys(alertsByDay).length)).toFixed(2) : 0
      const falsePositives = rulAlerts.filter(a => a.false_positive).length
      const detectionRate = totalAlerts > 0 ? (((totalAlerts - falsePositives) / totalAlerts) * 100).toFixed(1) : 0

      return {
        ruleId: rule.id,
        totalAlerts,
        falsePositives,
        falsePositiveRate: totalAlerts > 0 ? ((falsePositives / totalAlerts) * 100).toFixed(1) : 0,
        detectionRate,
        avgAlertsPerDay,
        trend: Object.values(alertsByDay).length > 1 
          ? Object.values(alertsByDay)[Object.values(alertsByDay).length - 1] > Object.values(alertsByDay)[0] 
            ? 'increasing' 
            : 'decreasing'
          : 'stable'
      }
    })
  }, [rules, alerts])

  // Test rule pattern
  const handleTestRule = () => {
    if (!testInput.trim() || !showTest) return
    
    try {
      const regex = new RegExp(showTest.pattern, 'gi')
      const matches = testInput.match(regex) || []
      const isMatch = regex.test(testInput)
      
      setTestResult({
        success: isMatch,
        matches: matches.length,
        message: isMatch ? `✓ Pattern matched ${matches.length} time(s)` : `✗ Pattern did not match`,
        samples: matches.slice(0, 5)
      })
    } catch (e) {
      setTestResult({
        success: false,
        error: `Invalid regex: ${e.message}`
      })
    }
  }

  const handleSave = async () => {
    if (!form.name || !form.pattern) { notify('⚠ Name and pattern required'); return }
    const ruleData = {
      ...form,
      schedule: scheduleType,
      tags: form.tags.split(',').map(t => t.trim()).filter(t => t)
    }
    await addRule(ruleData)
    setShowNew(false)
    setForm({ name: '', pattern: '', severity: 'Medium', category: 'Authentication', desc: '', schedule: 'realtime', tags: '' })
    setScheduleType('realtime')
    notify(`✓ Rule "${form.name}" added`)
  }

  const getRuleMetric = (ruleId) => {
    return ruleMetrics.find(m => m.ruleId === ruleId) || {}
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Detection Rules</h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select className="filter-sel" value={catF} onChange={e => setCatF(e.target.value)}>
            <option value="">All categories</option>
            <option>Authentication</option><option>Network</option><option>Malware</option>
            <option>Exfiltration</option><option>Reconnaissance</option>
          </select>
          <button className="btn" onClick={() => setShowMetrics(!showMetrics)}>📊 Metrics</button>
          <button className="btn primary" onClick={() => setShowNew(true)}>+ Add Rule</button>
        </div>
      </div>

      {/* Rule Effectiveness Metrics Dashboard */}
      {showMetrics && (
        <div className="card" style={{ marginBottom: '20px', background: 'linear-gradient(135deg, rgba(0, 255, 100, 0.05), rgba(50, 150, 100, 0.05))' }}>
          <div style={{ fontSize: '13px', fontWeight: '600', color: '#00ff64', marginBottom: '12px' }}>📊 Rule Effectiveness Metrics</div>
          <div className="metrics-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
            {ruleMetrics.map(m => {
              const rule = rules.find(r => r.id === m.ruleId)
              return (
                <div key={m.ruleId} style={{ background: 'var(--bg-primary)', border: '0.5px solid rgba(0,255,100,0.2)', borderRadius: '6px', padding: '12px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '8px' }}>{rule?.name}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '11px' }}>
                    <div>
                      <div style={{ color: 'var(--text-tertiary)', marginBottom: '2px' }}>Total Alerts</div>
                      <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#00ff64' }}>{m.totalAlerts}</div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-tertiary)', marginBottom: '2px' }}>Detection Rate</div>
                      <div style={{ fontSize: '14px', fontWeight: 'bold', color: m.detectionRate > 90 ? '#00ff64' : m.detectionRate > 70 ? '#ffaa00' : '#ff3333' }}>{m.detectionRate}%</div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-tertiary)', marginBottom: '2px' }}>False Positives</div>
                      <div style={{ fontSize: '12px', color: m.falsePositiveRate > 20 ? '#ff3333' : '#00ff64' }}>{m.falsePositives} ({m.falsePositiveRate}%)</div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-tertiary)', marginBottom: '2px' }}>Trend</div>
                      <div style={{ fontSize: '11px', color: m.trend === 'increasing' ? '#ff3333' : '#00ff64' }}>
                        {m.trend === 'increasing' ? '📈 Up' : m.trend === 'decreasing' ? '📉 Down' : '➡️ Stable'}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {filtered.map(r => {
          const metrics = getRuleMetric(r.id)
          return (
            <div key={r.id} className="rule-card">
              <div className={`rule-toggle ${r.enabled ? 'on' : ''}`} onClick={() => toggleRule(r.id)} title={r.enabled ? 'Disable' : 'Enable'} />
              <div className="rule-body">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3, flexWrap: 'wrap' }}>
                  <span className="rule-name">{r.name}</span>
                  <Badge severity={r.severity} />
                  <span className="pill">{r.category}</span>
                  
                  {r.schedule && r.schedule !== 'realtime' && (
                    <span className="pill" style={{ background: 'rgba(100, 150, 255, 0.2)', border: '0.5px solid rgba(100, 150, 255, 0.4)', color: '#6496ff' }}>
                      🕐 {r.schedule}
                    </span>
                  )}
                  
                  {metrics.totalAlerts > 0 && (
                    <span className="pill danger" style={{ cursor: 'pointer' }} onClick={() => setShowMetrics(true)}>
                      {metrics.totalAlerts} hit{metrics.totalAlerts > 1 ? 's' : ''} · {metrics.detectionRate}%
                    </span>
                  )}
                  
                  {!r.enabled && <span className="pill muted">disabled</span>}
                </div>
                <div className="rule-desc">{r.desc}</div>
                
                {r.tags && r.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: '4px', marginBottom: '6px', flexWrap: 'wrap' }}>
                    {r.tags.map(tag => (
                      <span key={tag} style={{ fontSize: '9px', background: 'rgba(0,255,100,0.1)', color: '#00ff64', padding: '2px 6px', borderRadius: '3px' }}>
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
                
                <code className="rule-pattern">{r.pattern}</code>
              </div>
              
              <div style={{ display: 'flex', gap: '4px' }}>
                <button 
                  className="btn sm" 
                  onClick={() => setShowTest(r)}
                  title="Test pattern"
                  style={{ background: 'rgba(100, 150, 255, 0.2)', color: '#6496ff', border: '0.5px solid rgba(100, 150, 255, 0.4)' }}
                >
                  🧪 Test
                </button>
                <button className="btn sm danger" onClick={() => { deleteRule(r.id); notify('✓ Rule deleted') }} title="Delete rule">✕</button>
              </div>
            </div>
          )
        })}
        {filtered.length === 0 && <div className="empty-state">No rules found.</div>}
      </div>

      {/* Add Rule Modal */}
      {showNew && (
        <Modal title="Add Detection Rule" onClose={() => setShowNew(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <label className="field-label">Rule Name</label>
              <input className="search-input" style={{ width: '100%' }} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Brute Force SSH" />
            </div>
            <div>
              <label className="field-label">Pattern (regex)</label>
              <input className="search-input mono" style={{ width: '100%' }} value={form.pattern} onChange={e => setForm(f => ({ ...f, pattern: e.target.value }))} placeholder="e.g. failed.password|invalid.user" />
            </div>
            <div>
              <label className="field-label">Severity</label>
              <select className="filter-sel" style={{ width: '100%' }} value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value }))}>
                <option>Critical</option><option>High</option><option>Medium</option><option>Low</option>
              </select>
            </div>
            <div>
              <label className="field-label">Category</label>
              <select className="filter-sel" style={{ width: '100%' }} value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                <option>Authentication</option><option>Network</option><option>Malware</option><option>Exfiltration</option><option>Reconnaissance</option>
              </select>
            </div>
            <div>
              <label className="field-label">Schedule</label>
              <select className="filter-sel" style={{ width: '100%' }} value={scheduleType} onChange={e => setScheduleType(e.target.value)}>
                <option value="realtime">Real-time (instant)</option>
                <option value="hourly">Hourly</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
              <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginTop: '4px' }}>
                {scheduleType === 'realtime' ? '⚡ Triggers immediately on log match' : `🕐 Runs ${scheduleType}`}
              </div>
            </div>
            <div>
              <label className="field-label">Tags (comma-separated)</label>
              <input className="search-input" style={{ width: '100%' }} value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} placeholder="e.g. ssh, brute-force, auth" />
            </div>
            <div>
              <label className="field-label">Description</label>
              <input className="search-input" style={{ width: '100%' }} value={form.desc} onChange={e => setForm(f => ({ ...f, desc: e.target.value }))} placeholder="What does this rule detect?" />
            </div>
            <button className="btn primary" onClick={handleSave}>Save Rule</button>
          </div>
        </Modal>
      )}

      {/* Rule Testing Modal */}
      {showTest && (
        <Modal title={`Test Rule: ${showTest.name}`} onClose={() => { setShowTest(null); setTestResult(null); setTestInput('') }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <label className="field-label">Pattern</label>
              <code className="rule-pattern">{showTest.pattern}</code>
            </div>
            
            <div>
              <label className="field-label">Test Input (Log Line)</label>
              <textarea 
                className="search-input"
                style={{ width: '100%', minHeight: '100px', fontFamily: 'monospace', fontSize: '11px' }}
                value={testInput}
                onChange={e => setTestInput(e.target.value)}
                placeholder="Paste a log line to test against the pattern..."
              />
            </div>

            <button className="btn primary" onClick={handleTestRule}>Run Test</button>

            {testResult && (
              <div style={{
                background: testResult.success ? 'rgba(78, 240, 138, 0.1)' : 'rgba(255, 51, 51, 0.1)',
                border: `1px solid ${testResult.success ? 'rgba(78, 240, 138, 0.3)' : 'rgba(255, 51, 51, 0.3)'}`,
                borderRadius: '6px',
                padding: '12px'
              }}>
                <div style={{ 
                  fontSize: '12px', 
                  fontWeight: '600', 
                  color: testResult.success ? '#4ef08a' : '#ff3333',
                  marginBottom: '8px'
                }}>
                  {testResult.error ? `❌ ${testResult.error}` : testResult.message}
                </div>
                
                {testResult.matches && testResult.matches > 0 && (
                  <div>
                    <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>Matched Samples:</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {testResult.samples.map((sample, idx) => (
                        <code key={idx} style={{ 
                          background: 'var(--bg-secondary)', 
                          padding: '4px 6px', 
                          borderRadius: '3px', 
                          fontSize: '10px',
                          wordBreak: 'break-all'
                        }}>
                          {sample}
                        </code>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
