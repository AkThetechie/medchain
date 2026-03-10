import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

export default function ShipmentBids() {
  const router = useRouter();
  const { id } = router.query;
  const [bids, setBids] = useState([]);
  const [shipment, setShipment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  const [msg, setMsg] = useState('');
  const [payment, setPayment] = useState(null);
  const [escrowLoading, setEscrowLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    const token = localStorage.getItem('token');
    if (!token) { router.push('/auth/login'); return; }
    fetchData(token);
    const interval = setInterval(() => fetchData(token), 5000);
    return () => clearInterval(interval);
  }, [id]);

  async function fetchData(token) {
    try {
      const [shipRes, bidsRes] = await Promise.all([
        fetch(`http://localhost:5000/api/shipments/${id}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`http://localhost:5000/api/bids/shipment/${id}`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      if (shipRes.ok) { const d = await shipRes.json(); setShipment(d.data || d.shipment || d); }
      if (bidsRes.ok) { const d = await bidsRes.json(); setBids(d.bids || []); }
      // Fetch payment status
      try {
        const payRes = await fetch(`http://localhost:5000/api/payments/${id}`, { headers: { Authorization: `Bearer ${token}` } });
        if (payRes.ok) { const d = await payRes.json(); setPayment(d.payment); }
      } catch(e) {}
    } catch (e) {}
    finally { setLoading(false); }
  }

  async function acceptBid(bidId) {
    setActionLoading(bidId); setMsg('');
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/bids/${bidId}/accept`, {
        method: 'PUT', headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMsg(`✅ ${data.message}`);
      fetchData(token);
    } catch (e) { setMsg(`❌ ${e.message}`); }
    finally { setActionLoading(''); }
  }

  async function rejectBid(bidId) {
    setActionLoading(bidId); setMsg('');
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/bids/${bidId}/reject`, {
        method: 'PUT', headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMsg('🗑️ Bid rejected');
      fetchData(token);
    } catch (e) { setMsg(`❌ ${e.message}`); }
    finally { setActionLoading(''); }
  }

  const STATUS_COLOR = { pending:'#fbbf24', accepted:'#10b981', rejected:'#f87171' };

  return (
    <>
      <Head><title>MedChain — Bids for {id}</title>
        <link href="https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet"/>
      </Head>
      <style>{`
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
        body{font-family:'DM Sans',sans-serif;background:#080d18;color:#e2e8f0;}
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        .page{max-width:800px;margin:0 auto;padding:36px 24px;animation:fadeUp 0.4s ease-out;}
        .back-btn{display:flex;align-items:center;gap:6px;background:none;border:none;color:#64748b;font-size:14px;cursor:pointer;font-family:'DM Sans',sans-serif;padding:0 0 20px;transition:color 0.2s;}
        .back-btn:hover{color:#e2e8f0;}
        .page-title{font-family:'Syne',sans-serif;font-size:24px;font-weight:700;color:#e2e8f0;margin-bottom:4px;}
        .shipment-banner{background:rgba(99,179,237,0.06);border:1px solid rgba(99,179,237,0.15);border-radius:12px;padding:16px 20px;margin-bottom:24px;display:flex;gap:24px;flex-wrap:wrap;}
        .banner-lbl{color:#475569;margin-bottom:2px;font-size:11px;text-transform:uppercase;letter-spacing:0.8px;}
        .banner-val{color:#e2e8f0;font-weight:500;font-size:13px;}
        .msg-box{border-radius:10px;padding:12px 16px;font-size:13px;margin-bottom:18px;}
        .bid-card{background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.07);border-radius:14px;padding:20px;margin-bottom:12px;transition:all 0.2s;position:relative;overflow:hidden;}
        .bid-card.best{border-color:rgba(16,185,129,0.3);background:rgba(16,185,129,0.03);}
        .best-badge{position:absolute;top:12px;right:12px;background:rgba(16,185,129,0.15);color:#10b981;border:1px solid rgba(16,185,129,0.3);border-radius:20px;padding:3px 10px;font-size:11px;font-weight:700;}
        .bid-head{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:14px;flex-wrap:wrap;gap:10px;}
        .transport-name{font-family:'Syne',sans-serif;font-size:15px;font-weight:700;color:#e2e8f0;}
        .bid-price{font-family:'Syne',sans-serif;font-size:24px;font-weight:700;color:#10b981;}
        .bid-details{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px;}
        .detail-lbl{color:#475569;margin-bottom:2px;font-size:11px;}
        .detail-val{color:#94a3b8;font-size:13px;}
        .btn-row{display:flex;gap:8px;}
        .btn-accept{background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);border-radius:9px;padding:9px 18px;font-size:13px;font-weight:600;color:#10b981;cursor:pointer;transition:all 0.2s;font-family:'Syne',sans-serif;}
        .btn-accept:hover{background:rgba(16,185,129,0.2);transform:translateY(-1px);}
        .btn-reject{background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:9px;padding:9px 18px;font-size:13px;font-weight:600;color:#f87171;cursor:pointer;transition:all 0.2s;font-family:'Syne',sans-serif;}
        .btn-reject:hover{background:rgba(239,68,68,0.15);}
        .btn-accept:disabled,.btn-reject:disabled{opacity:0.4;cursor:not-allowed;transform:none;}
        .status-badge{display:inline-flex;align-items:center;gap:5px;border-radius:20px;padding:7px 16px;font-size:13px;font-weight:600;}
        .empty{text-align:center;padding:60px;color:#475569;}
        .spinner-big{width:32px;height:32px;border:3px solid rgba(255,255,255,0.08);border-top-color:#63b3ed;border-radius:50%;animation:spin 0.8s linear infinite;margin:60px auto;}
        .spinner-sm{width:14px;height:14px;border:2px solid rgba(255,255,255,0.3);border-top-color:currentColor;border-radius:50%;animation:spin 0.7s linear infinite;display:inline-block;}
        .tip-box{background:rgba(251,191,36,0.06);border:1px solid rgba(251,191,36,0.15);border-radius:10px;padding:12px 16px;font-size:12px;color:#fbbf24;margin-bottom:20px;}
      `}</style>

      <div className="page">
        <button className="back-btn" onClick={() => router.push(`/shipments/${id}`)}>← Back to Shipment</button>
        <div className="page-title">📋 Bids for {id}</div>
        <div style={{color:'#64748b',fontSize:'13px',margin:'4px 0 20px'}}>Review and accept the best transport provider</div>

        {shipment && (
          <div className="shipment-banner">
            {[
              ['Route', `${shipment.origin} → ${shipment.destination}`],
              ['Temp Limit', `${shipment.tempLimit}°C`],
              ['Status', shipment.status],
              ['Total Bids', bids.length]
            ].map(([l,v],i) => (
              <div key={i}>
                <div className="banner-lbl">{l}</div>
                <div className="banner-val">{v}</div>
              </div>
            ))}
          </div>
        )}

        {bids.length > 1 && !bids.find(b => b.status === 'accepted') && (
          <div className="tip-box">💡 Bids sorted by lowest price first. Green highlighted card = best offer.</div>
        )}

        {msg && (
          <div className="msg-box" style={{
            background: msg.startsWith('✅') ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
            border: `1px solid ${msg.startsWith('✅') ? 'rgba(16,185,129,0.25)' : 'rgba(239,68,68,0.25)'}`,
            color: msg.startsWith('✅') ? '#10b981' : '#f87171'
          }}>{msg}</div>
        )}

        {loading ? <div className="spinner-big"/> : bids.length === 0 ? (
          <div className="empty">
            <div style={{fontSize:'40px',marginBottom:'12px'}}>⏳</div>
            <div style={{fontSize:'14px',color:'#64748b',marginBottom:'6px'}}>No bids yet</div>
            <div style={{fontSize:'12px',color:'#334155'}}>Transport providers will submit bids shortly</div>
          </div>
        ) : bids.map((b, i) => (
          <div className={`bid-card ${i===0 && b.status==='pending' ? 'best' : ''}`} key={i}>
            {i===0 && b.status==='pending' && <div className="best-badge">⭐ Best Price</div>}
            <div className="bid-head">
              <div>
                <div className="transport-name">🚚 {b.transportFirmName || b.transportFirmId}</div>
                <div style={{fontSize:'11px',color:'#475569',marginTop:'2px',fontFamily:'monospace'}}>{b.bidId}</div>
              </div>
              <div className="bid-price">₹{b.price?.toLocaleString()}</div>
            </div>
            <div className="bid-details">
              {[
                ['Delivery Time', `${b.estimatedDays} day${b.estimatedDays!==1?'s':''}`],
                ['Vehicle', b.vehicleType || '—'],
                ['Submitted', new Date(b.createdAt).toLocaleDateString('en-IN')]
              ].map(([l,v],j) => (
                <div key={j}>
                  <div className="detail-lbl">{l}</div>
                  <div className="detail-val">{v}</div>
                </div>
              ))}
            </div>
            {b.notes && (
              <div style={{fontSize:'12px',color:'#64748b',marginBottom:'14px',padding:'10px',background:'rgba(255,255,255,0.02)',borderRadius:'8px'}}>
                📝 {b.notes}
              </div>
            )}
            <div className="btn-row">
              {b.status === 'pending' ? (
                <>
                  <button className="btn-accept" disabled={!!actionLoading} onClick={() => acceptBid(b.bidId)}>
                    {actionLoading===b.bidId ? <span className="spinner-sm"/> : '✅ Accept Bid'}
                  </button>
                  <button className="btn-reject" disabled={!!actionLoading} onClick={() => rejectBid(b.bidId)}>
                    {actionLoading===b.bidId ? <span className="spinner-sm"/> : '❌ Reject'}
                  </button>
                </>
              ) : (
                <div className="status-badge" style={{
                  background: `${STATUS_COLOR[b.status]}18`,
                  border: `1px solid ${STATUS_COLOR[b.status]}33`,
                  color: STATUS_COLOR[b.status]
                }}>
                  {b.status==='accepted' ? '✅ Accepted' : '❌ Rejected'}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

        {/* ESCROW PAYMENT SECTION */}
        {bids.find(b => b.status === 'accepted') && !payment && (
          <div style={{background:'rgba(251,191,36,0.06)',border:'1px solid rgba(251,191,36,0.2)',borderRadius:'14px',padding:'22px',marginTop:'16px'}}>
            <div style={{fontFamily:'Syne,sans-serif',fontSize:'16px',fontWeight:'700',color:'#fbbf24',marginBottom:'8px'}}>🔒 Lock Payment in Escrow</div>
            <div style={{fontSize:'13px',color:'#64748b',marginBottom:'16px'}}>Transport provider accepted. Lock the bid amount in blockchain escrow — it will auto-release when both parties confirm delivery.</div>
            <div style={{background:'rgba(255,255,255,0.03)',border:'1px solid rgba(255,255,255,0.07)',borderRadius:'10px',padding:'14px',marginBottom:'16px'}}>
              {bids.filter(b => b.status === 'accepted').map((b,i) => (
                <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                  <div>
                    <div style={{fontSize:'13px',color:'#e2e8f0',fontWeight:'500'}}>🚚 {b.transportFirmName}</div>
                    <div style={{fontSize:'11px',color:'#64748b',marginTop:'2px'}}>{b.vehicleType} • {b.estimatedDays} days</div>
                  </div>
                  <div style={{fontFamily:'Syne,sans-serif',fontSize:'22px',fontWeight:'700',color:'#10b981'}}>₹{b.price?.toLocaleString()}</div>
                </div>
              ))}
            </div>
            <button
              disabled={escrowLoading}
              onClick={async () => {
                setEscrowLoading(true); setMsg('');
                const token = localStorage.getItem('token');
                const acceptedBid = bids.find(b => b.status === 'accepted');
                try {
                  const res = await fetch('http://localhost:5000/api/payments/escrow', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                    body: JSON.stringify({
                      shipmentId: id,
                      bidId: acceptedBid.bidId,
                      amount: acceptedBid.price,
                      transportFirmId: acceptedBid.transportFirmId,
                      transportFirmName: acceptedBid.transportFirmName
                    })
                  });
                  const data = await res.json();
                  if (!res.ok) throw new Error(data.error);
                  setMsg(`✅ ₹${acceptedBid.price?.toLocaleString()} locked in escrow!`);
                  setPayment(data.payment);
                  fetchData(token);
                } catch(e) { setMsg(`❌ ${e.message}`); }
                finally { setEscrowLoading(false); }
              }}
              style={{width:'100%',background:'linear-gradient(135deg,#d97706,#f59e0b)',border:'none',borderRadius:'10px',padding:'13px',fontFamily:'Syne,sans-serif',fontSize:'14px',fontWeight:'700',color:'#000',cursor:escrowLoading?'not-allowed':'pointer',opacity:escrowLoading?0.5:1,display:'flex',alignItems:'center',justifyContent:'center',gap:'8px'}}>
              {escrowLoading ? '⏳ Locking...' : '🔒 Lock Payment in Escrow'}
            </button>
          </div>
        )}

        {/* PAYMENT STATUS */}
        {payment && (
          <div style={{background: payment.status==='released'?'rgba(16,185,129,0.08)':'rgba(251,191,36,0.06)', border:`1px solid ${payment.status==='released'?'rgba(16,185,129,0.25)':'rgba(251,191,36,0.2)'}`, borderRadius:'14px',padding:'22px',marginTop:'16px'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'12px',flexWrap:'wrap',gap:'10px'}}>
              <div style={{fontFamily:'Syne,sans-serif',fontSize:'15px',fontWeight:'700',color: payment.status==='released'?'#10b981':'#fbbf24'}}>
                {payment.status==='released'?'✅ Payment Released!':'🔒 Payment in Escrow'}
              </div>
              <div style={{fontFamily:'Syne,sans-serif',fontSize:'22px',fontWeight:'700',color:'#10b981'}}>₹{payment.amount?.toLocaleString()}</div>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'10px',padding:'14px',background:'rgba(255,255,255,0.02)',borderRadius:'10px'}}>
              <div style={{fontSize:'12px'}}>
                <div style={{color:'#475569',marginBottom:'3px',fontSize:'11px',textTransform:'uppercase',letterSpacing:'0.8px'}}>🚚 Transport</div>
                <div style={{color: payment.transportConfirmed?'#10b981':'#64748b',fontWeight:'500'}}>
                  {payment.transportConfirmed ? '✅ Confirmed' : '⏳ Pending'}
                </div>
              </div>
              <div style={{fontSize:'12px'}}>
                <div style={{color:'#475569',marginBottom:'3px',fontSize:'11px',textTransform:'uppercase',letterSpacing:'0.8px'}}>🏥 Hospital</div>
                <div style={{color: payment.hospitalConfirmed?'#10b981':'#64748b',fontWeight:'500'}}>
                  {payment.hospitalConfirmed ? '✅ Confirmed' : '⏳ Pending'}
                </div>
              </div>
            </div>
            {payment.status === 'released' && payment.releasedAt && (
              <div style={{marginTop:'12px',fontSize:'12px',color:'#64748b'}}>
                Released at: {new Date(payment.releasedAt).toLocaleString('en-IN')}
              </div>
            )}
            <div style={{marginTop:'12px'}}>
              <button onClick={() => router.push('/payments')} style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'8px',padding:'8px 16px',fontSize:'13px',color:'#94a3b8',cursor:'pointer',fontFamily:'DM Sans,sans-serif'}}>
                💰 View Full Payment Details →
              </button>
            </div>
          </div>
        )}
    </>
  );
}
