import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

export default function Bids() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [openShipments, setOpenShipments] = useState([]);
  const [myBids, setMyBids] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('open');
  const [bidForm, setBidForm] = useState({ shipmentId: '', price: '', estimatedDays: '', vehicleType: '', notes: '' });
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (!token) { router.push('/auth/login'); return; }
    const parsed = JSON.parse(userData || '{}');
    setUser(parsed);
    if (parsed.role !== 'transport') { router.push('/dashboard'); return; }
    fetchAll(token);
  }, []);

  async function fetchAll(token) {
    setLoading(true);
    try {
      const [openRes, myRes] = await Promise.all([
        fetch('http://localhost:5000/api/bids/open', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('http://localhost:5000/api/bids/my', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      if (openRes.ok) { const d = await openRes.json(); setOpenShipments(d.shipments || []); }
      if (myRes.ok) { const d = await myRes.json(); setMyBids(d.bids || []); }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function submitBid(e) {
    e.preventDefault();
    setSubmitting(true); setMsg('');
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:5000/api/bids', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...bidForm, price: parseFloat(bidForm.price), estimatedDays: parseInt(bidForm.estimatedDays) })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMsg('✅ Bid submitted successfully!');
      setShowForm(false);
      setBidForm({ shipmentId: '', price: '', estimatedDays: '', vehicleType: '', notes: '' });
      fetchAll(token);
    } catch (e) { setMsg(`❌ ${e.message}`); }
    finally { setSubmitting(false); }
  }

  function openBidForm(shipmentId) {
    setBidForm({ shipmentId, price: '', estimatedDays: '', vehicleType: 'Refrigerated Van', notes: '' });
    setShowForm(true);
    setMsg('');
  }

  const STATUS_COLOR = { pending: '#fbbf24', accepted: '#10b981', rejected: '#f87171' };
  const STATUS_ICON  = { pending: '⏳', accepted: '✅', rejected: '❌' };

  return (
    <>
      <Head><title>MedChain — Transport Bidding</title>
        <link href="https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet"/>
      </Head>
      <style>{`
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
        body{font-family:'DM Sans',sans-serif;background:#080d18;color:#e2e8f0;}
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes slideDown{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)}}
        .page{max-width:960px;margin:0 auto;padding:36px 24px;animation:fadeUp 0.4s ease-out;}
        .back-btn{display:flex;align-items:center;gap:6px;background:none;border:none;color:#64748b;font-size:14px;cursor:pointer;font-family:'DM Sans',sans-serif;padding:0 0 20px;transition:color 0.2s;}
        .back-btn:hover{color:#e2e8f0;}
        .topbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;flex-wrap:wrap;gap:12px;}
        .page-title{font-family:'Syne',sans-serif;font-size:26px;font-weight:700;color:#e2e8f0;}
        .page-sub{color:#64748b;font-size:13px;margin-top:4px;}
        .tabs{display:flex;gap:4px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:4px;margin-bottom:20px;width:fit-content;}
        .tab{padding:9px 20px;border-radius:9px;font-size:13px;cursor:pointer;transition:all 0.2s;border:none;font-family:'DM Sans',sans-serif;font-weight:500;}
        .tab.active{background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff;box-shadow:0 4px 12px rgba(37,99,235,0.3);}
        .tab.idle{background:none;color:#64748b;}
        .tab.idle:hover{color:#e2e8f0;}
        .msg-box{border-radius:10px;padding:12px 16px;font-size:13px;margin-bottom:18px;}
        .ship-card{background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.07);border-radius:14px;padding:20px;margin-bottom:12px;transition:all 0.2s;}
        .ship-card:hover{border-color:rgba(255,255,255,0.12);}
        .ship-head{display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-bottom:14px;}
        .ship-id{font-family:'Syne',sans-serif;font-size:15px;font-weight:700;color:#e2e8f0;}
        .ship-route{color:#64748b;font-size:13px;margin-top:3px;}
        .ship-tags{display:flex;gap:8px;flex-wrap:wrap;}
        .tag{display:inline-flex;align-items:center;gap:4px;font-size:11px;padding:4px 10px;border-radius:20px;font-weight:600;}
        .ship-meta{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.05);}
        .meta-item{font-size:12px;}
        .meta-lbl{color:#475569;margin-bottom:2px;}
        .meta-val{color:#94a3b8;font-weight:500;}
        .btn-bid{background:linear-gradient(135deg,#2563eb,#7c3aed);border:none;border-radius:9px;padding:10px 20px;font-family:'Syne',sans-serif;font-size:13px;font-weight:700;color:#fff;cursor:pointer;transition:all 0.2s;white-space:nowrap;}
        .btn-bid:hover{transform:translateY(-1px);box-shadow:0 6px 18px rgba(37,99,235,0.35);}
        .btn-bid:disabled{opacity:0.4;cursor:not-allowed;transform:none;background:rgba(255,255,255,0.08);color:#64748b;}
        .modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:200;display:flex;align-items:center;justify-content:center;padding:20px;}
        .modal{background:#0d1526;border:1px solid rgba(255,255,255,0.1);border-radius:20px;padding:32px;width:100%;max-width:500px;animation:slideDown 0.3s ease-out;}
        .modal-title{font-family:'Syne',sans-serif;font-size:20px;font-weight:700;color:#e2e8f0;margin-bottom:6px;}
        .modal-sub{color:#64748b;font-size:13px;margin-bottom:24px;}
        .row2{display:grid;grid-template-columns:1fr 1fr;gap:14px;}
        .form-group{margin-bottom:16px;}
        .lbl{display:block;font-size:11px;font-weight:500;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;margin-bottom:7px;}
        .inp{width:100%;padding:11px 14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:10px;font-size:14px;color:#e2e8f0;font-family:'DM Sans',sans-serif;outline:none;transition:all 0.2s;}
        .inp:focus{border-color:rgba(99,179,237,0.5);background:rgba(99,179,237,0.04);}
        .inp::placeholder{color:#334155;}
        .select{width:100%;padding:11px 14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:10px;font-size:14px;color:#e2e8f0;font-family:'DM Sans',sans-serif;outline:none;}
        .select option{background:#0d1526;}
        .btn-row{display:flex;gap:10px;margin-top:8px;}
        .btn-cancel{flex:0 0 auto;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:12px 20px;font-size:14px;color:#64748b;cursor:pointer;font-family:'DM Sans',sans-serif;transition:all 0.2s;}
        .btn-cancel:hover{color:#e2e8f0;}
        .btn-submit{flex:1;background:linear-gradient(135deg,#2563eb,#7c3aed);border:none;border-radius:10px;padding:12px;font-family:'Syne',sans-serif;font-size:14px;font-weight:700;color:#fff;cursor:pointer;transition:all 0.3s;display:flex;align-items:center;justify-content:center;gap:8px;}
        .btn-submit:hover{transform:translateY(-1px);box-shadow:0 8px 20px rgba(37,99,235,0.4);}
        .btn-submit:disabled{opacity:0.5;cursor:not-allowed;transform:none;}
        .spinner{width:15px;height:15px;border:2px solid rgba(255,255,255,0.3);border-top-color:#fff;border-radius:50%;animation:spin 0.7s linear infinite;}
        .bid-card{background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.07);border-radius:14px;padding:18px;margin-bottom:10px;}
        .bid-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;}
        .bid-id{font-family:'Syne',sans-serif;font-size:13px;font-weight:700;color:#e2e8f0;}
        .bid-meta{display:flex;gap:20px;font-size:12px;color:#64748b;flex-wrap:wrap;}
        .empty{text-align:center;padding:60px;color:#475569;}
        .spinner-big{width:32px;height:32px;border:3px solid rgba(255,255,255,0.08);border-top-color:#63b3ed;border-radius:50%;animation:spin 0.8s linear infinite;margin:60px auto;}
        .already-bid{display:inline-flex;align-items:center;gap:5px;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.2);border-radius:20px;padding:6px 14px;font-size:12px;color:#10b981;}
      `}</style>

      {/* BID FORM MODAL */}
      {showForm && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div className="modal">
            <div className="modal-title">🚚 Submit Your Bid</div>
            <div className="modal-sub">Shipment: <strong style={{color:'#63b3ed'}}>{bidForm.shipmentId}</strong></div>
            {msg && <div className="msg-box" style={{background: msg.startsWith('✅')?'rgba(16,185,129,0.08)':'rgba(239,68,68,0.08)', border:`1px solid ${msg.startsWith('✅')?'rgba(16,185,129,0.25)':'rgba(239,68,68,0.25)'}`, color: msg.startsWith('✅')?'#10b981':'#f87171'}}>{msg}</div>}
            <form onSubmit={submitBid}>
              <div className="row2">
                <div className="form-group">
                  <label className="lbl">Price (₹)</label>
                  <input className="inp" type="number" required placeholder="15000" value={bidForm.price} onChange={e => setBidForm({...bidForm,price:e.target.value})}/>
                </div>
                <div className="form-group">
                  <label className="lbl">Est. Days</label>
                  <input className="inp" type="number" required placeholder="2" min="1" value={bidForm.estimatedDays} onChange={e => setBidForm({...bidForm,estimatedDays:e.target.value})}/>
                </div>
              </div>
              <div className="form-group">
                <label className="lbl">Vehicle Type</label>
                <select className="select" value={bidForm.vehicleType} onChange={e => setBidForm({...bidForm,vehicleType:e.target.value})}>
                  <option>Refrigerated Van</option>
                  <option>Refrigerated Truck</option>
                  <option>Cryogenic Container</option>
                  <option>Temperature-Controlled Bike</option>
                  <option>Air Freight (Cold Chain)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="lbl">Notes (optional)</label>
                <input className="inp" placeholder="GPS tracking available, ISO certified..." value={bidForm.notes} onChange={e => setBidForm({...bidForm,notes:e.target.value})}/>
              </div>
              <div className="btn-row">
                <button type="button" className="btn-cancel" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn-submit" disabled={submitting}>
                  {submitting ? <><div className="spinner"/>Submitting...</> : '🚀 Submit Bid'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="page">
        <button className="back-btn" onClick={() => router.push('/dashboard')}>← Back to Dashboard</button>
        <div className="topbar">
          <div>
            <div className="page-title">🚚 Transport Bidding</div>
            <div className="page-sub">Browse open shipments and place competitive bids</div>
          </div>
        </div>

        {msg && !showForm && (
          <div className="msg-box" style={{background: msg.startsWith('✅')?'rgba(16,185,129,0.08)':'rgba(239,68,68,0.08)', border:`1px solid ${msg.startsWith('✅')?'rgba(16,185,129,0.25)':'rgba(239,68,68,0.25)'}`, color: msg.startsWith('✅')?'#10b981':'#f87171'}}>{msg}</div>
        )}

        <div className="tabs">
          <button className={`tab ${tab==='open'?'active':'idle'}`} onClick={() => setTab('open')}>
            📦 Open Shipments <span style={{background:'rgba(99,179,237,0.15)',color:'#63b3ed',borderRadius:'20px',padding:'1px 7px',marginLeft:'6px',fontSize:'11px'}}>{openShipments.length}</span>
          </button>
          <button className={`tab ${tab==='mybids'?'active':'idle'}`} onClick={() => setTab('mybids')}>
            📋 My Bids <span style={{background:'rgba(167,139,250,0.15)',color:'#a78bfa',borderRadius:'20px',padding:'1px 7px',marginLeft:'6px',fontSize:'11px'}}>{myBids.length}</span>
          </button>
        </div>

        {loading ? <div className="spinner-big"/> : (
          <>
            {tab === 'open' && (
              openShipments.length === 0 ? (
                <div className="empty">
                  <div style={{fontSize:'40px',marginBottom:'12px'}}>📭</div>
                  <div style={{fontSize:'14px',color:'#64748b'}}>No open shipments available for bidding</div>
                  <div style={{fontSize:'12px',color:'#334155',marginTop:'6px'}}>Check back when manufacturers create new shipments</div>
                </div>
              ) : openShipments.map((s,i) => (
                <div className="ship-card" key={i}>
                  <div className="ship-head">
                    <div>
                      <div className="ship-id">{s.shipmentId}</div>
                      <div className="ship-route">📍 {s.origin} → {s.destination}</div>
                    </div>
                    <div style={{display:'flex',gap:'10px',alignItems:'center',flexWrap:'wrap'}}>
                      {s.myBid ? (
                        <div className="already-bid">✅ Bid Placed — ₹{s.myBid.price}</div>
                      ) : (
                        <button className="btn-bid" onClick={() => openBidForm(s.shipmentId)}>
                          🚚 Place Bid
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="ship-tags">
                    <span className="tag" style={{background:'rgba(99,179,237,0.1)',color:'#63b3ed'}}>📦 {s.status}</span>
                    <span className="tag" style={{background:'rgba(251,191,36,0.1)',color:'#fbbf24'}}>🌡️ Max {s.tempLimit}°C</span>
                    <span className="tag" style={{background:'rgba(148,163,184,0.08)',color:'#94a3b8'}}>🏷️ {s.bidCount} bid{s.bidCount!==1?'s':''}</span>
                  </div>
                  <div className="ship-meta">
                    <div className="meta-item"><div className="meta-lbl">Created by</div><div className="meta-val">{s.createdByFirmName || '—'}</div></div>
                    <div className="meta-item"><div className="meta-lbl">Created</div><div className="meta-val">{s.createdAt ? new Date(s.createdAt).toLocaleDateString('en-IN') : '—'}</div></div>
                    <div className="meta-item"><div className="meta-lbl">Description</div><div className="meta-val">{s.description || 'Medical supplies'}</div></div>
                  </div>
                </div>
              ))
            )}

            {tab === 'mybids' && (
              myBids.length === 0 ? (
                <div className="empty">
                  <div style={{fontSize:'40px',marginBottom:'12px'}}>📋</div>
                  <div style={{fontSize:'14px',color:'#64748b'}}>No bids placed yet</div>
                  <div style={{fontSize:'12px',color:'#334155',marginTop:'6px'}}>Browse open shipments and place your first bid</div>
                </div>
              ) : myBids.map((b,i) => (
                <div className="bid-card" key={i}>
                  <div className="bid-head">
                    <div>
                      <div className="bid-id">{b.bidId}</div>
                      <div style={{fontSize:'12px',color:'#64748b',marginTop:'2px'}}>Shipment: <span style={{color:'#63b3ed'}}>{b.shipmentId}</span></div>
                    </div>
                    <span style={{display:'inline-flex',alignItems:'center',gap:'5px',background:`${STATUS_COLOR[b.status]}18`,color:STATUS_COLOR[b.status],border:`1px solid ${STATUS_COLOR[b.status]}33`,borderRadius:'20px',padding:'5px 14px',fontSize:'12px',fontWeight:'600'}}>
                      {STATUS_ICON[b.status]} {b.status.charAt(0).toUpperCase()+b.status.slice(1)}
                    </span>
                  </div>
                  <div className="bid-meta">
                    <span>💰 ₹{b.price.toLocaleString()}</span>
                    <span>📅 {b.estimatedDays} day{b.estimatedDays!==1?'s':''}</span>
                    <span>🚛 {b.vehicleType || '—'}</span>
                    {b.notes && <span>📝 {b.notes}</span>}
                    <span>🕐 {new Date(b.createdAt).toLocaleDateString('en-IN')}</span>
                  </div>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </>
  );
}
