import { signIn, sendReset } from '../actions';
import '../admin.css';
import { hasSupabase } from '@/lib/supabase/server';

export const metadata = { title: 'Staff login', robots: { index: false } };

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const sp = await searchParams;
  return (
    <div style={{ background: '#f6f6f3', minHeight: '100vh', padding: 20 }}>
      <div className="login-box">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo.svg" alt="Red Sea Institute" style={{ height: 52, marginBottom: 24 }} />
        <h1 style={{ fontSize: 26, marginBottom: 20 }}>Staff login</h1>
        {!hasSupabase() && <div className="note err">Supabase is not configured yet. See the README, section 3.</div>}
        {sp.error && <div className="note err">{sp.error}</div>}
        {sp.saved && <div className="note ok">{sp.saved}</div>}
        <form action={signIn} className="form">
          <div><label htmlFor="email">Email</label><input id="email" name="email" type="email" className="field" required autoComplete="username" /></div>
          <div><label htmlFor="password">Password</label><input id="password" name="password" type="password" className="field" required autoComplete="current-password" /></div>
          <button className="btn">Log in</button>
        </form>
        <details style={{ marginTop: 22 }}><summary style={{ cursor: 'pointer' }}>Forgot your password?</summary>
          <form action={sendReset} className="form" style={{ marginTop: 12 }}>
            <input name="email" type="email" className="field" placeholder="Your email" required />
            <button className="btn ghost sm">Email me a reset link</button>
          </form></details>
      </div>
    </div>
  );
}
