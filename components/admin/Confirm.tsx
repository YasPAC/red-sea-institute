'use client';
export default function ConfirmButton({ children, message, className = 'btn danger sm' }: { children: React.ReactNode; message: string; className?: string }) {
  return <button className={className} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>{children}</button>;
}
