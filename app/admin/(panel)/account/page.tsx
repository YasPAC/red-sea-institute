import { changePassword } from '../../actions';

export const metadata = { title: 'My account' };
export default async function Account({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const sp = await searchParams;
  return (<><h1>My account</h1>{sp.error && <div className="note err">{sp.error}</div>}{sp.saved && <div className="note ok">{sp.saved}</div>}
    <form action={changePassword} className="panel form" style={{ maxWidth: 440 }}>
      <div><label htmlFor="password">New password (at least 10 characters)</label><input id="password" name="password" type="password" className="field" minLength={10} required autoComplete="new-password" /></div>
      <div><button className="btn">Change password</button></div></form></>);
}
