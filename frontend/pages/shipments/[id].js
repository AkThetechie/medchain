import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

const STATUS_META = {
  CREATED:        { color: '#63b3ed', bg: 'rgba(99,179,237,0.1)',  label: '📦 Created',    step: 0 },
  IN_TRANSIT:     { color: '#a78bfa', bg: 'rgba(167,139,250,0.1)', label: '🚚 In Transit',  step: 1 },
  TEMP_VIOLATION: { color: '#f87171', bg: 'rgba(248,113,113,0.1)', label: '🌡️ Violation',   step: 1 },
  DELIVERED:      { color: '#10b981', bg: 'rgba(16,185,129,0.1)',  label: '✅ Delivered',   step: 2 }
};

export default function ShipmentDetail() {
  const router = useRouter();
  const { id } = router.query;
  const [shipment, setShipment] = useState(null);
  const [iotReadings, setIotReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [bids, setBids] = useState([]);
  const [showBids, setShowBids] = useState(false);
  const [msg, setMsg] = useState('');
  const [trackForm, setTrackForm] = useState({ location: '', temperature: '' });

  useEffect(() => {
    if (!id) return;
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (!token) { router.push('/auth/login'); return; }
    if (userData) setUser(JSON.parse(userData));
    fetchData(token);
    const interval = setInterval(() => fetchData(token), 5000);
    return () => clearInterval(interval);
  }, [id]);

  async function fetchData(token) {
    try {
      const shipRes = await fetch(`http://localhost:5000/api/shipments/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      const d = await shipRes.json();
      const s = d.data || d.shipment || d;
      setShipment({
        shipmentId: s.shipmentId || id,
        origin: s.origin || '—',
        destination: s.destination || '—',
        tempLimit: parseFloat(s.tempLimit) || 0,
        temperature: s.temperature !== undefined && s.temperature !== '' ? parseFloat(s.temperature) : undefined,
        location: s.location || '',
        status: s.status || 'CREATED',
        receiver: s.receiver || '',
        createdAt: s.createdAt || s.timestamp
      });
    } catch (e) { console.error('shipment fetch error:', e); }

    try {
      const bidsRes = await fetch(`http://localhost:5000/api/bids/shipment/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      if (bidsRes.ok) {
        const d = await bidsRes.json();
        console.log('Bids loaded:', d.bids?.length);
        setBids(d.bids || []);
      }
    } catch (e) { console.error('bids fetch error:', e); }

    try {
      const iotRes = await fetch(`http://localhost:5000/api/iot/shipment/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      if (iotRes.ok) { const d = await iotRes.json(); setIotReadings(d.readings || []); }
    } catch (e) {}

    setLoading(false);
  }

  async function updateTracking() {
    if (!trackForm.location || !trackForm.temperature) return setMsg('⚠️ Fill location and temperature');
    setActionLoading(true); setMsg('');
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/shipments/${id}/tracking`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ location: trackForm.location, temperature: parseFloat(trackForm.temperature) })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMsg('✅ Tracking updated on blockchain!');
      setTrackForm({ location: '', temperature: '' });
      fetchData(token);
    } catch (e) { setMsg(`❌ ${e.message}`); }
    finally { setActionLoading(false); }
  }

  async function confirmDelivery() {
    const receiver = prompt('Enter receiver name:');
    if (!receiver) return;
    setActionLoading(true); setMsg('');
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/shipments/${id}/confirm`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ receiver })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMsg('✅ Delivery confirmed on blockchain!');
      fetchData(token);
    } catch (e) { setMsg(`❌ ${e.message}`); }
    finally { setActionLoading(false); }
  }

  if (loading) return (
    <div style={{minHeight:'100vh',background:'#080d18',display:'flex',alignItems:'center',justifyContent:'center'}}>
      <div style={{width:'40px',height:'40px',border:'3px solid rgba(255,255,255,0.08)',borderTopColor:'#63b3ed',borderRadius:'50%',animation:'spin 0.8s linear infinite'}}/>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  if (!shipment) return (
    <div style={{minHeight:'100vh',background:'#080d18',display:'flex',alignItems:'center',justifyContent:'center',color:'#64748b',fontFamily:'DM Sans,sans-serif'}}>
      <div style={{textAlign:'center'}}><div style={{fontSize:'48px',marginBottom:'16px'}}>🔍</div><div>Shipment not found</div>
        <button onClick={() => router.push('/shipments')} style={{marginTop:'16px',background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'8px',padding:'8px 16px',color:'#94a3b8',cursor:'pointer',fontFamily:'DM Sans,sans-serif'}}>← Back</button>
      </div>
    </div>
  );

  const sm = STATUS_META[shipment.status] || { color: '#94a3b8', bg: 'rgba(148,163,184,0.1)', label: shipment.status, step: 0 };
  const isViolation = shipment.status === 'TEMP_VIOLATION';
  const canTrack = user?.role === 'transport';
  const canConfirm = ['hospital','laboratory'].includes(user?.role) && shipment.status !== 'DELIVERED';
  const steps = ['Created','In Transit','Delivered'];

  return (
    <>
      <Head><title>MedChain — {shipment.shipmentId}</title>
        <link href="https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet"/>
      </Head>
      <style>{`
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
        body{font-family:'DM Sans',sans-serif;background:#080d18;color:#e2e8f0;}
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}
        .page{max-width:900px;margin:0 auto;padding:36px 24px;animation:fadeUp 0.4s ease-out;}
        .back-btn{display:flex;align-items:center;gap:6px;background:none;border:none;color:#64748b;font-size:14px;cursor:pointer;font-family:'DM Sans',sans-serif;padding:0 0 20px;transition:color 0.2s;}
        .back-btn:hover{color:#e2e8f0;}
        .header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:28px;flex-wrap:wrap;gap:12px;}
        .ship-title{font-family:'Syne',sans-serif;font-size:24px;font-weight:700;color:#e2e8f0;margin-bottom:4px;}
        .status-badge{display:inline-flex;align-items:center;padding:5px 14px;border-radius:20px;font-size:13px;font-weight:600;}
        .violation-alert{background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);border-radius:12px;padding:14px 18px;color:#f87171;margin-bottom:20px;display:flex;align-items:center;gap:10px;animation:pulse 2s infinite;font-size:14px;}
        .grid2{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-bottom:18px;}
        .card{background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.07);border-radius:14px;padding:22px;}
        .card-title{font-family:'Syne',sans-serif;font-size:14px;font-weight:700;color:#e2e8f0;margin-bottom:16px;}
        .info-row{display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.04);font-size:13px;}
        .info-row:last-child{border-bottom:none;}
        .info-lbl{color:#64748b;}
        .info-val{color:#e2e8f0;font-weight:500;text-align:right;}
        .stepper{display:flex;align-items:center;gap:0;margin-bottom:24px;}
        .step{display:flex;flex-direction:column;align-items:center;flex:1;}
        .step-circle{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;transition:all 0.3s;font-family:'Syne',sans-serif;}
        .step-circle.done{background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff;box-shadow:0 4px 12px rgba(37,99,235,0.3);}
        .step-circle.current{background:rgba(99,179,237,0.15);color:#63b3ed;border:2px solid #63b3ed;}
        .step-circle.idle{background:rgba(255,255,255,0.04);color:#475569;border:1px solid rgba(255,255,255,0.08);}
        .step-line{flex:1;height:2px;background:rgba(255,255,255,0.06);margin:0 -1px;margin-bottom:20px;}
        .step-line.done{background:linear-gradient(90deg,#2563eb,#7c3aed);}
        .step-lbl{font-size:11px;color:#64748b;margin-top:8px;text-align:center;}
        .lbl{display:block;font-size:11px;font-weight:500;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;margin-bottom:7px;}
        .inp{width:100%;padding:11px 14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:10px;font-size:14px;color:#e2e8f0;font-family:'DM Sans',sans-serif;outline:none;transition:all 0.2s;margin-bottom:12px;}
        .inp:focus{border-color:rgba(99,179,237,0.5);background:rgba(99,179,237,0.04);}
        .inp::placeholder{color:#334155;}
        .btn{width:100%;border:none;border-radius:10px;padding:12px;font-family:'Syne',sans-serif;font-size:14px;font-weight:700;cursor:pointer;transition:all 0.2s;display:flex;align-items:center;justify-content:center;gap:6px;}
        .btn-primary{background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff;box-shadow:0 4px 14px rgba(37,99,235,0.3);}
        .btn-primary:hover{transform:translateY(-1px);box-shadow:0 8px 20px rgba(37,99,235,0.4);}
        .btn-green{background:linear-gradient(135deg,#059669,#10b981);color:#fff;box-shadow:0 4px 14px rgba(16,185,129,0.2);}
        .btn-green:hover{transform:translateY(-1px);}
        .btn:disabled{opacity:0.5;cursor:not-allowed;transform:none;}
        .msg-box{border-radius:10px;padding:11px 14px;font-size:13px;margin-top:12px;}
        .iot-row{display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid rgba(255,255,255,0.04);font-size:12px;}
        .iot-row:last-child{border-bottom:none;}
        .iot-feed{max-height:200px;overflow-y:auto;}
        .spinner-sm{width:14px;height:14px;border:2px solid rgba(255,255,255,0.3);border-top-color:#fff;border-radius:50%;animation:spin 0.7s linear infinite;}
        ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-track{background:transparent} ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:2px}
      `}</style>

      <div className="page">
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'4px'}}>
          <button className="back-btn" style={{padding:'0'}} onClick={() => router.push('/shipments')}>← Back to Shipments</button>
          <div style={{display:'flex',gap:'8px'}}>
            <button onClick={() => router.push(`/shipments/bids/${id}`)}
              style={{background:'rgba(99,179,237,0.1)',border:'1px solid rgba(99,179,237,0.3)',borderRadius:'8px',padding:'7px 14px',fontSize:'12px',color:'#63b3ed',cursor:'pointer',fontFamily:"'DM Sans',sans-serif"}}>
              🚚 View Bids
            </button>
            <button onClick={() => router.push('/payments')}
              style={{background:'rgba(16,185,129,0.1)',border:'1px solid rgba(16,185,129,0.3)',borderRadius:'8px',padding:'7px 14px',fontSize:'12px',color:'#10b981',cursor:'pointer',fontFamily:"'DM Sans',sans-serif"}}>
              💰 Payments
            </button>
          </div>
        </div>

        <div className="header">
          <div>
            <div className="ship-title">📦 {shipment.shipmentId}</div>
            <div style={{color:'#64748b',fontSize:'13px',marginTop:'4px'}}>{shipment.origin} → {shipment.destination}</div>
          </div>
          <span className="status-badge" style={{background:sm.bg,color:sm.color,fontSize:'14px'}}>{sm.label}</span>
        </div>

        {isViolation && (
          <div className="violation-alert">
            🚨 <strong>TEMPERATURE VIOLATION DETECTED</strong> — Current: {shipment.temperature}°C exceeds limit of {shipment.tempLimit}°C. Recorded on blockchain.
          </div>
        )}

        {/* Stepper */}
        <div style={{background:'rgba(255,255,255,0.02)',border:'1px solid rgba(255,255,255,0.07)',borderRadius:'14px',padding:'22px',marginBottom:'18px'}}>
          <div style={{fontFamily:'Syne,sans-serif',fontSize:'13px',fontWeight:'700',color:'#e2e8f0',marginBottom:'20px'}}>⛓️ Shipment Journey</div>
          <div style={{display:'flex',alignItems:'center'}}>
            {steps.map((s, i) => {
              const isDone = sm.step > i;
              const isCurrent = sm.step === i;
              return (
                <div key={i} style={{display:'flex',alignItems:'center',flex:1}}>
                  <div style={{display:'flex',flexDirection:'column',alignItems:'center',minWidth:'60px'}}>
                    <div style={{width:'36px',height:'36px',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'14px',fontWeight:'700',fontFamily:'Syne,sans-serif',
                      background: isDone ? 'linear-gradient(135deg,#2563eb,#7c3aed)' : isCurrent ? 'rgba(99,179,237,0.15)' : 'rgba(255,255,255,0.04)',
                      color: isDone ? '#fff' : isCurrent ? '#63b3ed' : '#475569',
                      border: isCurrent ? '2px solid #63b3ed' : 'none',
                      boxShadow: isDone ? '0 4px 12px rgba(37,99,235,0.3)' : 'none'
                    }}>{isDone ? '✓' : i+1}</div>
                    <div style={{fontSize:'11px',color: isCurrent ? '#63b3ed' : isDone ? '#a78bfa' : '#475569',marginTop:'8px',textAlign:'center'}}>{s}</div>
                  </div>
                  {i < steps.length - 1 && (
                    <div style={{flex:1,height:'2px',background: isDone ? 'linear-gradient(90deg,#2563eb,#7c3aed)' : 'rgba(255,255,255,0.06)',margin:'0 4px',marginBottom:'20px'}}/>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid2">
          {/* Shipment Info */}
          <div className="card">
            <div className="card-title">📋 Shipment Details</div>
            {[
              ['Shipment ID', shipment.shipmentId],
              ['Origin', shipment.origin],
              ['Destination', shipment.destination],
              ['Temp Limit', `${shipment.tempLimit || '—'}°C`],
              ['Current Temp', shipment.temperature !== undefined ? `${shipment.temperature}°C` : '—'],
              ['Current Location', shipment.location || '—'],
              ['Receiver', shipment.receiver || '—'],
            ].map(([l,v],i) => (
              <div className="info-row" key={i}>
                <span className="info-lbl">{l}</span>
                <span className="info-val" style={l==='Current Temp' && shipment.temperature > shipment.tempLimit ? {color:'#f87171'} : {}}>{v}</span>
              </div>
            ))}
          </div>

          {/* IoT Readings */}
          <div className="card">
            <div className="card-title">📡 Live IoT Readings <span style={{fontSize:'11px',color:'#475569',fontWeight:'400'}}>({iotReadings.length})</span></div>
            {iotReadings.length === 0 ? (
              <div style={{textAlign:'center',padding:'30px',color:'#475569',fontSize:'13px'}}>
                <div style={{fontSize:'28px',marginBottom:'8px'}}>📡</div>
                No sensor data yet
              </div>
            ) : (
              <div className="iot-feed">
                {iotReadings.slice(0,10).map((r,i) => (
                  <div className="iot-row" key={i}>
                    <span style={{color:'#64748b'}}>{new Date(r.recordedAt).toLocaleTimeString('en-IN')}</span>
                    <span style={{color: r.status==='violation' ? '#f87171' : '#34d399'}}>🌡️ {r.temperature}°C</span>
                    {r.humidity && <span style={{color:'#63b3ed'}}>💧 {r.humidity}%</span>}
                    <span style={{fontSize:'10px',padding:'2px 7px',borderRadius:'10px',background: r.status==='violation'?'rgba(248,113,113,0.1)':'rgba(52,211,153,0.1)',color:r.status==='violation'?'#f87171':'#34d399'}}>
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        {(canTrack || canConfirm) && (
          <div className="card">
            <div className="card-title">🔧 Actions</div>
            {canTrack && shipment.status !== 'DELIVERED' && (
              <div style={{marginBottom:'16px'}}>
                <div style={{fontSize:'13px',color:'#64748b',marginBottom:'12px'}}>Update tracking location and temperature:</div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'10px'}}>
                  <div>
                    <label className="lbl">Location</label>
                    <input className="inp" placeholder="Pune Checkpoint" value={trackForm.location} onChange={e => setTrackForm({...trackForm,location:e.target.value})}/>
                  </div>
                  <div>
                    <label className="lbl">Temperature (°C)</label>
                    <input className="inp" type="number" step="0.1" placeholder="1.5" value={trackForm.temperature} onChange={e => setTrackForm({...trackForm,temperature:e.target.value})}/>
                  </div>
                </div>
                <button className="btn btn-primary" onClick={updateTracking} disabled={actionLoading}>
                  {actionLoading ? <><div className="spinner-sm"/>Updating...</> : '🚚 Update Tracking on Blockchain'}
                </button>
              </div>
            )}
            {canConfirm && (
              <button className="btn btn-green" onClick={confirmDelivery} disabled={actionLoading}>
                {actionLoading ? <><div className="spinner-sm"/>Confirming...</> : '✅ Confirm Delivery on Blockchain'}
              </button>
            )}
            {msg && (
              <div className="msg-box" style={{background: msg.startsWith('✅') ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)', border: `1px solid ${msg.startsWith('✅') ? 'rgba(16,185,129,0.25)' : 'rgba(239,68,68,0.25)'}`, color: msg.startsWith('✅') ? '#10b981' : '#f87171'}}>
                {msg}
              </div>
            )}
          </div>
        )}
      </div>
        {/* BIDS SECTION */}
        {['manufacturer','distributor'].includes(user?.role) && (
          <div className="card" style={{marginTop:'18px'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'16px'}}>
              <div className="card-title">🚚 Transport Bids <span style={{fontSize:'13px',color:'#63b3ed',fontWeight:'400'}}>({bids.length})</span></div>
              <button className="btn btn-primary" style={{width:'auto',padding:'8px 16px',fontSize:'13px'}} onClick={() => setShowBids(!showBids)}>
                {showBids ? 'Hide Bids' : 'View Bids'}
              </button>
            </div>
            {showBids && (
              bids.length === 0 ? (
                <div style={{textAlign:'center',padding:'30px',color:'#475569',fontSize:'13px'}}>
                  <div style={{fontSize:'28px',marginBottom:'8px'}}>⏳</div>
                  No bids yet — transport providers will bid soon
                </div>
              ) : bids.map((b,i) => (
                <div key={i} style={{background:'rgba(255,255,255,0.03)',border:`1px solid ${b.status==='accepted'?'rgba(16,185,129,0.3)':b.status==='rejected'?'rgba(239,68,68,0.2)':'rgba(255,255,255,0.08)'}`,borderRadius:'12px',padding:'16px',marginBottom:'10px'}}>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:'10px'}}>
                    <div>
                      <div style={{fontFamily:'Syne,sans-serif',fontWeight:'700',color:'#e2e8f0',fontSize:'14px'}}>🚚 {b.transportFirmName}</div>
                      <div style={{fontSize:'11px',color:'#475569',marginTop:'2px'}}>{b.bidId}</div>
                    </div>
                    <div style={{fontFamily:'Syne,sans-serif',fontSize:'22px',fontWeight:'700',color:'#10b981'}}>₹{b.price?.toLocaleString()}</div>
                  </div>
                  <div style={{display:'flex',gap:'20px',margin:'10px 0',fontSize:'12px',color:'#64748b',flexWrap:'wrap'}}>
                    <span>📅 {b.estimatedDays} days</span>
                    <span>🚛 {b.vehicleType || '—'}</span>
                    {b.notes && <span>📝 {b.notes}</span>}
                  </div>
                  {b.status === 'pending' ? (
                    <div style={{display:'flex',gap:'8px',marginTop:'10px'}}>
                      <button className="btn btn-primary" style={{width:'auto',padding:'8px 16px',fontSize:'13px'}}
                        disabled={!!actionLoading}
                        onClick={async () => {
                          setActionLoading(b.bidId); setMsg('');
                          const token = localStorage.getItem('token');
                          try {
                            const res = await fetch(`http://localhost:5000/api/bids/${b.bidId}/accept`, { method:'PUT', headers:{ Authorization:`Bearer ${token}`} });
                            const data = await res.json();
                            if (!res.ok) throw new Error(data.error);
                            setMsg('✅ Bid accepted! Transport assigned.');
                            fetchData(token);
                          } catch(e) { setMsg(`❌ ${e.message}`); }
                          finally { setActionLoading(''); }
                        }}>
                        ✅ Accept
                      </button>
                      <button style={{background:'rgba(239,68,68,0.08)',border:'1px solid rgba(239,68,68,0.2)',borderRadius:'9px',padding:'8px 16px',fontSize:'13px',color:'#f87171',cursor:'pointer',fontFamily:'Syne,sans-serif',fontWeight:'600'}}
                        disabled={!!actionLoading}
                        onClick={async () => {
                          setActionLoading(b.bidId); setMsg('');
                          const token = localStorage.getItem('token');
                          try {
                            const res = await fetch(`http://localhost:5000/api/bids/${b.bidId}/reject`, { method:'PUT', headers:{ Authorization:`Bearer ${token}`} });
                            const data = await res.json();
                            if (!res.ok) throw new Error(data.error);
                            setMsg('🗑️ Bid rejected');
                            fetchData(token);
                          } catch(e) { setMsg(`❌ ${e.message}`); }
                          finally { setActionLoading(''); }
                        }}>
                        ❌ Reject
                      </button>
                    </div>
                  ) : (
                    <div style={{marginTop:'10px',display:'inline-flex',alignItems:'center',gap:'5px',background:b.status==='accepted'?'rgba(16,185,129,0.1)':'rgba(239,68,68,0.08)',border:`1px solid ${b.status==='accepted'?'rgba(16,185,129,0.25)':'rgba(239,68,68,0.2)'}`,borderRadius:'20px',padding:'5px 14px',fontSize:'12px',color:b.status==='accepted'?'#10b981':'#f87171',fontWeight:'600'}}>
                      {b.status==='accepted'?'✅ Accepted':'❌ Rejected'}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
    </>
  );
}
// This file was already complete - the bids page at /shipments/bids/[id] should work
// The issue is browser session - use this direct URL with token in address bar
