import React, { useState, useEffect } from 'react';
import '../styles/AttackTimeline.css';

const AttackTimeline = ({ recentAlerts = [] }) => {
  const [animatingEvents, setAnimatingEvents] = useState([]);

  // Mock recent events for demo
  const mockEvents = [
    {
      id: 1,
      timestamp: new Date(Date.now() - 2000),
      source: '192.168.1.105',
      destination: '10.0.0.50',
      type: 'Brute Force SSH',
      severity: 'critical',
      status: 'Blocked'
    },
    {
      id: 2,
      timestamp: new Date(Date.now() - 8000),
      source: '203.45.67.89',
      destination: '172.16.0.10',
      type: 'SQL Injection Attempt',
      severity: 'high',
      status: 'Detected'
    },
    {
      id: 3,
      timestamp: new Date(Date.now() - 15000),
      source: '45.33.12.45',
      destination: '192.168.0.1',
      type: 'Port Scan',
      severity: 'medium',
      status: 'Detected'
    },
    {
      id: 4,
      timestamp: new Date(Date.now() - 22000),
      source: '88.123.45.67',
      destination: '10.20.30.40',
      type: 'DDoS Attack',
      severity: 'critical',
      status: 'Mitigated'
    },
    {
      id: 5,
      timestamp: new Date(Date.now() - 35000),
      source: '156.89.23.45',
      destination: '172.31.0.5',
      type: 'Privilege Escalation',
      severity: 'high',
      status: 'Detected'
    }
  ];

  useEffect(() => {
    // Simulate new events arriving every 5 seconds
    const interval = setInterval(() => {
      const newEvent = {
        id: Date.now(),
        timestamp: new Date(),
        source: `${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`,
        destination: `${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`,
        type: ['Brute Force', 'SQL Injection', 'Port Scan', 'DDoS', 'Privilege Escalation', 'Malware Detection'][Math.floor(Math.random() * 6)],
        severity: ['critical', 'high', 'medium'][Math.floor(Math.random() * 3)],
        status: ['Blocked', 'Detected', 'Mitigated'][Math.floor(Math.random() * 3)]
      };

      setAnimatingEvents(prev => [newEvent, ...prev].slice(0, 10));
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const displayEvents = animatingEvents.length > 0 ? animatingEvents : mockEvents;

  const formatTime = (date) => {
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
  };

  const getSeverityIcon = (severity) => {
    switch(severity) {
      case 'critical': return '🔴';
      case 'high': return '🟠';
      case 'medium': return '🟡';
      default: return '🟢';
    }
  };

  return (
    <div className="attack-timeline-container">
      <div className="timeline-header">
        <h3>🔴 Real-Time Attack Timeline</h3>
        <span className="live-indicator">● LIVE</span>
      </div>

      <div className="timeline-track">
        {displayEvents.map((event, index) => (
          <div key={event.id} className={`timeline-event event-${event.severity} ${index === 0 ? 'pulse' : ''}`}>
            <div className="event-marker">
              <span className="severity-icon">{getSeverityIcon(event.severity)}</span>
            </div>

            <div className="event-content">
              <div className="event-header">
                <span className="event-type">{event.type}</span>
                <span className="event-time">{formatTime(event.timestamp)}</span>
              </div>

              <div className="event-details">
                <div className="detail-row">
                  <span className="label">Source:</span>
                  <span className="value mono">{event.source}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Target:</span>
                  <span className="value mono">{event.destination}</span>
                </div>
              </div>

              <div className="event-footer">
                <span className={`status status-${event.status.toLowerCase()}`}>
                  {event.status}
                </span>
                <span className={`severity-badge severity-${event.severity}`}>
                  {event.severity.toUpperCase()}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="timeline-info">
        📊 Events update in real-time • Most recent at top
      </div>
    </div>
  );
};

export default AttackTimeline;
