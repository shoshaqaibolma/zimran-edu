import { useState } from 'react';
import { useNavigate } from 'react-router';
import logo from '@/assets/logo.svg';
import { Button } from '@/components/ui/button';
import ColorBends from '@/components/ColorBends';
import { useAuth } from '@/lib/auth';

type Mode = 'login' | 'signup';

function AuthPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const backendUrl = ((import.meta.env.VITE_BACKEND_URL as string) ?? '').replace(/\/$/, '');

  function handleSwitch(next: Mode) {
    setMode(next);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password.trim()) {
      setError('Please fill in all required fields.');
      return;
    }
    if (mode === 'signup' && !nickname.trim()) {
      setError('Please enter a nickname.');
      return;
    }

    setLoading(true);

    if (mode === 'signup') {
      const resp = await fetch(`${backendUrl}/api/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name: nickname }),
      });
      setLoading(false);
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        setError(err.detail || 'Sign up failed.');
        return;
      }
      const data = await resp.json();
      // With email confirmation off, Supabase returns the session fields at the top level;
      // with it on, there is no session at all and the user must confirm and log in.
      const accessToken = data.session?.access_token ?? data.access_token;
      const user = data.user ?? data;
      if (!accessToken) {
        setMode('login');
        setError('Account created. Confirm your email, then log in.');
        return;
      }
      setAuth(accessToken, {
        id: user.id,
        email: user.email,
        name: nickname,
      });
      navigate('/dashboard');
      return;
    }

    const resp = await fetch(`${backendUrl}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    setLoading(false);
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      setError(err.detail || 'Login failed.');
      return;
    }
    const data = await resp.json();
    setAuth(data.access_token, {
      id: data.user.id,
      email: data.user.email,
      name: data.name || data.user.user_metadata?.name || '',
    });
    navigate('/dashboard');
  }

  return (
    <main className="relative h-screen overflow-hidden bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.12),transparent_30%),radial-gradient(circle_at_85%_15%,rgba(14,165,233,0.1),transparent_18%),linear-gradient(180deg,#01030a_0%,#050b16_46%,#0a1120_100%)] text-slate-50">
      <div className="absolute inset-0 opacity-60">
        <ColorBends
          colors={['#ff5c7a', '#8a5cff', '#00ffd1']}
          rotation={0}
          speed={0.15}
          scale={1}
          frequency={1}
          warpStrength={0.8}
          mouseInfluence={0.01}
          parallax={0.3}
          noise={0.1}
          transparent
          autoRotate={0}
        />
      </div>

      <div className="relative z-10 flex h-full items-center justify-center px-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex flex-col items-center gap-4">
            <img src={logo} alt="Zhebe logo" className="h-12 w-auto drop-shadow-[0_18px_40px_rgba(2,6,23,0.95)]" />
          </div>

          <div className="rounded-3xl border border-white/10 bg-black/40 px-8 py-8 shadow-2xl backdrop-blur-xl">
            {/* Tab toggle */}
            <div className="mb-7 flex rounded-full border border-white/10 bg-white/5 p-1">
              {(['login', 'signup'] as Mode[]).map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleSwitch(m)}
                  className={`flex-1 rounded-full py-2 text-sm font-medium transition-all ${
                    mode === m
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m === 'login' ? 'Log in' : 'Sign up'}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium uppercase tracking-widest text-slate-400">Email</span>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-white/25 focus:ring-2 focus:ring-white/10"
                />
              </label>

              {mode === 'signup' && (
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium uppercase tracking-widest text-slate-400">Nickname</span>
                  <input
                    type="text"
                    autoComplete="username"
                    value={nickname}
                    onChange={e => setNickname(e.target.value)}
                    placeholder="your handle"
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-white/25 focus:ring-2 focus:ring-white/10"
                  />
                </label>
              )}

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium uppercase tracking-widest text-slate-400">Password</span>
                <input
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-white/25 focus:ring-2 focus:ring-white/10"
                />
              </label>

              {error && (
                <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-center text-xs text-red-300">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="group relative mt-1 h-11 w-full overflow-hidden rounded-full bg-white px-6 text-sm font-semibold text-slate-900 shadow-[0_20px_50px_rgba(15,23,42,0.14)] transition-transform hover:-translate-y-0.5 hover:bg-white disabled:opacity-60 disabled:hover:translate-y-0"
              >
                <span className="absolute -left-[12%] top-[-85%] h-48 w-32 rounded-full bg-[radial-gradient(circle,_rgba(255,38,156,1)_0%,_rgba(255,38,156,0)_72%)] opacity-80 transition-opacity group-hover:opacity-100" />
                <span className="absolute right-[-12%] top-[-35%] h-20 w-24 rounded-full bg-[radial-gradient(ellipse_at_center,_rgba(36,215,255,1)_0%,_rgba(36,215,255,0)_74%)] opacity-90 transition-opacity group-hover:opacity-100" />
                <span className="relative z-10">
                  {loading ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
                </span>
              </Button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}

export { AuthPage };
