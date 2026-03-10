import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

const STATUS_META = {
  escrowed:        { color: '#fbbf24', bg: 'rgba(251,191,36,0.1)',  icon: '🔒', label: 'Locked in Escrow' },
  pending_release: { color: '#63b3ed', bg: 'rgba(99,179,237,0.1)',  icon: '⏳', label: 'Pending Release' },
  released:        { color: '#10b981', bg: 'rgba(16,185,129,0.1)',  icon: '✅', label: 'Released' },
  refunded:        { color: '#f87171', bg: 'rgba(248,113,113,0.1)', icon: '↩️', label: 'Refunded' }
};

export default function Payments() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [actionLoading, setActionLoading] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (!token) { router.push('/auth/login'); return; }
    if (userData) setUser(JSON.parse(userData));
    fetchPayments(token);
  }, []);

  async function fetchPayments(token) {
    try {
      const res = await fetch('http://localhost:5000/api/payments/firm/all', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) { const d = await res.json(); setPayments(d.payments || []); }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function confirmDelivery(shipmentId) {
    setActionLoading(shipmentId); setMsg('');
    const token = localStorage.getItem('token');
    const role = user?.role;
    const endpoint = role === 'transport'
      ? `http://localhost:5000/api/payments/${shipmentId}/confirm-transport`
      : `http://localhost:5000/api/payments/${shipmentId}/confirm-hospital`;
    try {
      const res = await fetch(endpoint, { method: 'PUT', headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMsg(data.message);
      fetchPayments(token);
    } catch (e) { setMsg(`❌ ${e.message}`); }
    finally { setActionLoading(''); }
  }

  const totalEscrowed = payments.filter(p => p.status === 'escrowed' || p.status === 'pending_release').reduce((a,p) => a+p.amount, 0);
  const totalReleased = payments.filter(p => p.status === 'released').reduce((a,p) => a+p.amount, 0);

  return (
    <>
      <Head><title>MedChain — Payments</title>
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
        .page-title{font-family:'Syne',sans-serif;font-size:26px;font-weight:700;color:#e2e8f0;margin-bottom:6px;}
        .page-sub{color:#64748b;font-size:13px;margin-bottom:28px;}
        .stats-row{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:28px;}
        .stat-card{background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:14px;padding:20px;position:relative;overflow:hidden;}
        .stat-num{font-family:'Syne',sans-serif;font-size:26px;font-weight:700;margin-bottom:3px;}
        .stat-lbl{font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:1px;}
        .msg-box{border-radius:10px;padding:12px 16px;font-size:13px;margin-bottom:20px;}
        .payment-card{background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.07);border-radius:16px;padding:22px;margin-bottom:14px;transition:all 0.2s;}
        .payment-card:hover{border-color:rgba(255,255,255,0.12);}
        .p-head{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px;flex-wrap:wrap;gap:12px;}
        .p-id{font-family:'Syne',sans-serif;font-size:15px;font-weight:700;color:#e2e8f0;}
        .p-ship{font-size:12px;color:#475569;margin-top:3px;}
        .p-amount{font-family:'Syne',sans-serif;font-size:26px;font-weight:700;color:#10b981;}
        .status-badge{display:inline-flex;align-items:center;gap:6px;border-radius:20px;padding:5px 14px;font-size:12px;font-weight:600;}
        .confirm-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0;padding:14px;background:rgba(255,255,255,0.02);border-radius:10px;}
        .confirm-item{font-size:12px;}
        .confirm-lbl{color:#475569;margin-bottom:4px;font-size:11px;text-transform:uppercase;letter-spacing:0.8px;}
        .confirm-val{display:flex;align-items:center;gap:6px;font-weight:500;}
        .check-yes{color:#10b981;}
        .check-no{color:#475569;}
        .btn-confirm{width:100%;background:linear-gradient(135deg,#2563eb,#7c3aed);border:none;border-radius:10px;padding:12px;font-family:'Syne',sans-serif;font-size:14px;font-weight:700;color:#fff;cursor:pointer;transition:all 0.3s;display:flex;align-items:center;justify-content:center;gap:8px;margin-top:10px;}
        .btn-confirm:hover{transform:translateY(-1px);box-shadow:0 8px 20px rgba(37,99,235,0.4);}
        .btn-confirm:disabled{opacity:0.5;cursor:not-allowed;transform:none;}
        .released-banner{background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.25);border-radius:10px;padding:14px 18px;display:flex;align-items:center;gap:12px;margin-top:12px;}
        .escrow-info{background:rgba(251,191,36,0.06);border:1px solid rgba(251,191,36,0.15);border-radius:10px;padding:12px 16px;font-size:12px;color:#fbbf24;margin-bottom:20px;display:flex;gap:10px;}
        .empty{text-align:center;padding:60px;color:#475569;}
        .spinner-big{width:32px;height:32px;border:3px solid rgba(255,255,255,0.08);border-top-color:#63b3ed;border-radius:50%;animation:spin 0.8s linear infinite;margin:60px auto;}
        .spinner-sm{width:14px;height:14px;border:2px solid rgba(255,255,255,0.3);border-top-color:#fff;border-radius:50%;animation:spin 0.7s linear infinite;display:inline-block;}
        .blockchain-badge{display:inline-flex;align-items:center;gap:5px;background:rgba(99,179,237,0.08);border:1px solid rgba(99,179,237,0.2);border-radius:20px;padding:4px 10px;font-size:11px;color:#63b3ed;}
      `}</style>

      <div className="page">
        <button className="back-btn" onClick={() => router.push('/dashboard')}>← Back to Dashboard</button>
        <div className="page-title">💰 Payments</div>
        <div className="page-sub">Blockchain-secured escrow payment system</div>

        <div className="escrow-info">
          🔒 <span>All payments are locked in smart contract escrow and automatically released when both transport provider and recipient confirm delivery on the blockchain.</span>
        </div>

        {/* Stats */}
        <div className="stats-row">
          {[
            { num: payments.length, label: 'Total Payments', color: '#63b3ed', icon: '💳' },
            { num: `₹${totalEscrowed.toLocaleString()}`, label: 'In Escrow', color: '#fbbf24', icon: '🔒' },
            { num: `₹${totalReleased.toLocaleString()}`, label: 'Released', color: '#10b981', icon: '✅' }
          ].map((s,i) => (
            <div className="stat-card" key={i}>
              <div style={{position:'absolute',top:0,left:0,right:0,height:'2px',background:`linear-gradient(90deg,${s.color},transparent)`}}/>
              <div style={{fontSize:'22px',marginBottom:'8px'}}>{s.icon}</div>
              <div className="stat-num" style={{color:s.color}}>{s.num}</div>
              <div className="stat-lbl">{s.label}</div>
            </div>
          ))}
        </div>

        {msg && (
          <div className="msg-box" style={{
            background: msg.startsWith('✅') ? 'rgba(16,185,129,0.08)' : msg.startsWith('⏳') ? 'rgba(99,179,237,0.08)' : 'rgba(239,68,68,0.08)',
            border: `1px solid ${msg.startsWith('✅') ? 'rgba(16,185,129,0.25)' : msg.startsWith('⏳') ? 'rgba(99,179,237,0.25)' : 'rgba(239,68,68,0.25)'}`,
            color: msg.startsWith('✅') ? '#10b981' : msg.startsWith('⏳') ? '#63b3ed' : '#f87171'
          }}>{msg}</div>
        )}

        {loading ? <div className="spinner-big"/> : payments.length === 0 ? (
          <div className="empty">
            <div style={{fontSize:'40px',marginBottom:'12px'}}>💳</div>
            <div style={{fontSize:'14px',color:'#64748b',marginBottom:'6px'}}>No payments yet</div>
            <div style={{fontSize:'12px',color:'#334155'}}>
              {['manufacturer','distributor'].includes(user?.role)
                ? 'Accept a transport bid to lock payment in escrow'
                : 'Payments will appear here once shipments are assigned'}
            </div>
          </div>
        ) : payments.map((p, i) => {
          const sm = STATUS_META[p.status] || STATUS_META.escrowed;
          const canConfirmTransport = user?.role === 'transport' && !p.transportConfirmed && p.status !== 'released';
          const canConfirmHospital = ['hospital','laboratory'].includes(user?.role) && !p.hospitalConfirmed && p.status !== 'released';
          const canConfirm = canConfirmTransport || canConfirmHospital;

          return (
            <div className="payment-card" key={i}>
              <div className="p-head">
                <div>
                  <div className="p-id">{p.paymentId}</div>
                  <div className="p-ship">
                    Shipment: <span style={{color:'#63b3ed',cursor:'pointer'}} onClick={() => router.push(`/shipments/${p.shipmentId}`)}>{p.shipmentId}</span>
                  </div>
                  <div style={{marginTop:'6px'}}>
                    <span className="blockchain-badge">⛓️ Blockchain Secured</span>
                  </div>
                </div>
                <div style={{textAlign:'right'}}>
                  <div className="p-amount">₹{p.amount?.toLocaleString()}</div>
                  <div style={{marginTop:'6px'}}>
                    <span className="status-badge" style={{background:sm.bg,color:sm.color,border:`1px solid ${sm.color}33`}}>
                      {sm.icon} {sm.label}
                    </span>
                  </div>
                </div>
              </div>

              {/* Parties */}
              <div style={{display:'flex',gap:'16px',fontSize:'12px',color:'#64748b',marginBottom:'14px',flexWrap:'wrap'}}>
                <span>🏭 From: <strong style={{color:'#e2e8f0'}}>{p.manufacturerFirmName || 'Manufacturer'}</strong></span>
                <span>🚚 To: <strong style={{color:'#e2e8f0'}}>{p.transportFirmName || 'Transport'}</strong></span>
                <span>📅 {new Date(p.createdAt).toLocaleDateString('en-IN')}</span>
              </div>

              {/* Confirmation Status */}
              <div className="confirm-row">
                <div className="confirm-item">
                  <div className="confirm-lbl">🚚 Transport Confirmation</div>
                  <div className="confirm-val">
                    {p.transportConfirmed ? (
                      <span className="check-yes">✅ Confirmed {p.transportConfirmedAt ? `at ${new Date(p.transportConfirmedAt).toLocaleTimeString('en-IN')}` : ''}</span>
                    ) : (
                      <span className="check-no">⏳ Awaiting confirmation</span>
                    )}
                  </div>
                </div>
                <div className="confirm-item">
                  <div className="confirm-lbl">🏥 Hospital Confirmation</div>
                  <div className="confirm-val">
                    {p.hospitalConfirmed ? (
                      <span className="check-yes">✅ Confirmed {p.hospitalConfirmedAt ? `at ${new Date(p.hospitalConfirmedAt).toLocaleTimeString('en-IN')}` : ''}</span>
                    ) : (
                      <span className="check-no">⏳ Awaiting confirmation</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Released Banner */}
              {p.status === 'released' && (
                <div className="released-banner">
                  <span style={{fontSize:'28px'}}>🎉</span>
                  <div>
                    <div style={{fontFamily:'Syne,sans-serif',fontWeight:'700',color:'#10b981',fontSize:'15px'}}>Payment Released!</div>
                    <div style={{fontSize:'12px',color:'#64748b',marginTop:'2px'}}>
                      ₹{p.amount?.toLocaleString()} transferred to {p.transportFirmName} • {p.releasedAt ? new Date(p.releasedAt).toLocaleString('en-IN') : ''}
                    </div>
                  </div>
                </div>
              )}

              {/* Confirm Button */}
              {canConfirm && (
                <button className="btn-confirm" disabled={actionLoading === p.shipmentId}
                  onClick={() => confirmDelivery(p.shipmentId)}>
                  {actionLoading === p.shipmentId
                    ? <><div className="spinner-sm"/>Processing on Blockchain...</>
                    : user?.role === 'transport'
                      ? '🚚 Confirm Delivery as Driver'
                      : '🏥 Confirm Receipt as Hospital'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
