import { useState, useEffect, useRef } from 'react';

const EVENT_STYLES = {
  CREATED:       { icon: '📦', color: '#63b3ed', bg: 'rgba(99,179,237,0.08)', label: 'Created' },
  IN_TRANSIT:    { icon: '🚚', color: '#a78bfa', bg: 'rgba(167,139,250,0.08)', label: 'In Transit' },
  IOT_UPDATE:    { icon: '📡', color: '#34d399', bg: 'rgba(52,211,153,0.08)', label: 'IoT Update' },
  TEMP_VIOLATION:{ icon: '🌡️', color: '#f87171', bg: 'rgba(248,113,113,0.08)', label: 'Temp Violation' },
  DELIVERED:     { icon: '✅', color: '#10b981', bg: 'rgba(16,185,129,0.08)', label: 'Delivered' },
  DEFAULT:       { icon: '⛓️', color: '#94a3b8', bg: 'rgba(148,163,184,0.08)', label: 'Event' }
};

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function EventCard({ event, isNew }) {
  const style = EVENT_STYLES[event.type] || EVENT_STYLES.DEFAULT;
  return (
    <div style={{
      background: style.bg,
      border: `1px solid ${style.color}22`,
      borderLeft: `3px solid ${style.color}`,
      borderRadius: '12px', padding: '14px 16px',
      marginBottom: '10px',
      animation: isNew ? 'slideIn 0.4s ease-out' : 'none',
      transition: 'all 0.2s',
      cursor: 'pointer',
      fontFamily: "'DM Sans', sans-serif"
    }}
    onMouseEnter={e => e.currentTarget.style.transform = 'translateX(4px)'}
    onMouseLeave={e => e.currentTarget.style.transform = 'translateX(0)'}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', flex: 1 }}>
          <span style={{ fontSize: '18px', marginTop: '1px' }}>{style.icon}</span>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '5px', flexWrap: 'wrap' }}>
              <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: '700', color: style.color, fontSize: '13px' }}>
                {event.shipmentId || 'N/A'}
              </span>
              <span style={{ background: `${style.color}22`, color: style.color, fontSize: '10px', padding: '2px 8px', borderRadius: '20px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                {style.label}
              </span>
              {event.status === 'violation' && (
                <span style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171', fontSize: '10px', padding: '2px 8px', borderRadius: '20px' }}>
                  ❌ VIOLATION
                </span>
              )}
            </div>
            <div style={{ fontSize: '13px', color: '#94a3b8', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              {event.temperature !== undefined && (
                <span>🌡️ <strong style={{ color: event.status === 'violation' ? '#f87171' : '#e2e8f0' }}>{event.temperature}°C</strong></span>
              )}
              {event.location && <span>📍 {event.location}</span>}
              {event.origin && event.destination && <span>📍 {event.origin} → {event.destination}</span>}
              {event.receiver && <span>👤 {event.receiver}</span>}
              {event.humidity !== undefined && <span>💧 {event.humidity}%</span>}
              {event.batteryLevel !== undefined && <span>🔋 {event.batteryLevel}%</span>}
            </div>
          </div>
        </div>
        <span style={{ fontSize: '11px', color: '#475569', whiteSpace: 'nowrap', marginLeft: '12px', marginTop: '2px' }}>
          {formatTime(event.timestamp || Date.now())}
        </span>
      </div>
    </div>
  );
}

export default function BlockchainEventFeed({ token }) {
  const [events, setEvents] = useState([]);
  const [connected, setConnected] = useState(false);
  const [newIdx, setNewIdx] = useState(-1);
  const [filter, setFilter] = useState('ALL');
  const [paused, setPaused] = useState(false);
  const wsRef = useRef(null);
  const feedRef = useRef(null);

  const FILTERS = ['ALL', 'CREATED', 'IN_TRANSIT', 'TEMP_VIOLATION', 'DELIVERED', 'IOT_UPDATE'];

  useEffect(() => {
    if (!token) return;
    connect();
    return () => wsRef.current?.close();
  }, [token]);

  function connect() {
    try {
      const ws = new WebSocket(`ws://localhost:5000?token=${token}`);
      wsRef.current = ws;
      ws.onopen = () => setConnected(true);
      ws.onclose = () => { setConnected(false); setTimeout(connect, 3000); };
      ws.onerror = () => setConnected(false);
      ws.onmessage = (msg) => {
        try {
          const { event, data } = JSON.parse(msg.data);
          if (event === 'shipment_update' && !paused) {
            setEvents(prev => {
              const updated = [{ ...data, id: Date.now() }, ...prev].slice(0, 50);
              setNewIdx(0);
              setTimeout(() => setNewIdx(-1), 1000);
              return updated;
            });
            if (feedRef.current) feedRef.current.scrollTop = 0;
          }
        } catch (e) {}
      };
    } catch (e) {}
  }

  // Poll as fallback
  useEffect(() => {
    if (!token || connected) return;
    const interval = setInterval(async () => {
      if (paused) return;
      try {
        const res = await fetch('http://localhost:5000/api/shipments', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) return;
        const data = await res.json();
        const latest = (data.shipments || []).slice(0, 5).map(s => ({
          id: s._id, type: s.status, shipmentId: s.shipmentId,
          temperature: s.temperature, location: s.location,
          origin: s.origin, destination: s.destination,
          timestamp: s.updatedAt || s.createdAt
        }));
        setEvents(latest);
      } catch (e) {}
    }, 4000);
    return () => clearInterval(interval);
  }, [token, connected, paused]);

  function exportCSV() {
    const rows = [['ShipmentID','Type','Temperature','Location','Timestamp']];
    events.forEach(e => rows.push([e.shipmentId, e.type, e.temperature || '', e.location || '', e.timestamp || '']));
    const csv = rows.map(r => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
    a.download = `medchain-events-${Date.now()}.csv`;
    a.click();
  }

  const filtered = filter === 'ALL' ? events : events.filter(e => e.type === filter);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700&family=DM+Sans:wght@400;500&display=swap');
        @keyframes slideIn { from { opacity: 0; transform: translateY(-12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
        .feed-scroll::-webkit-scrollbar { width: 4px; }
        .feed-scroll::-webkit-scrollbar-track { background: transparent; }
        .feed-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }
        .filter-btn { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); border-radius: 8px; padding: 5px 12px; font-size: 11px; color: #64748b; cursor: pointer; transition: all 0.2s; white-space: nowrap; font-family: 'DM Sans', sans-serif; }
        .filter-btn:hover { background: rgba(99,179,237,0.07); color: #63b3ed; }
        .filter-btn.active { background: rgba(37,99,235,0.15); border-color: rgba(99,179,237,0.4); color: #63b3ed; }
      `}</style>
      <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '18px', padding: '20px', fontFamily: "'DM Sans', sans-serif" }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '18px' }}>⛓️</span>
            <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: '700', fontSize: '15px', color: '#e2e8f0' }}>Live Blockchain Events</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: connected ? '#10b981' : '#f87171' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: connected ? '#10b981' : '#f87171', display: 'inline-block', animation: 'blink 1.5s infinite' }} />
              {connected ? 'Live' : 'Polling'}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="filter-btn" onClick={() => setPaused(!paused)} style={{ color: paused ? '#fbbf24' : '#64748b' }}>
              {paused ? '▶ Resume' : '⏸ Pause'}
            </button>
            <button className="filter-btn" onClick={exportCSV}>⬇️ CSV</button>
            <button className="filter-btn" onClick={() => setEvents([])}>🗑️ Clear</button>
          </div>
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: '6px', marginBottom: '16px', flexWrap: 'wrap' }}>
          {FILTERS.map(f => (
            <button key={f} className={`filter-btn ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
              {f === 'ALL' ? 'All' : (EVENT_STYLES[f]?.icon + ' ' + EVENT_STYLES[f]?.label)}
            </button>
          ))}
        </div>

        {/* Event List */}
        <div ref={feedRef} className="feed-scroll" style={{ maxHeight: '420px', overflowY: 'auto', paddingRight: '4px' }}>
          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#475569' }}>
              <div style={{ fontSize: '32px', marginBottom: '10px' }}>⛓️</div>
              <div style={{ fontSize: '14px' }}>Waiting for blockchain events...</div>
              <div style={{ fontSize: '12px', marginTop: '6px', color: '#334155' }}>
                {connected ? 'WebSocket connected' : 'Polling every 4s'}
              </div>
            </div>
          ) : (
            filtered.map((event, i) => (
              <EventCard key={event.id || i} event={event} isNew={i === newIdx} />
            ))
          )}
        </div>

        {/* Footer */}
        {filtered.length > 0 && (
          <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#475569' }}>
            <span>{filtered.length} events{filter !== 'ALL' ? ` (${filter})` : ''}</span>
            <span>Last: {filtered[0] ? formatTime(filtered[0].timestamp) : '—'}</span>
          </div>
        )}
      </div>
    </>
  );
}
