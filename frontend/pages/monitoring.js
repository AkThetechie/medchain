import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

export default function Monitoring() {
  const router = useRouter();
  const [events, setEvents] = useState([]);
  const [iotData, setIotData] = useState([]);
  const [connected, setConnected] = useState(false);
  const [tab, setTab] = useState('blockchain');
  const [filter, setFilter] = useState('ALL');
  const wsRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { router.push('/auth/login'); return; }
    connectWS(token);
    fetchIoT(token);
    fetchRecentEvents(token);
    return () => wsRef.current?.close();
  }, []);

  async function fetchRecentEvents(token) {
    try {
      const res = await fetch('http://localhost:5000/api/shipments', { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return;
      const data = await res.json();
      const shipments = (data.shipments || []).slice(0, 10);
      const seedEvents = shipments.map((s, i) => ({
        id: i + 1,
        shipmentId: s.shipmentId,
        type: s.status === 'TEMP_VIOLATION' ? 'TEMP_VIOLATION' : s.status === 'IN_TRANSIT' ? 'IN_TRANSIT' : s.status === 'DELIVERED' ? 'DELIVERED' : 'CREATED',
        origin: s.origin,
        destination: s.destination,
        location: s.location || '',
        temperature: s.temperature || '',
        ts: new Date(s.updatedAt || s.createdAt)
      }));
      setEvents(seedEvents);
    } catch(e) { console.error('fetchRecentEvents error:', e); }
  }

  function connectWS(token) {
    try {
      const ws = new WebSocket(`ws://localhost:5000?token=${token}`);
      wsRef.current = ws;
      ws.onopen = () => setConnected(true);
      ws.onclose = () => { setConnected(false); setTimeout(() => connectWS(token), 3000); };
      ws.onmessage = (msg) => {
        try {
          const parsed = JSON.parse(msg.data);
          console.log('WS message received:', JSON.stringify(parsed));
          // Handle both formats
          let ev = {};
          if (parsed.type === 'shipment_update' && parsed.data) {
            ev = { ...parsed.data, type: parsed.data.type || parsed.data.status || 'UPDATE' };
          } else if (parsed.event === 'shipment_update' && parsed.data) {
            ev = { ...parsed.data, type: parsed.data.type || 'UPDATE' };
          } else {
            ev = { ...parsed, type: parsed.type || 'UPDATE' };
          }
          ev.id = Date.now();
          ev.ts = new Date();
          console.log('Processed event:', ev);
          setEvents(prev => [ev, ...prev].slice(0, 100));
        } catch (e) { console.error('WS parse error:', e); }
      };
    } catch (e) {}
  }

  async function fetchIoT(token) {
    try {
      const res = await fetch('http://localhost:5000/api/shipments', { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return;
      const data = await res.json();
      const shipments = data.shipments || data || [];
      const readings = await Promise.all(
        shipments.slice(0,5).map(s =>
          fetch(`http://localhost:5000/api/iot/latest/${s.shipmentId}`, { headers: { Authorization: `Bearer ${token}` } })
            .then(r => r.ok ? r.json() : null).catch(() => null)
        )
      );
      setIotData(readings.filter(Boolean).map(r => r.reading).filter(Boolean));
    } catch (e) {}
  }

  const EVENT_STYLES = {
    CREATED:        { icon: '📦', color: '#63b3ed', label: 'Created' },
    IN_TRANSIT:     { icon: '🚚', color: '#a78bfa', label: 'In Transit' },
    IOT_UPDATE:     { icon: '📡', color: '#34d399', label: 'IoT Update' },
    TEMP_VIOLATION: { icon: '🌡️', color: '#f87171', label: 'Violation' },
    DELIVERED:      { icon: '✅', color: '#10b981', label: 'Delivered' },
  };

  const filtered = filter === 'ALL' ? events : events.filter(e => e.type === filter);

  function exportCSV() {
    const rows = [['ShipmentID','Type','Temperature','Location','Time']];
    events.forEach(e => rows.push([e.shipmentId||'',e.type||'',e.temperature||'',e.location||'',e.ts||'']));
    const a = document.createElement('a');
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(rows.map(r=>r.join(',')).join('\n'));
    a.download = `medchain-events-${Date.now()}.csv`;
    a.click();
  }

  return (
    <>
      <Head><title>MedChain — Monitoring</title>
        <link href="https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet"/>
      </Head>
      <style>{`
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
        body{font-family:'DM Sans',sans-serif;background:#080d18;color:#e2e8f0;}
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes slideIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:translateY(0)}}
        @keyframes blink{0%,100%{opacity:1}50%{opacity:0.3}}
        ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-track{background:transparent} ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:2px}
        .page{max-width:960px;margin:0 auto;padding:36px 24px;animation:fadeUp 0.4s ease-out;}
        .back-btn{display:flex;align-items:center;gap:6px;background:none;border:none;color:#64748b;font-size:14px;cursor:pointer;font-family:'DM Sans',sans-serif;padding:0 0 20px;transition:color 0.2s;}
        .back-btn:hover{color:#e2e8f0;}
        .topbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;flex-wrap:wrap;gap:12px;}
        .page-title{font-family:'Syne',sans-serif;font-size:26px;font-weight:700;color:#e2e8f0;}
        .live-badge{display:flex;align-items:center;gap:6px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.2);border-radius:20px;padding:6px 12px;font-size:11px;color:#10b981;}
        .live-dot{width:6px;height:6px;border-radius:50%;background:#10b981;animation:blink 1.5s infinite;}
        .tabs{display:flex;gap:4px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:4px;margin-bottom:20px;width:fit-content;}
        .tab{padding:9px 20px;border-radius:9px;font-size:13px;cursor:pointer;transition:all 0.2s;border:none;font-family:'DM Sans',sans-serif;font-weight:500;}
        .tab.active{background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff;}
        .tab.idle{background:none;color:#64748b;}
        .tab.idle:hover{color:#e2e8f0;}
        .controls{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;justify-content:space-between;align-items:center;}
        .filter-btn{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:6px 12px;font-size:11px;color:#64748b;cursor:pointer;transition:all 0.2s;font-family:'DM Sans',sans-serif;}
        .filter-btn:hover{color:#e2e8f0;}
        .filter-btn.active{background:rgba(37,99,235,0.12);border-color:rgba(99,179,237,0.4);color:#63b3ed;}
        .action-btn{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:7px 14px;font-size:12px;color:#94a3b8;cursor:pointer;transition:all 0.2s;font-family:'DM Sans',sans-serif;}
        .action-btn:hover{background:rgba(99,179,237,0.07);color:#63b3ed;border-color:rgba(99,179,237,0.3);}
        .feed{background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.07);border-radius:16px;overflow:hidden;}
        .event-item{padding:14px 18px;border-bottom:1px solid rgba(255,255,255,0.04);display:flex;gap:12px;align-items:flex-start;animation:slideIn 0.3s ease-out;transition:background 0.2s;cursor:pointer;}
        .event-item:hover{background:rgba(255,255,255,0.02);}
        .event-item:last-child{border-bottom:none;}
        .event-icon{font-size:18px;margin-top:1px;flex-shrink:0;}
        .event-body{flex:1;}
        .event-title{font-size:13px;color:#e2e8f0;font-weight:500;margin-bottom:3px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
        .event-badge{font-size:10px;padding:2px 8px;border-radius:20px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;}
        .event-meta{font-size:12px;color:#64748b;display:flex;gap:14px;flex-wrap:wrap;}
        .event-time{font-size:11px;color:#334155;flex-shrink:0;margin-top:2px;}
        .empty{text-align:center;padding:60px;color:#475569;}
        .iot-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;padding:20px;}
        .iot-card{background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:18px;}
        .iot-card-title{font-family:'Syne',sans-serif;font-size:13px;font-weight:700;color:#e2e8f0;margin-bottom:12px;}
        .iot-row{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid rgba(255,255,255,0.04);font-size:12px;}
        .iot-row:last-child{border-bottom:none;}
        .count-badge{background:rgba(99,179,237,0.1);color:#63b3ed;border-radius:20px;padding:3px 10px;font-size:11px;margin-left:8px;}
      `}</style>

      <div className="page">
        <button className="back-btn" onClick={() => router.push('/dashboard')}>← Back to Dashboard</button>
        <div className="topbar">
          <div className="page-title">📡 Monitoring</div>
          <div className="live-badge">
            <div className="live-dot"/>
            {connected ? 'WebSocket Live' : 'Polling Mode'}
          </div>
        </div>

        <div className="tabs">
          <button className={`tab ${tab==='blockchain'?'active':'idle'}`} onClick={() => setTab('blockchain')}>
            ⛓️ Blockchain Events <span className="count-badge">{events.length}</span>
          </button>
          <button className={`tab ${tab==='iot'?'active':'idle'}`} onClick={() => setTab('iot')}>
            📡 IoT Sensors
          </button>
        </div>

        {tab === 'blockchain' && (
          <>
            <div className="controls">
              <div style={{display:'flex',gap:'6px',flexWrap:'wrap'}}>
                {['ALL','CREATED','IN_TRANSIT','TEMP_VIOLATION','DELIVERED','IOT_UPDATE'].map(f => (
                  <button key={f} className={`filter-btn ${filter===f?'active':''}`} onClick={() => setFilter(f)}>
                    {f === 'ALL' ? 'All' : (EVENT_STYLES[f]?.icon + ' ' + EVENT_STYLES[f]?.label || f)}
                  </button>
                ))}
              </div>
              <div style={{display:'flex',gap:'8px'}}>
                <button className="action-btn" onClick={exportCSV}>⬇️ Export CSV</button>
                <button className="action-btn" onClick={() => setEvents([])}>🗑️ Clear</button>
              </div>
            </div>

            <div className="feed">
              {filtered.length === 0 ? (
                <div className="empty">
                  <div style={{fontSize:'40px',marginBottom:'12px'}}>⛓️</div>
                  <div style={{fontSize:'14px',color:'#64748b',marginBottom:'6px'}}>Waiting for blockchain events...</div>
                  <div style={{fontSize:'12px',color:'#334155'}}>{connected ? 'WebSocket connected — events appear as shipments update' : 'Connecting...'}</div>
                </div>
              ) : filtered.map((ev, i) => {
                const style = EVENT_STYLES[ev.type] || { icon: '⛓️', color: '#94a3b8', label: ev.type || 'Event' };
                const isViolation = ev.type === 'TEMP_VIOLATION' || ev.status === 'violation';
                return (
                  <div className="event-item" key={ev.id || i}
                    onClick={() => ev.shipmentId && router.push(`/shipments/${ev.shipmentId}`)}>
                    <div className="event-icon">{style.icon}</div>
                    <div className="event-body">
                      <div className="event-title">
                        <span style={{color:'#e2e8f0'}}>{ev.shipmentId || 'System Event'}</span>
                        <span className="event-badge" style={{background:`${style.color}18`,color:style.color}}>{style.label}</span>
                        {isViolation && <span className="event-badge" style={{background:'rgba(239,68,68,0.15)',color:'#f87171'}}>❌ VIOLATION</span>}
                      </div>
                      <div className="event-meta">
                        {ev.temperature !== undefined && <span style={{color: isViolation ? '#f87171' : '#34d399'}}>🌡️ {ev.temperature}°C</span>}
                        {ev.location && <span>📍 {ev.location}</span>}
                        {ev.origin && ev.destination && <span>📍 {ev.origin} → {ev.destination}</span>}
                        {ev.humidity !== undefined && <span>💧 {ev.humidity}%</span>}
                        {ev.batteryLevel !== undefined && <span>🔋 {ev.batteryLevel}%</span>}
                      </div>
                    </div>
                    <div className="event-time">{ev.ts ? new Date(ev.ts).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit'}) : ''}</div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab === 'iot' && (
          <div className="feed">
            {iotData.length === 0 ? (
              <div className="empty">
                <div style={{fontSize:'40px',marginBottom:'12px'}}>📡</div>
                <div style={{fontSize:'14px',color:'#64748b',marginBottom:'6px'}}>No IoT sensor data yet</div>
                <div style={{fontSize:'12px',color:'#334155'}}>Connect your ESP32 device and create shipments to see readings here</div>
              </div>
            ) : (
              <div className="iot-grid">
                {iotData.map((r,i) => (
                  <div className="iot-card" key={i}>
                    <div className="iot-card-title">📡 {r.shipmentId}</div>
                    {[
                      ['Temperature', `${r.temperature}°C`, r.temperature],
                      ['Humidity', r.humidity ? `${r.humidity}%` : '—', null],
                      ['Location', r.latitude ? `${r.latitude.toFixed(4)}, ${r.longitude.toFixed(4)}` : '—', null],
                      ['Battery', r.batteryLevel ? `${r.batteryLevel}%` : '—', null],
                      ['Status', r.status, null],
                      ['Last Update', new Date(r.recordedAt).toLocaleTimeString('en-IN'), null],
                    ].map(([l,v,temp],j) => (
                      <div className="iot-row" key={j}>
                        <span style={{color:'#64748b'}}>{l}</span>
                        <span style={{color: l==='Status' ? (r.status==='violation'?'#f87171':'#10b981') : l==='Temperature' ? (r.status==='violation'?'#f87171':'#34d399') : '#94a3b8', fontWeight: l==='Status'?'600':'400'}}>{v}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
