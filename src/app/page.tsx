'use client';

import { useRouter } from 'next/navigation';

export default function HomePage() {
  const router = useRouter();

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 24,
      background: 'var(--bg-primary)',
    }}>
      <div style={{ textAlign: 'center' }}>
        <h1 style={{
          fontSize: 48,
          fontWeight: 900,
          color: 'var(--accent)',
          letterSpacing: -2,
          marginBottom: 8,
        }}>
          UIForge
        </h1>
        <p style={{
          fontSize: 18,
          color: 'var(--text-secondary)',
          maxWidth: 500,
          lineHeight: 1.6,
        }}>
          Visual UI builder for game developers.
          Design, link items, add AI notes, export real code.
        </p>
      </div>

      <button
        onClick={() => router.push('/editor')}
        style={{
          padding: '14px 40px',
          background: 'var(--accent)',
          border: 'none',
          borderRadius: 12,
          color: 'white',
          fontSize: 16,
          fontWeight: 700,
          cursor: 'pointer',
          transition: 'background 0.15s, transform 0.1s',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = 'var(--accent-hover)'; e.currentTarget.style.transform = 'scale(1.02)'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'var(--accent)'; e.currentTarget.style.transform = 'scale(1)'; }}
      >
        Open Editor
      </button>

      <div style={{ display: 'flex', gap: 32, marginTop: 24 }}>
        {[
          { icon: '🎮', label: 'Multi-Engine', desc: 'Unity, Godot, React' },
          { icon: '🤖', label: 'AI-Ready', desc: 'Notes export as context' },
          { icon: '📦', label: 'Smart Import', desc: 'Scan folders for assets' },
          { icon: '⚡', label: 'Real Code', desc: 'Not mockups, actual code' },
        ].map(f => (
          <div key={f.label} style={{ textAlign: 'center', maxWidth: 120 }}>
            <div style={{ fontSize: 28, marginBottom: 4 }}>{f.icon}</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>{f.label}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{f.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
