import Link from 'next/link';
export default function NotFound() {
  return (<div className="wrap" style={{ padding: '120px 40px', textAlign: 'center' }}>
    <div className="tag">404</div><h1 className="h1" style={{ margin: '14px 0 24px' }}>Page not found</h1>
    <Link className="btn" href="/">Back to home</Link></div>);
}
