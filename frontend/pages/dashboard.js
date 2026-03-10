import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

const ROLE_META = {
  admin:        { icon: '👨‍💼', color: '#a78bfa', label: 'Admin' },
  manufacturer: { icon: '🏭', color: '#63b3ed', label: 'Manufacturer' },
  distributor:  { icon: '📦', color: '#fbbf24', label: 'Distributor' },
  hospital:     { icon: '🏥', color: '#34d399', label: 'Hospital' },
  laboratory:   { icon: '🧪', color: '#f87171', label: 'Laboratory' },
  transport:    { icon: '🚚', color: '#fb923c', label: 'Transport' }
};

const STATUS_META = {
  CREATED:        { color: '#63b3ed', bg: 'rgba(99,179,237,0.1)',  label: '📦 Created' },
  IN_TRANSIT:     { color: '#a78bfa', bg: 'rgba(167,139,250,0.1)', label: '🚚 In Transit' },
  TEMP_VIOLATION: { color: '#f87171', bg: 'rgba(248,113,113,0.1)', label: '🌡️ Violation' },
  DELIVERED:      { color: '#10b981', bg: 'rgba(16,185,129,0.1)',  label: '✅ Delivered' }
};

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [shipments, setShipments] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, inTransit: 0, delivered: 0, violations: 0 });
  const [activePage, setActivePage] = useState('dashboard');
  const wsRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (!token || !userData) { router.push('/auth/login'); return; }
    const parsed = JSON.parse(userData);
    setUser(parsed);
    fetchShipments(token);
    connectWS(token);
    return () => wsRef.current?.close();
  }, []);

  function connectWS(token) {
    try {
      const ws = new WebSocket(`ws://localhost:5000?token=${token}`);
      wsRef.current = ws;
      ws.onmessage = (msg) => {
        try {
          const parsed = JSON.parse(msg.data);
          let ev = {};
          if (parsed.type === 'shipment_update' && parsed.data) {
            ev = { ...parsed.data, type: parsed.data.type || parsed.data.status || 'UPDATE' };
          } else {
            ev = { ...parsed, type: parsed.type || 'UPDATE' };
          }
          ev.id = Date.now();
          ev.ts = new Date();
          setEvents(prev => [ev, ...prev].slice(0, 30));
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(() => connectWS(token), 3000);
    } catch (e) {}
  }

  async function fetchShipments(token) {
    try {
      const res = await fetch('http://localhost:5000/api/shipments', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.status === 401) { router.push('/auth/login'); return; }
      const data = await res.json();
      const list = data.shipments || data || [];
      setShipments(list);
      setStats({
        total: list.length,
        inTransit: list.filter(s => s.status === 'IN_TRANSIT').length,
        delivered: list.filter(s => s.status === 'DELIVERED').length,
        violations: list.filter(s => s.status === 'TEMP_VIOLATION').length
      });
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/auth/login');
  }

  function navigate(path, page) {
    setActivePage(page);
    router.push(path);
  }

  const role = user?.role || 'manufacturer';
  const meta = ROLE_META[role] || ROLE_META.manufacturer;
  const canCreate = ['manufacturer', 'distributor'].includes(role);

  const NAV_ITEMS = [
    { section: 'Main' },
    { icon: '🏠', label: 'Dashboard',        path: '/dashboard',      page: 'dashboard',  show: true },
    { icon: '➕', label: 'Create Shipment',   path: '/shipments/create', page: 'create',   show: canCreate },
    { icon: '📦', label: 'All Shipments',     path: '/shipments',      page: 'shipments',  show: true },
    { icon: '🚚', label: 'Transport Bidding', path: '/bids',           page: 'bids',       show: role === 'transport' },
    { icon: '👥', label: 'Firm Approvals',    path: '/admin',          page: 'admin',      show: role === 'admin' },
    { section: 'Monitoring' },
    { icon: '⛓️', label: 'Blockchain Events', path: '/monitoring',     page: 'monitoring', show: true },
    { icon: '📡', label: 'IoT Sensors',       path: '/monitoring',     page: 'monitoring', show: true },
    { section: 'Analytics', show: role === 'admin' },
    { icon: '📊', label: 'Analytics',         path: '/analytics',      page: 'analytics',  show: role === 'admin' },
    { icon: '💰', label: 'Payments',           path: '/payments',       page: 'payments',   show: true },
  ];

  return (
    <>
      <Head>
        <title>MedChain — Dashboard</title>
        <link href="https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:wght@300;400;500&display=swap" rel="stylesheet" />
      </Head>
      <style>{`
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
        body{font-family:'DM Sans',sans-serif;background:#080d18;color:#e2e8f0;}
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes blink{0%,100%{opacity:1}50%{opacity:0.3}}
        @keyframes slideIn{from{opacity:0;transform:translateX(-10px)}to{opacity:1;transform:translateX(0)}}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:2px}
        .sidebar{position:fixed;left:0;top:0;bottom:0;width:230px;background:#05080f;border-right:1px solid rgba(255,255,255,0.06);display:flex;flex-direction:column;padding:24px 0;z-index:100;overflow-y:auto;}
        .s-logo{display:flex;align-items:center;gap:10px;padding:0 20px 24px;border-bottom:1px solid rgba(255,255,255,0.05);margin-bottom:16px;}
        .s-logobox{width:36px;height:36px;border-radius:10px;background:linear-gradient(135deg,#2563eb,#7c3aed);display:flex;align-items:center;justify-content:center;font-size:15px;flex-shrink:0;}
        .s-logotxt{font-family:'Syne',sans-serif;font-size:17px;font-weight:800;color:#e2e8f0;}
        .s-section{font-size:10px;color:#334155;text-transform:uppercase;letter-spacing:1.5px;padding:14px 20px 5px;}
        .s-nav{display:flex;align-items:center;gap:10px;padding:10px 20px;font-size:13px;color:#64748b;cursor:pointer;transition:all 0.2s;border-left:2px solid transparent;text-decoration:none;border:none;background:none;width:100%;text-align:left;font-family:'DM Sans',sans-serif;}
        .s-nav:hover{color:#e2e8f0;background:rgba(255,255,255,0.04);}
        .s-nav.active{color:#63b3ed;background:rgba(99,179,237,0.07);border-left:2px solid #63b3ed;}
        .s-bottom{margin-top:auto;padding:16px 14px 0;}
        .s-usercard{background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:14px;}
        .s-rolebadge{display:inline-flex;align-items:center;gap:5px;font-size:11px;padding:3px 9px;border-radius:20px;margin-bottom:7px;font-weight:600;}
        .s-username{font-size:13px;color:#e2e8f0;font-weight:500;margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
        .s-email{font-size:11px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
        .btn-logout{width:100%;margin-top:10px;background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:8px;padding:8px;font-size:12px;color:#f87171;cursor:pointer;transition:all 0.2s;font-family:'DM Sans',sans-serif;}
        .btn-logout:hover{background:rgba(239,68,68,0.15);}
        .main{margin-left:230px;padding:32px;min-height:100vh;}
        .topbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:28px;animation:fadeUp 0.4s ease-out;flex-wrap:wrap;gap:12px;}
        .page-title{font-family:'Syne',sans-serif;font-size:26px;font-weight:700;color:#e2e8f0;}
        .page-sub{color:#64748b;font-size:13px;margin-top:3px;}
        .live-badge{display:flex;align-items:center;gap:6px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.2);border-radius:20px;padding:6px 12px;font-size:11px;color:#10b981;}
        .live-dot{width:6px;height:6px;border-radius:50%;background:#10b981;animation:blink 1.5s infinite;}
        .stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:28px;animation:fadeUp 0.5s ease-out;}
        .stat-card{background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:14px;padding:20px;position:relative;overflow:hidden;transition:all 0.2s;cursor:pointer;}
        .stat-card:hover{transform:translateY(-2px);border-color:rgba(255,255,255,0.11);}
        .stat-icon{font-size:22px;margin-bottom:10px;}
        .stat-num{font-family:'Syne',sans-serif;font-size:30px;font-weight:700;margin-bottom:3px;}
        .stat-lbl{font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:1px;}
        .content-grid{display:grid;grid-template-columns:1.6fr 1fr;gap:20px;}
        .panel{background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.07);border-radius:16px;overflow:hidden;animation:fadeUp 0.6s ease-out;}
        .panel-head{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid rgba(255,255,255,0.05);}
        .panel-title{font-family:'Syne',sans-serif;font-size:14px;font-weight:700;color:#e2e8f0;}
        .btn-sm{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.09);border-radius:8px;padding:6px 12px;font-size:12px;color:#94a3b8;cursor:pointer;transition:all 0.2s;font-family:'DM Sans',sans-serif;}
        .btn-sm:hover{background:rgba(99,179,237,0.08);color:#63b3ed;border-color:rgba(99,179,237,0.3);}
        .btn-create{background:linear-gradient(135deg,#2563eb,#7c3aed);border:none;border-radius:10px;padding:10px 18px;font-family:'Syne',sans-serif;font-size:13px;font-weight:700;color:#fff;cursor:pointer;transition:all 0.2s;}
        .btn-create:hover{transform:translateY(-1px);box-shadow:0 6px 18px rgba(37,99,235,0.35);}
        table{width:100%;border-collapse:collapse;}
        th{padding:12px 18px;text-align:left;font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:1px;border-bottom:1px solid rgba(255,255,255,0.05);background:rgba(255,255,255,0.02);font-weight:600;}
        td{padding:14px 18px;font-size:13px;color:#94a3b8;border-bottom:1px solid rgba(255,255,255,0.03);}
        tr:last-child td{border-bottom:none;}
        tr:hover td{background:rgba(255,255,255,0.02);cursor:pointer;}
        .ship-id{font-family:'Syne',sans-serif;font-weight:600;color:#e2e8f0;font-size:12px;}
        .status-badge{display:inline-flex;align-items:center;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:500;}
        .empty-state{text-align:center;padding:40px 20px;color:#475569;}
        .event-item{padding:12px 18px;border-bottom:1px solid rgba(255,255,255,0.04);animation:slideIn 0.3s ease-out;display:flex;gap:10px;align-items:flex-start;}
        .event-item:last-child{border-bottom:none;}
        .event-dot{width:8px;height:8px;border-radius:50%;margin-top:5px;flex-shrink:0;}
        .event-feed{max-height:380px;overflow-y:auto;}
        .spinner-big{width:36px;height:36px;border:3px solid rgba(255,255,255,0.08);border-top-color:#63b3ed;border-radius:50%;animation:spin 0.8s linear infinite;margin:60px auto;}
        .quick-actions{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;margin-bottom:24px;animation:fadeUp 0.45s ease-out;}
        .qa-btn{background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:16px;cursor:pointer;transition:all 0.2s;text-align:left;font-family:'DM Sans',sans-serif;}
        .qa-btn:hover{background:rgba(99,179,237,0.06);border-color:rgba(99,179,237,0.25);transform:translateY(-2px);}
        .qa-icon{font-size:22px;margin-bottom:8px;}
        .qa-label{font-size:13px;color:#e2e8f0;font-weight:500;}
        .qa-sub{font-size:11px;color:#64748b;margin-top:2px;}
        @media(max-width:900px){.sidebar{display:none;}.main{margin-left:0;padding:18px;}.stats-grid{grid-template-columns:repeat(2,1fr);}.content-grid{grid-template-columns:1fr;}}
      `}</style>

      {/* SIDEBAR */}
      <div className="sidebar">
        <div className="s-logo">
          <div className="s-logobox">⛓️</div>
          <div className="s-logotxt">MedChain</div>
        </div>

        {NAV_ITEMS.map((item, i) => {
          if (item.section !== undefined) {
            if (item.show === false) return null;
            return <div key={i} className="s-section">{item.section}</div>;
          }
          if (!item.show) return null;
          return (
            <button key={i} className={`s-nav ${activePage === item.page ? 'active' : ''}`}
              onClick={() => navigate(item.path, item.page)}>
              <span>{item.icon}</span> {item.label}
            </button>
          );
        })}

        <div className="s-bottom">
          <div className="s-usercard">
            <div className="s-rolebadge" style={{background:`${meta.color}18`,color:meta.color}}>{meta.icon} {meta.label}</div>
            <div className="s-username">{user?.name || 'User'}</div>
            <div className="s-email">{user?.email || ''}</div>
            <button className="btn-logout" onClick={logout}>🚪 Sign Out</button>
          </div>
        </div>
      </div>

      {/* MAIN */}
      <div className="main">
        <div className="topbar">
          <div>
            <div className="page-title">{meta.icon} Welcome, {user?.name?.split(' ')[0] || 'User'}</div>
            <div className="page-sub">Real-time healthcare supply chain overview</div>
          </div>
          <div style={{display:'flex',gap:'10px',alignItems:'center'}}>
            <div className="live-badge"><div className="live-dot"/>Live</div>
            {canCreate && <button className="btn-create" onClick={() => navigate('/shipments/create','create')}>+ New Shipment</button>}
          </div>
        </div>

        {loading ? <div className="spinner-big"/> : <>

          {/* QUICK ACTIONS based on role */}
          <div className="quick-actions">
            {canCreate && (
              <div className="qa-btn" onClick={() => navigate('/shipments/create','create')}>
                <div className="qa-icon">➕</div>
                <div className="qa-label">New Shipment</div>
                <div className="qa-sub">Record on blockchain</div>
              </div>
            )}
            <div className="qa-btn" onClick={() => navigate('/shipments','shipments')}>
              <div className="qa-icon">📦</div>
              <div className="qa-label">All Shipments</div>
              <div className="qa-sub">{stats.total} total</div>
            </div>
            {role === 'transport' && (
              <div className="qa-btn" onClick={() => navigate('/bids','bids')}>
                <div className="qa-icon">🚚</div>
                <div className="qa-label">Open Bids</div>
                <div className="qa-sub">Place your offers</div>
              </div>
            )}
            <div className="qa-btn" onClick={() => navigate('/monitoring','monitoring')}>
              <div className="qa-icon">⛓️</div>
              <div className="qa-label">Blockchain Events</div>
              <div className="qa-sub">Live feed</div>
            </div>
            <div className="qa-btn" onClick={() => navigate('/monitoring','monitoring')}>
              <div className="qa-icon">📡</div>
              <div className="qa-label">IoT Sensors</div>
              <div className="qa-sub">Temperature live</div>
            </div>
            <div className="qa-btn" onClick={() => navigate('/payments','payments')}>
              <div className="qa-icon">💰</div>
              <div className="qa-label">Payments</div>
              <div className="qa-sub">Escrow & releases</div>
            </div>
            {role === 'admin' && (
              <div className="qa-btn" onClick={() => navigate('/admin','admin')}>
                <div className="qa-icon">👥</div>
                <div className="qa-label">Firm Approvals</div>
                <div className="qa-sub">Pending reviews</div>
              </div>
            )}
          </div>

          {/* STATS */}
          <div className="stats-grid">
            {[
              {icon:'📦',num:stats.total,    label:'Total Shipments', color:'#63b3ed', path:'/shipments'},
              {icon:'🚚',num:stats.inTransit, label:'In Transit',      color:'#a78bfa', path:'/shipments'},
              {icon:'✅',num:stats.delivered, label:'Delivered',       color:'#10b981', path:'/shipments'},
              {icon:'🌡️',num:stats.violations,label:'Violations',      color:'#f87171', path:'/shipments'}
            ].map((s,i) => (
              <div className="stat-card" key={i} onClick={() => navigate(s.path,'shipments')}>
                <div style={{position:'absolute',top:0,left:0,right:0,height:'2px',background:`linear-gradient(90deg,${s.color},transparent)`}}/>
                <div className="stat-icon">{s.icon}</div>
                <div className="stat-num" style={{color:s.color}}>{s.num}</div>
                <div className="stat-lbl">{s.label}</div>
              </div>
            ))}
          </div>

          {/* CONTENT GRID */}
          <div className="content-grid">
            <div className="panel">
              <div className="panel-head">
                <div className="panel-title">📦 Recent Shipments</div>
                <div style={{display:'flex',gap:'8px'}}>
                  <button className="btn-sm" onClick={() => fetchShipments(localStorage.getItem('token'))}>🔄 Refresh</button>
                  <button className="btn-sm" onClick={() => navigate('/shipments','shipments')}>View All →</button>
                </div>
              </div>
              {shipments.length === 0 ? (
                <div className="empty-state">
                  <div style={{fontSize:'36px',marginBottom:'10px'}}>📭</div>
                  <div style={{fontSize:'14px',color:'#64748b'}}>No shipments yet</div>
                  {canCreate && <div style={{fontSize:'12px',color:'#334155',marginTop:'6px'}}>Click "New Shipment" to get started</div>}
                </div>
              ) : (
                <table>
                  <thead><tr><th>ID</th><th>Route</th><th>Temp</th><th>Status</th></tr></thead>
                  <tbody>
                    {shipments.slice(0,8).map((s,i) => {
                      const sm = STATUS_META[s.status] || {color:'#94a3b8',bg:'rgba(148,163,184,0.1)',label:s.status};
                      return (
                        <tr key={i} onClick={() => navigate(`/shipments/${s.shipmentId}`,'shipments')}>
                          <td><div className="ship-id">{s.shipmentId}</div></td>
                          <td style={{fontSize:'12px'}}>{s.origin} → {s.destination}</td>
                          <td style={{color:'#fbbf24',fontSize:'12px'}}>{s.tempLimit !== undefined ? `${s.tempLimit}°C` : '—'}</td>
                          <td><span className="status-badge" style={{background:sm.bg,color:sm.color}}>{sm.label}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Live Events Panel */}
            <div className="panel">
              <div className="panel-head">
                <div className="panel-title">⛓️ Live Events</div>
                <button className="btn-sm" onClick={() => navigate('/monitoring','monitoring')}>View All →</button>
              </div>
              <div className="event-feed">
                {events.length === 0 ? (
                  <div className="empty-state">
                    <div style={{fontSize:'28px',marginBottom:'8px'}}>📡</div>
                    <div style={{fontSize:'13px',color:'#475569'}}>Waiting for events...</div>
                  </div>
                ) : events.map((ev, i) => {
                  const isViolation = ev.type === 'TEMP_VIOLATION' || ev.status === 'violation';
                  const dotColor = isViolation ? '#f87171' : ev.type === 'DELIVERED' ? '#10b981' : '#63b3ed';
                  return (
                    <div className="event-item" key={ev.id || i}
                      style={{cursor:'pointer'}}
                      onClick={() => ev.shipmentId && navigate(`/shipments/${ev.shipmentId}`,'shipments')}>
                      <div className="event-dot" style={{background:dotColor}}/>
                      <div style={{flex:1}}>
                        <div style={{fontSize:'12px',color:'#e2e8f0',fontWeight:'500'}}>{ev.shipmentId || 'System'}</div>
                        <div style={{fontSize:'11px',color:'#64748b',marginTop:'2px'}}>
                          {ev.type || ev.status || 'Update'}
                          {ev.temperature !== undefined && ` • ${ev.temperature}°C`}
                        </div>
                      </div>
                      <div style={{fontSize:'10px',color:'#334155'}}>{ev.ts ? new Date(ev.ts).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit'}) : ''}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>}
      </div>
    </>
  );
}
