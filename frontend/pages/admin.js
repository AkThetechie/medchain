import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

export default function AdminPanel() {
  const router = useRouter();
  const [pendingFirms, setPendingFirms] = useState([]);
  const [approvedFirms, setApprovedFirms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  const [msg, setMsg] = useState('');
  const [tab, setTab] = useState('pending');

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (!token) { router.push('/auth/login'); return; }
    if (user.role !== 'admin') { router.push('/dashboard'); return; }
    fetchFirms(token);
  }, []);

  async function fetchFirms(token) {
    setLoading(true);
    try {
      const [pendRes, allRes] = await Promise.all([
        fetch('http://localhost:5000/api/admin/firms/pending', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('http://localhost:5000/api/admin/firms', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null)
      ]);
      if (pendRes.ok) { const d = await pendRes.json(); setPendingFirms(d.data || []); }
      if (allRes?.ok) { const d = await allRes.json(); setApprovedFirms((d.data || []).filter(f => f.isApproved)); }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function approveFirm(firmId) {
    setActionLoading(firmId); setMsg('');
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/admin/firms/${firmId}/approve`, {
        method: 'PUT', headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      setMsg(`✅ Firm ${firmId} approved successfully!`);
      fetchFirms(token);
    } catch (e) { setMsg(`❌ ${e.message}`); }
    finally { setActionLoading(''); }
  }

  async function rejectFirm(firmId) {
    if (!confirm(`Reject firm ${firmId}?`)) return;
    setActionLoading(firmId); setMsg('');
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/admin/firms/${firmId}/reject`, {
        method: 'PUT', headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      setMsg(`🗑️ Firm ${firmId} rejected.`);
      fetchFirms(token);
    } catch (e) { setMsg(`❌ ${e.message}`); }
    finally { setActionLoading(''); }
  }

  const FIRM_ICONS = { manufacturer:'🏭', distributor:'📦', hospital:'🏥', laboratory:'🧪', transport:'🚚', admin:'👨‍💼' };

  const displayFirms = tab === 'pending' ? pendingFirms : approvedFirms;

  return (
    <>
      <Head><title>MedChain — Admin Panel</title>
        <link href="https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet"/>
      </Head>
      <style>{`
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
        body{font-family:'DM Sans',sans-serif;background:#080d18;color:#e2e8f0;}
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        .page{max-width:960px;margin:0 auto;padding:36px 24px;animation:fadeUp 0.4s ease-out;}
        .back-btn{display:flex;align-items:center;gap:6px;background:none;border:none;color:#64748b;font-size:14px;cursor:pointer;font-family:'DM Sans',sans-serif;padding:0 0 20px;transition:color 0.2s;}
        .back-btn:hover{color:#e2e8f0;}
        .page-title{font-family:'Syne',sans-serif;font-size:26px;font-weight:700;color:#e2e8f0;margin-bottom:6px;}
        .page-sub{color:#64748b;font-size:14px;margin-bottom:28px;}
        .stats-row{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:28px;}
        .stat-card{background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:14px;padding:20px;position:relative;overflow:hidden;}
        .stat-num{font-family:'Syne',sans-serif;font-size:28px;font-weight:700;margin-bottom:3px;}
        .stat-lbl{font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px;}
        .tabs{display:flex;gap:4px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:4px;margin-bottom:20px;width:fit-content;}
        .tab{padding:9px 20px;border-radius:9px;font-size:13px;cursor:pointer;transition:all 0.2s;border:none;font-family:'DM Sans',sans-serif;font-weight:500;}
        .tab.active{background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff;box-shadow:0 4px 12px rgba(37,99,235,0.3);}
        .tab.idle{background:none;color:#64748b;}
        .tab.idle:hover{color:#e2e8f0;}
        .msg-box{border-radius:10px;padding:12px 16px;font-size:13px;margin-bottom:20px;}
        .firm-grid{display:flex;flex-direction:column;gap:12px;}
        .firm-card{background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.07);border-radius:14px;padding:20px;transition:all 0.2s;}
        .firm-card:hover{border-color:rgba(255,255,255,0.12);}
        .firm-head{display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;}
        .firm-info{display:flex;align-items:center;gap:14px;}
        .firm-icon-box{width:44px;height:44px;border-radius:12px;background:rgba(99,179,237,0.1);border:1px solid rgba(99,179,237,0.2);display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;}
        .firm-name{font-family:'Syne',sans-serif;font-size:15px;font-weight:700;color:#e2e8f0;margin-bottom:3px;}
        .firm-id{font-size:11px;color:#475569;font-family:monospace;}
        .firm-type{display:inline-flex;align-items:center;gap:4px;font-size:11px;padding:3px 9px;border-radius:20px;background:rgba(99,179,237,0.1);color:#63b3ed;font-weight:600;margin-top:4px;}
        .firm-details{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.05);}
        .detail-item{font-size:12px;}
        .detail-lbl{color:#475569;margin-bottom:2px;}
        .detail-val{color:#94a3b8;}
        .btn-row{display:flex;gap:8px;flex-shrink:0;}
        .btn-approve{background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);border-radius:9px;padding:9px 18px;font-size:13px;font-weight:600;color:#10b981;cursor:pointer;transition:all 0.2s;font-family:'Syne',sans-serif;}
        .btn-approve:hover{background:rgba(16,185,129,0.2);transform:translateY(-1px);}
        .btn-reject{background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:9px;padding:9px 18px;font-size:13px;font-weight:600;color:#f87171;cursor:pointer;transition:all 0.2s;font-family:'Syne',sans-serif;}
        .btn-reject:hover{background:rgba(239,68,68,0.15);}
        .btn-approve:disabled,.btn-reject:disabled{opacity:0.4;cursor:not-allowed;transform:none;}
        .approved-badge{display:inline-flex;align-items:center;gap:5px;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.2);border-radius:20px;padding:6px 14px;font-size:12px;color:#10b981;font-weight:600;}
        .empty{text-align:center;padding:60px;color:#475569;}
        .spinner{width:32px;height:32px;border:3px solid rgba(255,255,255,0.08);border-top-color:#63b3ed;border-radius:50%;animation:spin 0.8s linear infinite;margin:60px auto;}
        .spinner-sm{width:14px;height:14px;border:2px solid rgba(255,255,255,0.3);border-top-color:currentColor;border-radius:50%;animation:spin 0.7s linear infinite;display:inline-block;}
      `}</style>

      <div className="page">
        <button className="back-btn" onClick={() => router.push('/dashboard')}>← Back to Dashboard</button>
        <div className="page-title">👨‍💼 Admin Panel</div>
        <div className="page-sub">Manage firm registrations and system access</div>

        {/* Stats */}
        <div className="stats-row">
          {[
            { num: pendingFirms.length, label: 'Pending Approvals', color: '#fbbf24', icon: '⏳' },
            { num: approvedFirms.length, label: 'Approved Firms', color: '#10b981', icon: '✅' },
            { num: pendingFirms.length + approvedFirms.length, label: 'Total Registered', color: '#63b3ed', icon: '🏢' }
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
          <div className="msg-box" style={{background: msg.startsWith('✅') ? 'rgba(16,185,129,0.08)' : msg.startsWith('🗑️') ? 'rgba(251,191,36,0.08)' : 'rgba(239,68,68,0.08)', border: `1px solid ${msg.startsWith('✅') ? 'rgba(16,185,129,0.25)' : msg.startsWith('🗑️') ? 'rgba(251,191,36,0.25)' : 'rgba(239,68,68,0.25)'}`, color: msg.startsWith('✅') ? '#10b981' : msg.startsWith('🗑️') ? '#fbbf24' : '#f87171'}}>
            {msg}
          </div>
        )}

        {/* Tabs */}
        <div className="tabs">
          <button className={`tab ${tab==='pending'?'active':'idle'}`} onClick={() => setTab('pending')}>
            ⏳ Pending {pendingFirms.length > 0 && <span style={{background:'rgba(251,191,36,0.2)',color:'#fbbf24',borderRadius:'20px',padding:'1px 7px',marginLeft:'6px',fontSize:'11px'}}>{pendingFirms.length}</span>}
          </button>
          <button className={`tab ${tab==='approved'?'active':'idle'}`} onClick={() => setTab('approved')}>
            ✅ Approved
          </button>
        </div>

        {loading ? <div className="spinner"/> : (
          <div className="firm-grid">
            {displayFirms.length === 0 ? (
              <div className="empty">
                <div style={{fontSize:'40px',marginBottom:'12px'}}>{tab==='pending' ? '🎉' : '🏢'}</div>
                <div style={{fontSize:'15px',marginBottom:'6px',color:'#64748b'}}>
                  {tab==='pending' ? 'No pending approvals!' : 'No approved firms yet'}
                </div>
                <div style={{fontSize:'13px',color:'#334155'}}>
                  {tab==='pending' ? 'All firms have been reviewed' : 'Approve firms from the pending tab'}
                </div>
              </div>
            ) : displayFirms.map((firm, i) => (
              <div className="firm-card" key={i}>
                <div className="firm-head">
                  <div className="firm-info">
                    <div className="firm-icon-box">{FIRM_ICONS[firm.firmType] || '🏢'}</div>
                    <div>
                      <div className="firm-name">{firm.firmName}</div>
                      <div className="firm-id">{firm.firmId}</div>
                      <div className="firm-type">{FIRM_ICONS[firm.firmType]} {firm.firmType}</div>
                    </div>
                  </div>
                  <div className="btn-row">
                    {tab === 'pending' ? (
                      <>
                        <button className="btn-approve" disabled={actionLoading === firm.firmId}
                          onClick={() => approveFirm(firm.firmId)}>
                          {actionLoading === firm.firmId ? <span className="spinner-sm"/> : '✅ Approve'}
                        </button>
                        <button className="btn-reject" disabled={actionLoading === firm.firmId}
                          onClick={() => rejectFirm(firm.firmId)}>
                          {actionLoading === firm.firmId ? <span className="spinner-sm"/> : '❌ Reject'}
                        </button>
                      </>
                    ) : (
                      <div className="approved-badge">✅ Approved</div>
                    )}
                  </div>
                </div>
                <div className="firm-details">
                  {[
                    ['Contact', firm.contactPerson],
                    ['Email', firm.contactEmail],
                    ['Phone', firm.contactPhone || '—'],
                    ['City', firm.city],
                    ['Country', firm.country],
                    ['License', firm.licenseNumber]
                  ].map(([l,v],j) => (
                    <div className="detail-item" key={j}>
                      <div className="detail-lbl">{l}</div>
                      <div className="detail-val">{v}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
