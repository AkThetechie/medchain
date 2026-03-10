import { useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

const FIRM_TYPES = [
  { id: 'manufacturer', icon: '🏭', label: 'Manufacturer', desc: 'Pharma manufacturers' },
  { id: 'distributor', icon: '📦', label: 'Distributor', desc: 'Distribution centers' },
  { id: 'hospital', icon: '🏥', label: 'Hospital', desc: 'Healthcare facilities' },
  { id: 'laboratory', icon: '🧪', label: 'Laboratory', desc: 'Diagnostic labs' },
  { id: 'transport', icon: '🚚', label: 'Transport', desc: 'Logistics providers' },
  { id: 'admin', icon: '👨‍💼', label: 'Admin', desc: 'Regulatory bodies' }
];

export default function Signup() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [firm, setFirm] = useState({
    firmType: '', firmName: '', address: '', city: '', country: '',
    contactPerson: '', contactEmail: '', contactPhone: '', licenseNumber: ''
  });
  const [user, setUser] = useState({ email: '', password: '', confirmPassword: '', name: '' });

  const handleFirmNext = (e) => {
    e.preventDefault();
    if (!firm.firmType) return setError('Please select a firm type');
    setError('');
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (user.password !== user.confirmPassword) return setError('Passwords do not match');
    if (user.password.length < 8) return setError('Password must be at least 8 characters');
    setLoading(true); setError('');
    try {
      const firmRes = await fetch('http://localhost:5000/api/auth/register-firm', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(firm)
      });
      const firmData = await firmRes.json();
      if (!firmRes.ok) throw new Error(firmData.error || 'Firm registration failed');

      const userRes = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...user, firmId: firmData.firmId, role: firm.firmType })
      });
      const userData = await userRes.json();
      if (!userRes.ok) throw new Error(userData.error || 'User registration failed');

      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>MedChain — Create Account</title>
        <link href="https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:wght@300;400;500&display=swap" rel="stylesheet" />
      </Head>
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'DM Sans', sans-serif; background: #080d18; color: #e2e8f0; min-height: 100vh; }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes checkPop { 0% { transform: scale(0); } 70% { transform: scale(1.2); } 100% { transform: scale(1); } }
        .page { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 40px 20px; }
        .page::before {
          content: ''; position: fixed; inset: 0;
          background: radial-gradient(ellipse at 20% 30%, rgba(37,99,235,0.07) 0%, transparent 50%),
            radial-gradient(ellipse at 80% 70%, rgba(124,58,237,0.06) 0%, transparent 50%);
          pointer-events: none;
        }
        .wrap { width: 100%; max-width: 560px; animation: fadeUp 0.5s ease-out; }
        .logo-row { display: flex; align-items: center; gap: 12px; margin-bottom: 36px; justify-content: center; }
        .logo-box { width: 42px; height: 42px; border-radius: 12px; background: linear-gradient(135deg, #2563eb, #7c3aed); display: flex; align-items: center; justify-content: center; font-size: 18px; }
        .logo-txt { font-family: 'Syne', sans-serif; font-size: 22px; font-weight: 800; color: #e2e8f0; }
        .progress-bar { display: flex; align-items: center; gap: 0; margin-bottom: 32px; }
        .step-dot {
          width: 36px; height: 36px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-family: 'Syne', sans-serif; font-size: 14px; font-weight: 700;
          transition: all 0.3s;
        }
        .step-dot.active { background: linear-gradient(135deg, #2563eb, #7c3aed); color: #fff; box-shadow: 0 4px 14px rgba(37,99,235,0.4); }
        .step-dot.done { background: #10b981; color: #fff; }
        .step-dot.idle { background: rgba(255,255,255,0.06); color: #64748b; border: 1px solid rgba(255,255,255,0.08); }
        .step-line { flex: 1; height: 2px; background: rgba(255,255,255,0.06); margin: 0 8px; transition: background 0.3s; }
        .step-line.done { background: linear-gradient(90deg, #2563eb, #7c3aed); }
        .step-label { font-size: 11px; color: #64748b; text-align: center; margin-top: 4px; }
        .progress-labels { display: flex; justify-content: space-between; margin-bottom: 28px; }
        .card { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); border-radius: 20px; padding: 40px; }
        .card-title { font-family: 'Syne', sans-serif; font-size: 26px; font-weight: 700; color: #e2e8f0; margin-bottom: 6px; }
        .card-sub { color: #64748b; font-size: 14px; margin-bottom: 28px; }
        .firm-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 24px; }
        .firm-btn {
          background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07);
          border-radius: 14px; padding: 16px 10px; text-align: center; cursor: pointer;
          transition: all 0.2s; position: relative;
        }
        .firm-btn:hover { background: rgba(99,179,237,0.06); border-color: rgba(99,179,237,0.25); }
        .firm-btn.selected { background: rgba(37,99,235,0.12); border-color: rgba(99,179,237,0.6); box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
        .firm-icon { font-size: 28px; margin-bottom: 8px; }
        .firm-label { font-family: 'Syne', sans-serif; font-size: 13px; font-weight: 600; color: #e2e8f0; }
        .firm-desc { font-size: 11px; color: #64748b; margin-top: 3px; }
        .firm-check { position: absolute; top: 8px; right: 8px; width: 18px; height: 18px; background: #10b981; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 10px; animation: checkPop 0.3s ease-out; }
        .row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .form-group { margin-bottom: 16px; }
        .lbl { display: block; font-size: 11px; font-weight: 500; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 7px; }
        .inp-wrap { position: relative; }
        .inp {
          width: 100%; padding: 12px 14px;
          background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);
          border-radius: 10px; font-size: 14px; color: #e2e8f0; font-family: 'DM Sans', sans-serif;
          outline: none; transition: all 0.2s;
        }
        .inp:focus { border-color: rgba(99,179,237,0.5); background: rgba(99,179,237,0.04); box-shadow: 0 0 0 3px rgba(99,179,237,0.07); }
        .inp::placeholder { color: #334155; }
        .error-box { background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.25); border-radius: 10px; padding: 11px 14px; color: #f87171; font-size: 13px; margin-bottom: 18px; }
        .btn-row { display: flex; gap: 12px; margin-top: 24px; }
        .btn-back { flex: 0 0 auto; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 13px 20px; font-family: 'DM Sans', sans-serif; font-size: 15px; color: #94a3b8; cursor: pointer; transition: all 0.2s; }
        .btn-back:hover { background: rgba(255,255,255,0.08); color: #e2e8f0; }
        .btn-main { flex: 1; background: linear-gradient(135deg, #2563eb, #7c3aed); border: none; border-radius: 12px; padding: 13px; font-family: 'Syne', sans-serif; font-size: 15px; font-weight: 700; color: #fff; cursor: pointer; transition: all 0.3s; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 4px 16px rgba(37,99,235,0.3); }
        .btn-main:hover { transform: translateY(-2px); box-shadow: 0 10px 28px rgba(37,99,235,0.45); }
        .btn-main:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
        .spinner { width: 15px; height: 15px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }
        .success-box { text-align: center; padding: 20px 0; }
        .success-icon { font-size: 64px; margin-bottom: 20px; animation: checkPop 0.5s ease-out; display: block; }
        .success-box h2 { font-family: 'Syne', sans-serif; font-size: 28px; font-weight: 700; color: #e2e8f0; margin-bottom: 12px; }
        .success-box p { color: #64748b; line-height: 1.7; max-width: 340px; margin: 0 auto 28px; }
        .pending-badge { display: inline-flex; align-items: center; gap: 8px; background: rgba(245,158,11,0.1); border: 1px solid rgba(245,158,11,0.3); border-radius: 20px; padding: 8px 18px; font-size: 13px; color: #fbbf24; margin-bottom: 24px; }
        .login-link { display: block; text-align: center; margin-top: 20px; font-size: 13px; color: #64748b; }
        .login-link a { color: #63b3ed; text-decoration: none; }
      `}</style>

      <div className="page">
        <div className="wrap">
          <div className="logo-row">
            <div className="logo-box">⛓️</div>
            <div className="logo-txt">MedChain</div>
          </div>

          {!done ? (
            <>
              <div className="progress-bar">
                <div className={`step-dot ${step >= 1 ? (step > 1 ? 'done' : 'active') : 'idle'}`}>
                  {step > 1 ? '✓' : '1'}
                </div>
                <div className={`step-line ${step > 1 ? 'done' : ''}`} />
                <div className={`step-dot ${step >= 2 ? 'active' : 'idle'}`}>2</div>
              </div>
              <div className="progress-labels">
                <span style={{fontSize:'12px',color: step===1?'#63b3ed':'#64748b'}}>Firm Details</span>
                <span style={{fontSize:'12px',color: step===2?'#63b3ed':'#64748b'}}>Account Setup</span>
              </div>

              {error && <div className="error-box">⚠️ {error}</div>}

              {step === 1 && (
                <div className="card">
                  <div className="card-title">Register your firm</div>
                  <div className="card-sub">Choose your organization type to get started</div>
                  <form onSubmit={handleFirmNext}>
                    <div className="firm-grid">
                      {FIRM_TYPES.map(f => (
                        <div key={f.id} className={`firm-btn ${firm.firmType === f.id ? 'selected' : ''}`}
                          onClick={() => setFirm({ ...firm, firmType: f.id })}>
                          {firm.firmType === f.id && <div className="firm-check">✓</div>}
                          <div className="firm-icon">{f.icon}</div>
                          <div className="firm-label">{f.label}</div>
                          <div className="firm-desc">{f.desc}</div>
                        </div>
                      ))}
                    </div>
                    <div className="row2">
                      <div className="form-group">
                        <label className="lbl">Firm Name</label>
                        <input className="inp" required placeholder="Pharma Corp Ltd" value={firm.firmName} onChange={e => setFirm({...firm, firmName: e.target.value})} />
                      </div>
                      <div className="form-group">
                        <label className="lbl">License Number</label>
                        <input className="inp" required placeholder="PHM-2026-001" value={firm.licenseNumber} onChange={e => setFirm({...firm, licenseNumber: e.target.value})} />
                      </div>
                    </div>
                    <div className="row2">
                      <div className="form-group">
                        <label className="lbl">City</label>
                        <input className="inp" required placeholder="Delhi" value={firm.city} onChange={e => setFirm({...firm, city: e.target.value})} />
                      </div>
                      <div className="form-group">
                        <label className="lbl">Country</label>
                        <input className="inp" required placeholder="India" value={firm.country} onChange={e => setFirm({...firm, country: e.target.value})} />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="lbl">Contact Person</label>
                      <input className="inp" required placeholder="Dr. Rajesh Kumar" value={firm.contactPerson} onChange={e => setFirm({...firm, contactPerson: e.target.value})} />
                    </div>
                    <div className="row2">
                      <div className="form-group">
                        <label className="lbl">Contact Email</label>
                        <input className="inp" type="email" required placeholder="contact@firm.com" value={firm.contactEmail} onChange={e => setFirm({...firm, contactEmail: e.target.value})} />
                      </div>
                      <div className="form-group">
                        <label className="lbl">Phone</label>
                        <input className="inp" placeholder="+91-9876543210" value={firm.contactPhone} onChange={e => setFirm({...firm, contactPhone: e.target.value})} />
                      </div>
                    </div>
                    <button type="submit" className="btn-main">Continue to Account Setup →</button>
                  </form>
                </div>
              )}

              {step === 2 && (
                <div className="card">
                  <div className="card-title">Create your account</div>
                  <div className="card-sub">
                    Setting up for: <strong style={{color:'#63b3ed'}}>{FIRM_TYPES.find(f=>f.id===firm.firmType)?.icon} {firm.firmName}</strong>
                  </div>
                  <form onSubmit={handleSubmit}>
                    <div className="form-group">
                      <label className="lbl">Full Name</label>
                      <input className="inp" required placeholder="Your full name" value={user.name} onChange={e => setUser({...user, name: e.target.value})} />
                    </div>
                    <div className="form-group">
                      <label className="lbl">Email Address</label>
                      <input className="inp" type="email" required placeholder="you@company.com" value={user.email} onChange={e => setUser({...user, email: e.target.value})} />
                    </div>
                    <div className="row2">
                      <div className="form-group">
                        <label className="lbl">Password</label>
                        <input className="inp" type="password" required placeholder="Min 8 chars" value={user.password} onChange={e => setUser({...user, password: e.target.value})} />
                      </div>
                      <div className="form-group">
                        <label className="lbl">Confirm Password</label>
                        <input className="inp" type="password" required placeholder="Repeat password" value={user.confirmPassword} onChange={e => setUser({...user, confirmPassword: e.target.value})} />
                      </div>
                    </div>
                    <div className="btn-row">
                      <button type="button" className="btn-back" onClick={() => { setStep(1); setError(''); }}>← Back</button>
                      <button type="submit" className="btn-main" disabled={loading}>
                        {loading ? <><div className="spinner" /> Creating...</> : '🚀 Create Account'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </>
          ) : (
            <div className="card">
              <div className="success-box">
                <span className="success-icon">✅</span>
                <h2>Account Created!</h2>
                <div className="pending-badge">⏳ Awaiting Admin Approval</div>
                <p>Your firm <strong style={{color:'#e2e8f0'}}>{firm.firmName}</strong> has been registered. An admin will review and approve your account shortly.</p>
                <button className="btn-main" style={{maxWidth:'200px',margin:'0 auto'}} onClick={() => router.push('/auth/login')}>
                  Go to Login →
                </button>
              </div>
            </div>
          )}

          <div className="login-link">
            Already have an account? <a href="/auth/login">Sign in here</a>
          </div>
        </div>
      </div>
    </>
  );
}
