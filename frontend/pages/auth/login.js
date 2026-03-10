import { useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

export default function Login() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [formData, setFormData] = useState({ email: '', password: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      router.push('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role) => {
    const creds = {
      admin: { email: 'admin@healthcare.gov', password: 'AdminPass123!' },
      hospital: { email: 'demo@hospital.com', password: 'Demo123!' },
      manufacturer: { email: 'demo@pharma.com', password: 'Demo123!' }
    };
    setFormData(creds[role]);
  };

  return (
    <>
      <Head>
        <title>MedChain — Secure Login</title>
        <link href="https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:wght@300;400;500&display=swap" rel="stylesheet" />
      </Head>
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'DM Sans', sans-serif; }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes gridPulse { 0%,100% { opacity: 0.3; } 50% { opacity: 0.6; } }
        @keyframes float { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-8px); } }
        .page { min-height: 100vh; display: grid; grid-template-columns: 1.1fr 0.9fr; }
        .left {
          background: #05080f;
          position: relative; overflow: hidden;
          display: flex; flex-direction: column; justify-content: center; padding: 64px;
        }
        .grid-bg {
          position: absolute; inset: 0;
          background-image: linear-gradient(rgba(99,179,237,0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(99,179,237,0.05) 1px, transparent 1px);
          background-size: 40px 40px;
          animation: gridPulse 4s ease-in-out infinite;
        }
        .glow1 {
          position: absolute; width: 500px; height: 500px; border-radius: 50%;
          background: radial-gradient(circle, rgba(99,179,237,0.12) 0%, transparent 70%);
          top: -100px; left: -100px;
        }
        .glow2 {
          position: absolute; width: 350px; height: 350px; border-radius: 50%;
          background: radial-gradient(circle, rgba(139,92,246,0.1) 0%, transparent 70%);
          bottom: -60px; right: -60px;
        }
        .brand { position: relative; z-index: 2; }
        .brand-logo { display: flex; align-items: center; gap: 14px; margin-bottom: 56px; }
        .logo-box {
          width: 50px; height: 50px; border-radius: 14px;
          background: linear-gradient(135deg, #3182ce, #7c3aed);
          display: flex; align-items: center; justify-content: center;
          font-size: 22px; box-shadow: 0 8px 24px rgba(50,130,206,0.4);
          animation: float 3s ease-in-out infinite;
        }
        .logo-name { font-family: 'Syne', sans-serif; font-size: 26px; font-weight: 800; color: #e2e8f0; }
        .logo-sub { font-size: 11px; color: #4a9ec7; letter-spacing: 2px; text-transform: uppercase; }
        .left h1 { font-family: 'Syne', sans-serif; font-size: 44px; font-weight: 800; line-height: 1.1; color: #e2e8f0; margin-bottom: 20px; }
        .left h1 em { font-style: normal; background: linear-gradient(90deg, #63b3ed, #a78bfa); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .left p { color: #64748b; font-size: 16px; line-height: 1.8; max-width: 360px; margin-bottom: 48px; }
        .stats { display: flex; gap: 36px; }
        .stat-n { font-family: 'Syne', sans-serif; font-size: 30px; font-weight: 700; color: #63b3ed; }
        .stat-l { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; margin-top: 2px; }
        .chain { position: absolute; bottom: 40px; right: 40px; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: 4px; }
        .blk {
          width: 42px; height: 42px; border-radius: 10px;
          border: 1px solid rgba(99,179,237,0.2);
          background: rgba(99,179,237,0.04);
          display: flex; align-items: center; justify-content: center;
          font-size: 10px; color: #63b3ed; font-family: 'Syne', sans-serif;
          animation: float 3s ease-in-out infinite;
        }
        .blk:nth-child(3) { animation-delay: 0.6s; border-color: rgba(167,139,250,0.2); color: #a78bfa; }
        .blk:nth-child(5) { animation-delay: 1.2s; }
        .blk-line { width: 1px; height: 10px; background: rgba(99,179,237,0.3); }
        .right {
          background: #080d18;
          display: flex; align-items: center; justify-content: center; padding: 48px 40px;
          position: relative;
        }
        .right::before {
          content: '';
          position: absolute; inset: 0;
          background: radial-gradient(ellipse at 30% 40%, rgba(50,130,206,0.04) 0%, transparent 60%);
        }
        .card { width: 100%; max-width: 400px; position: relative; z-index: 1; animation: fadeUp 0.5s ease-out; }
        .card-title { font-family: 'Syne', sans-serif; font-size: 30px; font-weight: 700; color: #e2e8f0; margin-bottom: 6px; }
        .card-sub { color: #64748b; font-size: 15px; margin-bottom: 36px; }
        .lbl { display: block; font-size: 11px; font-weight: 500; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px; }
        .inp-wrap { position: relative; margin-bottom: 20px; }
        .inp-icon { position: absolute; left: 15px; top: 50%; transform: translateY(-50%); color: #334155; font-size: 15px; }
        .inp {
          width: 100%; padding: 13px 14px 13px 42px;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 12px; font-size: 15px; color: #e2e8f0;
          font-family: 'DM Sans', sans-serif;
          outline: none; transition: all 0.25s;
        }
        .inp:focus { border-color: rgba(99,179,237,0.5); background: rgba(99,179,237,0.04); box-shadow: 0 0 0 3px rgba(99,179,237,0.07); }
        .inp::placeholder { color: #334155; }
        .eye-btn { position: absolute; right: 14px; top: 50%; transform: translateY(-50%); background: none; border: none; color: #475569; cursor: pointer; font-size: 16px; transition: color 0.2s; }
        .eye-btn:hover { color: #63b3ed; }
        .error-box { background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.25); border-radius: 10px; padding: 12px 14px; color: #f87171; font-size: 14px; margin-bottom: 20px; display: flex; align-items: center; gap: 8px; }
        .btn-main {
          width: 100%; background: linear-gradient(135deg, #2563eb, #7c3aed);
          border: none; border-radius: 12px; padding: 14px;
          font-family: 'Syne', sans-serif; font-size: 16px; font-weight: 700;
          color: #fff; cursor: pointer; transition: all 0.3s;
          box-shadow: 0 4px 20px rgba(37,99,235,0.3); letter-spacing: 0.4px;
          display: flex; align-items: center; justify-content: center; gap: 8px;
        }
        .btn-main:hover { transform: translateY(-2px); box-shadow: 0 10px 30px rgba(37,99,235,0.45); }
        .btn-main:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
        .spinner { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }
        .divider { display: flex; align-items: center; gap: 14px; margin: 22px 0; color: #334155; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; }
        .divider::before, .divider::after { content: ''; flex: 1; height: 1px; background: rgba(255,255,255,0.06); }
        .demo-row { display: flex; gap: 8px; }
        .demo-btn {
          flex: 1; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07);
          border-radius: 10px; padding: 10px 6px; font-size: 12px; color: #64748b;
          cursor: pointer; transition: all 0.2s; font-family: 'DM Sans', sans-serif; text-align: center;
        }
        .demo-btn:hover { background: rgba(99,179,237,0.07); border-color: rgba(99,179,237,0.3); color: #63b3ed; }
        .signup-row { text-align: center; margin-top: 28px; font-size: 14px; color: #475569; }
        .signup-row a { color: #63b3ed; text-decoration: none; font-weight: 500; }
        .signup-row a:hover { text-decoration: underline; }
        @media (max-width: 768px) {
          .page { grid-template-columns: 1fr; }
          .left { display: none; }
          .right { padding: 40px 24px; }
        }
      `}</style>

      <div className="page">
        {/* LEFT */}
        <div className="left">
          <div className="grid-bg" />
          <div className="glow1" /><div className="glow2" />
          <div className="brand">
            <div className="brand-logo">
              <div className="logo-box">⛓️</div>
              <div>
                <div className="logo-name">MedChain</div>
                <div className="logo-sub">Healthcare Logistics</div>
              </div>
            </div>
            <h1>The future of <em>medical supply</em> is on-chain</h1>
            <p>Immutable blockchain tracking, real-time temperature monitoring, and multi-stakeholder coordination for critical healthcare deliveries.</p>
            <div className="stats">
              <div><div className="stat-n">100%</div><div className="stat-l">Immutable</div></div>
              <div><div className="stat-n">6</div><div className="stat-l">Firm Types</div></div>
              <div><div className="stat-n">Live</div><div className="stat-l">IoT Feed</div></div>
            </div>
          </div>
          <div className="chain">
            <div className="blk">B01</div>
            <div className="blk-line" />
            <div className="blk">B02</div>
            <div className="blk-line" />
            <div className="blk">B03</div>
          </div>
        </div>

        {/* RIGHT */}
        <div className="right">
          <div className="card">
            <div className="card-title">Welcome back</div>
            <div className="card-sub">Sign in to your MedChain account</div>

            {error && <div className="error-box">⚠️ {error}</div>}

            <form onSubmit={handleSubmit}>
              <div>
                <label className="lbl">Email Address</label>
                <div className="inp-wrap">
                  <span className="inp-icon">✉️</span>
                  <input className="inp" type="email" placeholder="you@company.com" required
                    value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="lbl">Password</label>
                <div className="inp-wrap">
                  <span className="inp-icon">🔒</span>
                  <input className="inp" type={showPass ? 'text' : 'password'} placeholder="••••••••" required
                    value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} />
                  <button type="button" className="eye-btn" onClick={() => setShowPass(!showPass)}>
                    {showPass ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>
              <button type="submit" className="btn-main" disabled={loading}>
                {loading ? <><div className="spinner" /> Signing in...</> : '🚀 Sign In'}
              </button>
            </form>

            <div className="divider">Quick Demo Login</div>
            <div className="demo-row">
              <button className="demo-btn" onClick={() => fillDemo('admin')}>👨‍💼<br/>Admin</button>
              <button className="demo-btn" onClick={() => fillDemo('hospital')}>🏥<br/>Hospital</button>
              <button className="demo-btn" onClick={() => fillDemo('manufacturer')}>🏭<br/>Manufacturer</button>
            </div>

            <div className="signup-row">
              New to MedChain? <a href="/auth/signup">Create account →</a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
