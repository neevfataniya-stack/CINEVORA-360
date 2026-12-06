import React, { useState } from 'react';
import { Building2, KeyRound, Shield, User as UserIcon } from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import { apiRequest } from '../lib/api';
import type { CityName, UserAccount } from '../core/types';

interface AuthPagesProps {
  mode: 'login' | 'register';
}

export const AuthPages: React.FC<AuthPagesProps> = ({ mode }) => {
  const { cities, selectedCity, adminSetupRequired, loginWithToken, navigate, showToast } =
    useCinevora();

  const [view, setView] = useState<'login' | 'register' | 'forgot' | 'claim_admin'>(mode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredCity, setPreferredCity] = useState<CityName>(selectedCity);
  const [adminNewPassword, setAdminNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  React.useEffect(() => {
    setView(mode);
    setErrMsg(null);
    setInfoMsg(null);
  }, [mode]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrMsg(null);
    try {
      const res = await apiRequest<{ token: string; user: UserAccount }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      await loginWithToken(res.token, res.user);
      showToast(`Welcome back, ${res.user.fullName}!`, 'success');
      if (res.user.role === 'super_admin') navigate('/admin');
      else if (res.user.role === 'theatre_manager') navigate('/manager');
      else navigate('/profile');
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrMsg(null);
    try {
      const res = await apiRequest<{ token: string; user: UserAccount }>('/api/auth/register', {
        method: 'POST',
        body: { email, password, fullName, phone, preferredCity },
      });
      await loginWithToken(res.token, res.user);
      showToast('Account created & verified! Welcome to CINEVORA 360.', 'success');
      navigate('/profile');
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDemoSession = async (role: 'customer' | 'theatre_manager') => {
    setBusy(true);
    setErrMsg(null);
    try {
      const res = await apiRequest<{ token: string; user: UserAccount }>('/api/auth/demo-session', {
        method: 'POST',
        body: { role },
      });
      await loginWithToken(res.token, res.user);
      showToast(`Signed in as Demo ${role === 'customer' ? 'Customer' : 'Theatre Manager'}.`, 'success');
      navigate(role === 'theatre_manager' ? '/manager' : '/profile');
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to start demo session.');
    } finally {
      setBusy(false);
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrMsg(null);
    try {
      const res = await apiRequest<{ token: string; user: UserAccount }>('/api/auth/claim-admin', {
        method: 'POST',
        body: { password: adminNewPassword },
      });
      await loginWithToken(res.token, res.user);
      showToast('Super Admin password claimed & signed in!', 'success');
      navigate('/admin');
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to claim Super Admin access.');
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrMsg(null);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: { email },
      });
      setInfoMsg(res.message);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to process request.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Main Auth Form Card */}
        <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#18181F] p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-2 border-b border-white/8 pb-4">
            <button
              type="button"
              onClick={() => {
                setView('login');
                setErrMsg(null);
              }}
              className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                view === 'login' ? 'bg-[#E50914] text-white' : 'text-white/65 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setView('register');
                setErrMsg(null);
              }}
              className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                view === 'register' ? 'bg-[#E50914] text-white' : 'text-white/65 hover:text-white'
              }`}
            >
              Create Account
            </button>
            {adminSetupRequired && (
              <button
                type="button"
                onClick={() => {
                  setView('claim_admin');
                  setErrMsg(null);
                }}
                className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                  view === 'claim_admin'
                    ? 'bg-[#F5C518] text-[#101014]'
                    : 'text-[#F5C518] hover:bg-white/5'
                }`}
              >
                First-Run Admin Setup
              </button>
            )}
          </div>

          {errMsg && (
            <p className="mb-4 rounded-lg border border-[#E50914]/40 bg-[#E50914]/10 px-3.5 py-2.5 text-xs text-[#FCA5A5]">
              {errMsg}
            </p>
          )}
          {infoMsg && (
            <p className="mb-4 rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/10 px-3.5 py-2.5 text-xs text-[#86EFAC]">
              {infoMsg}
            </p>
          )}

          {view === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-white">Welcome Back</h1>
                <p className="mt-1 text-xs text-white/60">
                  Sign in with your Customer, Theatre Manager, or Super Admin account.
                </p>
              </div>
              <div>
                <label htmlFor="login-email" className="mb-1 block text-xs text-white/70">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-lg border border-white/15 bg-[#101014] px-3.5 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="login-password" className="mb-1 block text-xs text-white/70">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="h-11 w-full rounded-lg border border-white/15 bg-[#101014] px-3.5 text-sm text-white"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setView('forgot')}
                  className="text-xs text-white/60 hover:text-white cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#E50914] py-3 text-sm font-bold text-white hover:bg-[#C80812] disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          )}

          {view === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-white">Create CINEVORA Account</h1>
                <p className="mt-1 text-xs text-white/60">
                  Passwords are salted and hashed with scrypt on the server.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-name" className="mb-1 block text-xs text-white/70">
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Priya Mehta"
                    className="h-11 w-full rounded-lg border border-white/15 bg-[#101014] px-3.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label htmlFor="reg-phone" className="mb-1 block text-xs text-white/70">
                    Mobile Number
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98250 00000"
                    className="h-11 w-full rounded-lg border border-white/15 bg-[#101014] px-3.5 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="reg-email" className="mb-1 block text-xs text-white/70">
                  Email Address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya@example.com"
                  className="h-11 w-full rounded-lg border border-white/15 bg-[#101014] px-3.5 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-password" className="mb-1 block text-xs text-white/70">
                    Password (min 6 chars)
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 w-full rounded-lg border border-white/15 bg-[#101014] px-3.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label htmlFor="reg-city" className="mb-1 block text-xs text-white/70">
                    Preferred City
                  </label>
                  <select
                    id="reg-city"
                    value={preferredCity}
                    onChange={(e) => setPreferredCity(e.target.value as CityName)}
                    className="h-11 w-full rounded-lg border border-white/15 bg-[#101014] px-3 text-sm text-white"
                  >
                    {cities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#E50914] py-3 text-sm font-bold text-white hover:bg-[#C80812] disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}

          {view === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4">
              <h1 className="font-display text-2xl font-bold text-white">Reset Password</h1>
              <p className="text-xs text-white/60">
                Enter your registered email address to request a password reset link.
              </p>
              <div>
                <label htmlFor="forgot-email" className="mb-1 block text-xs text-white/70">
                  Email Address
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 w-full rounded-lg border border-white/15 bg-[#101014] px-3.5 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#E50914] py-3 text-sm font-bold text-white cursor-pointer"
              >
                Send Reset Confirmation
              </button>
            </form>
          )}

          {view === 'claim_admin' && (
            <form onSubmit={handleClaimAdmin} className="space-y-4">
              <div className="flex items-center gap-2 text-[#F5C518]">
                <KeyRound className="h-5 w-5" />
                <h1 className="font-display text-2xl font-bold text-white">
                  First-Run Super Admin Setup
                </h1>
              </div>
              <p className="text-xs leading-relaxed text-white/65">
                No hardcoded admin password is used. Set a one-time Super Admin password below
                (min 8 characters) to lock and unlock the Super Admin Dashboard & Business Analytics
                as <span className="font-mono text-white">admin@cinevora.in</span>.
              </p>
              <div>
                <label htmlFor="claim-admin-pass" className="mb-1 block text-xs text-white/70">
                  Choose Super Admin Password
                </label>
                <input
                  id="claim-admin-pass"
                  type="password"
                  required
                  minLength={8}
                  value={adminNewPassword}
                  onChange={(e) => setAdminNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="h-11 w-full rounded-lg border border-white/15 bg-[#101014] px-3.5 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#F5C518] py-3 text-sm font-bold text-[#101014] hover:bg-[#E5B812] cursor-pointer"
              >
                {busy ? 'Configuring Admin...' : 'Claim Super Admin Access'}
              </button>
            </form>
          )}
        </div>

        {/* Right Panel: Demo Mode Role Portals */}
        <aside className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#18181F] p-6 space-y-5">
          <div>
            <p className="font-mono text-[11px] text-[#F5C518]">DEMO MODE PORTAL ACCESS</p>
            <h2 className="mt-1 font-display text-xl font-bold text-white">
              Role-Based Dashboards
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-white/65">
              Test all three roles without external OAuth credentials. Session tokens are kept in
              memory via Bearer headers.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDemoSession('customer')}
              className="flex w-full items-start gap-3 rounded-xl border border-white/10 bg-[#101014] p-4 text-left hover:border-[#22C55E] transition-colors cursor-pointer"
            >
              <UserIcon className="mt-0.5 h-5 w-5 text-[#22C55E] shrink-0" />
              <div>
                <p className="text-sm font-bold text-white">Demo Customer Sign-In</p>
                <p className="mt-0.5 text-xs text-white/60">
                  Aarav Patel (Surat) — includes a sample booking, wishlist, and QR ticket.
                </p>
              </div>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => handleDemoSession('theatre_manager')}
              className="flex w-full items-start gap-3 rounded-xl border border-white/10 bg-[#101014] p-4 text-left hover:border-[#F5C518] transition-colors cursor-pointer"
            >
              <Building2 className="mt-0.5 h-5 w-5 text-[#F5C518] shrink-0" />
              <div>
                <p className="text-sm font-bold text-white">Demo Theatre Manager Sign-In</p>
                <p className="mt-0.5 text-xs text-white/60">
                  Nikhil Desai — assigned to CINEVORA Flagship IMAX Vesu (screens, QR check-in, reports).
                </p>
              </div>
            </button>

            <div className="rounded-xl border border-white/10 bg-[#101014] p-4 space-y-2">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#E50914]" />
                <p className="text-sm font-bold text-white">Super Admin Access</p>
              </div>
              <p className="text-xs text-white/60">
                {adminSetupRequired
                  ? 'First-run setup is open. Click "First-Run Admin Setup" to claim your Super Admin password.'
                  : 'Sign in using admin@cinevora.in and your configured Super Admin password.'}
              </p>
              {adminSetupRequired && (
                <button
                  type="button"
                  onClick={() => setView('claim_admin')}
                  className="mt-1 rounded-lg bg-[#24242C] px-3 py-1.5 text-xs font-semibold text-[#F5C518] hover:bg-[#2F2F3A] cursor-pointer"
                >
                  Open First-Run Admin Setup
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
