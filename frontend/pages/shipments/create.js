import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

export default function CreateShipment() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    shipmentId: '', origin: '', destination: '',
    tempLimit: '', description: '', destinationFirmId: ''
  });

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (!token) { router.push('/auth/login'); return; }
    if (!['manufacturer','distributor'].includes(user.role)) { router.push('/dashboard'); return; }
    // Auto-generate shipment ID
    const id = `SHIP-${Date.now().toString().slice(-6)}`;
    setForm(f => ({ ...f, shipmentId: id }));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true); setError(''); setSuccess('');
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:5000/api/shipments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...form, tempLimit: parseFloat(form.tempLimit) })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create shipment');
      setSuccess(`✅ Shipment ${form.shipmentId} created on blockchain!`);
      setTimeout(() => router.push('/shipments'), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Head><title>MedChain — Create Shipment</title>
        <link href="https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet"/>
      </Head>
      <style>{`
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
        body{font-family:'DM Sans',sans-serif;background:#080d18;color:#e2e8f0;}
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        .page{max-width:680px;margin:0 auto;padding:36px 24px;animation:fadeUp 0.4s ease-out;}
        .back-btn{display:flex;align-items:center;gap:6px;background:none;border:none;color:#64748b;font-size:14px;cursor:pointer;font-family:'DM Sans',sans-serif;padding:0 0 20px;transition:color 0.2s;}
        .back-btn:hover{color:#e2e8f0;}
        .page-title{font-family:'Syne',sans-serif;font-size:26px;font-weight:700;color:#e2e8f0;margin-bottom:6px;}
        .page-sub{color:#64748b;font-size:14px;margin-bottom:28px;}
        .card{background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.07);border-radius:18px;padding:32px;}
        .row2{display:grid;grid-template-columns:1fr 1fr;gap:16px;}
        .form-group{margin-bottom:20px;}
        .lbl{display:block;font-size:11px;font-weight:500;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;}
        .inp{width:100%;padding:12px 14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:10px;font-size:14px;color:#e2e8f0;font-family:'DM Sans',sans-serif;outline:none;transition:all 0.2s;}
        .inp:focus{border-color:rgba(99,179,237,0.5);background:rgba(99,179,237,0.04);box-shadow:0 0 0 3px rgba(99,179,237,0.07);}
        .inp::placeholder{color:#334155;}
        .inp:read-only{opacity:0.6;cursor:not-allowed;}
        .error-box{background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.25);border-radius:10px;padding:12px 14px;color:#f87171;font-size:13px;margin-bottom:20px;}
        .success-box{background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.25);border-radius:10px;padding:12px 14px;color:#10b981;font-size:13px;margin-bottom:20px;}
        .btn-main{width:100%;background:linear-gradient(135deg,#2563eb,#7c3aed);border:none;border-radius:12px;padding:14px;font-family:'Syne',sans-serif;font-size:15px;font-weight:700;color:#fff;cursor:pointer;transition:all 0.3s;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 4px 16px rgba(37,99,235,0.3);}
        .btn-main:hover{transform:translateY(-2px);box-shadow:0 10px 28px rgba(37,99,235,0.45);}
        .btn-main:disabled{opacity:0.5;cursor:not-allowed;transform:none;}
        .spinner{width:16px;height:16px;border:2px solid rgba(255,255,255,0.3);border-top-color:#fff;border-radius:50%;animation:spin 0.7s linear infinite;}
        .hint{font-size:11px;color:#475569;margin-top:5px;}
        .blockchain-note{background:rgba(99,179,237,0.06);border:1px solid rgba(99,179,237,0.15);border-radius:10px;padding:14px;font-size:13px;color:#63b3ed;margin-bottom:24px;display:flex;gap:10px;align-items:flex-start;}
      `}</style>
      <div className="page">
        <button className="back-btn" onClick={() => router.push('/shipments')}>← Back to Shipments</button>
        <div className="page-title">➕ Create Shipment</div>
        <div className="page-sub">This will be recorded immutably on Hyperledger Fabric blockchain</div>

        <div className="blockchain-note">
          ⛓️ <span>Every shipment is recorded as a transaction on the blockchain. Once created, the shipment ID and core details cannot be modified.</span>
        </div>

        {error && <div className="error-box">⚠️ {error}</div>}
        {success && <div className="success-box">{success}</div>}

        <div className="card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="lbl">Shipment ID (Auto-generated)</label>
              <input className="inp" value={form.shipmentId} readOnly/>
              <div className="hint">Unique blockchain transaction identifier</div>
            </div>
            <div className="row2">
              <div className="form-group">
                <label className="lbl">Origin City</label>
                <input className="inp" required placeholder="Delhi" value={form.origin} onChange={e => setForm({...form,origin:e.target.value})}/>
              </div>
              <div className="form-group">
                <label className="lbl">Destination City</label>
                <input className="inp" required placeholder="Mumbai" value={form.destination} onChange={e => setForm({...form,destination:e.target.value})}/>
              </div>
            </div>
            <div className="row2">
              <div className="form-group">
                <label className="lbl">Temperature Limit (°C)</label>
                <input className="inp" type="number" step="0.1" required placeholder="2.0" value={form.tempLimit} onChange={e => setForm({...form,tempLimit:e.target.value})}/>
                <div className="hint">Alert triggered if exceeded</div>
              </div>
              <div className="form-group">
                <label className="lbl">Destination Firm ID</label>
                <input className="inp" placeholder="FIRM-XXXXXX (optional)" value={form.destinationFirmId} onChange={e => setForm({...form,destinationFirmId:e.target.value})}/>
              </div>
            </div>
            <div className="form-group">
              <label className="lbl">Description</label>
              <input className="inp" placeholder="COVID-19 Vaccines, Blood Samples, etc." value={form.description} onChange={e => setForm({...form,description:e.target.value})}/>
            </div>
            <button type="submit" className="btn-main" disabled={loading}>
              {loading ? <><div className="spinner"/>Recording on Blockchain...</> : '⛓️ Create Shipment on Blockchain'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
