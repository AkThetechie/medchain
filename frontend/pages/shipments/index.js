import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

const STATUS_META = {
  CREATED:        { color: '#63b3ed', bg: 'rgba(99,179,237,0.1)',  label: '📦 Created' },
  IN_TRANSIT:     { color: '#a78bfa', bg: 'rgba(167,139,250,0.1)', label: '🚚 In Transit' },
  TEMP_VIOLATION: { color: '#f87171', bg: 'rgba(248,113,113,0.1)', label: '🌡️ Violation' },
  DELIVERED:      { color: '#10b981', bg: 'rgba(16,185,129,0.1)',  label: '✅ Delivered' }
};

export default function Shipments() {
  const router = useRouter();
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (!token) { router.push('/auth/login'); return; }
    if (userData) setUser(JSON.parse(userData));
    fetch('http://localhost:5000/api/shipments', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json()).then(d => { setShipments(d.shipments || d || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filtered = shipments.filter(s => {
    const matchSearch = !search || s.shipmentId?.toLowerCase().includes(search.toLowerCase()) || s.origin?.toLowerCase().includes(search.toLowerCase()) || s.destination?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'ALL' || s.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const canCreate = ['manufacturer','distributor'].includes(user?.role);

  return (
    <>
      <Head><title>MedChain — Shipments</title>
        <link href="https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet"/>
      </Head>
      <style>{`
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
        body{font-family:'DM Sans',sans-serif;background:#080d18;color:#e2e8f0;}
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        .page{max-width:1100px;margin:0 auto;padding:36px 24px;animation:fadeUp 0.4s ease-out;}
        .topbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:28px;flex-wrap:wrap;gap:12px;}
        .back-btn{display:flex;align-items:center;gap:6px;background:none;border:none;color:#64748b;font-size:14px;cursor:pointer;font-family:'DM Sans',sans-serif;padding:0;transition:color 0.2s;}
        .back-btn:hover{color:#e2e8f0;}
        .page-title{font-family:'Syne',sans-serif;font-size:26px;font-weight:700;color:#e2e8f0;margin-top:6px;}
        .controls{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:20px;}
        .search-inp{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:10px 16px;font-size:14px;color:#e2e8f0;font-family:'DM Sans',sans-serif;outline:none;width:280px;transition:all 0.2s;}
        .search-inp:focus{border-color:rgba(99,179,237,0.4);background:rgba(99,179,237,0.04);}
        .search-inp::placeholder{color:#334155;}
        .filter-btn{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:10px 14px;font-size:12px;color:#64748b;cursor:pointer;transition:all 0.2s;font-family:'DM Sans',sans-serif;}
        .filter-btn:hover{color:#e2e8f0;background:rgba(255,255,255,0.07);}
        .filter-btn.active{background:rgba(37,99,235,0.12);border-color:rgba(99,179,237,0.4);color:#63b3ed;}
        .btn-create{background:linear-gradient(135deg,#2563eb,#7c3aed);border:none;border-radius:10px;padding:10px 18px;font-family:'Syne',sans-serif;font-size:13px;font-weight:700;color:#fff;cursor:pointer;transition:all 0.2s;margin-left:auto;}
        .btn-create:hover{transform:translateY(-1px);box-shadow:0 6px 18px rgba(37,99,235,0.35);}
        .table-wrap{background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.07);border-radius:16px;overflow:hidden;}
        table{width:100%;border-collapse:collapse;}
        th{padding:13px 18px;text-align:left;font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:1px;border-bottom:1px solid rgba(255,255,255,0.05);background:rgba(255,255,255,0.02);font-weight:600;}
        td{padding:15px 18px;font-size:13px;color:#94a3b8;border-bottom:1px solid rgba(255,255,255,0.03);}
        tr:last-child td{border-bottom:none;}
        tr:hover td{background:rgba(255,255,255,0.02);cursor:pointer;}
        .ship-id{font-family:'Syne',sans-serif;font-weight:600;color:#e2e8f0;font-size:12px;}
        .status-badge{display:inline-flex;align-items:center;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:500;}
        .empty{text-align:center;padding:60px;color:#475569;}
        .spinner{width:32px;height:32px;border:3px solid rgba(255,255,255,0.08);border-top-color:#63b3ed;border-radius:50%;animation:spin 0.8s linear infinite;margin:60px auto;}
        .count-badge{background:rgba(99,179,237,0.1);color:#63b3ed;border-radius:20px;padding:3px 10px;font-size:12px;margin-left:8px;}
      `}</style>
      <div className="page">
        <div className="topbar">
          <div>
            <button className="back-btn" onClick={() => router.push('/dashboard')}>← Back to Dashboard</button>
            <div className="page-title">📦 Shipments <span className="count-badge">{filtered.length}</span></div>
          </div>
          {canCreate && <button className="btn-create" onClick={() => router.push('/shipments/create')}>+ New Shipment</button>}
        </div>

        <div className="controls">
          <input className="search-inp" placeholder="🔍 Search by ID, origin, destination..." value={search} onChange={e => setSearch(e.target.value)}/>
          {['ALL','CREATED','IN_TRANSIT','TEMP_VIOLATION','DELIVERED'].map(s => (
            <button key={s} className={`filter-btn ${filterStatus===s?'active':''}`} onClick={() => setFilterStatus(s)}>
              {s === 'ALL' ? 'All' : (STATUS_META[s]?.label || s)}
            </button>
          ))}
        </div>

        <div className="table-wrap">
          {loading ? <div className="spinner"/> : filtered.length === 0 ? (
            <div className="empty">
              <div style={{fontSize:'40px',marginBottom:'12px'}}>📭</div>
              <div>No shipments found</div>
            </div>
          ) : (
            <table>
              <thead><tr><th>Shipment ID</th><th>Origin</th><th>Destination</th><th>Temp Limit</th><th>Current Temp</th><th>Status</th><th>Created</th><th>Bids</th><th>Bids</th></tr></thead>
              <tbody>
                {filtered.map((s,i) => {
                  const sm = STATUS_META[s.status] || {color:'#94a3b8',bg:'rgba(148,163,184,0.1)',label:s.status};
                  return (
                    <tr key={i} onClick={() => router.push(`/shipments/${s.shipmentId}`)}>
                      <td><div className="ship-id">{s.shipmentId}</div></td>
                      <td>{s.origin}</td>
                      <td>{s.destination}</td>
                      <td style={{color:'#fbbf24'}}>{s.tempLimit !== undefined ? `${s.tempLimit}°C` : '—'}</td>
                      <td style={{color: s.temperature > s.tempLimit ? '#f87171' : '#34d399'}}>{s.temperature !== undefined ? `${s.temperature}°C` : '—'}</td>
                      <td><span className="status-badge" style={{background:sm.bg,color:sm.color}}>{sm.label}</span></td>
                      <td style={{fontSize:'11px'}}>{s.createdAt ? new Date(s.createdAt).toLocaleDateString('en-IN') : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
