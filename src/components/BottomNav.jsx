import { NavLink, useLocation } from 'react-router-dom'
import { useState } from 'react'

const MAIN = [
  { to: '/dashboard',  icon: '◈',  label: 'Início' },
  { to: '/pdv',        icon: '🖥',  label: 'PDV' },
  { to: '/estoque',    icon: '📦',  label: 'Estoque' },
  { to: '/financeiro', icon: '📊',  label: 'Financeiro' },
]

const MORE = [
  { to: '/caixa',       icon: '💰', label: 'Caixa' },
  { to: '/servicos',    icon: '🔧', label: 'Serviços' },
  { to: '/nota-fiscal', icon: '🧾', label: 'Nota Fiscal' },
  { to: '/relatorios',  icon: '📈', label: 'Relatórios' },
  { to: '/suporte',     icon: '💬', label: 'Suporte' },
  { to: '/perfil',      icon: '⚙️', label: 'Config' },
]

export default function BottomNav() {
  const [showMore, setShowMore] = useState(false)
  const location = useLocation()
  const isMoreActive = MORE.some(m => location.pathname === m.to)

  return (
    <>
      {/* Drawer "Mais" */}
      {showMore && (
        <>
          <div onClick={() => setShowMore(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 55 }} />
          <div style={{
            position: 'fixed', bottom: 64, left: 0, right: 0, zIndex: 56,
            background: '#0d0d16', borderTop: '1px solid #1a1a2e',
            display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
            padding: '1rem',  gap: '0.5rem',
          }}>
            {MORE.map(({ to, icon, label }) => (
              <NavLink key={to} to={to} onClick={() => setShowMore(false)} style={({ isActive }) => ({
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                textDecoration: 'none', padding: '0.75rem 0.5rem', borderRadius: 12,
                background: isActive ? 'rgba(77,85,245,0.15)' : 'transparent',
                color: isActive ? '#818cf8' : '#9898b8',
              })}>
                <span style={{ fontSize: '1.5rem' }}>{icon}</span>
                <span style={{ fontSize: '0.65rem', fontWeight: 600 }}>{label}</span>
              </NavLink>
            ))}
          </div>
        </>
      )}

      <nav style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 60,
        background: '#0d0d16', borderTop: '1px solid #1a1a2e',
        display: 'flex', alignItems: 'center',
        height: 64, paddingBottom: 'env(safe-area-inset-bottom)',
      }}>
        {MAIN.map(({ to, icon, label }) => (
          <NavLink key={to} to={to} style={({ isActive }) => ({
            flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 2, textDecoration: 'none', padding: '0.25rem 0',
            color: isActive ? '#818cf8' : '#4a4a6a',
            transition: 'color 0.15s'
          })}>
            <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>{icon}</span>
            <span style={{ fontSize: '0.6rem', fontWeight: 600, letterSpacing: '0.04em' }}>{label}</span>
          </NavLink>
        ))}

        {/* Botão Mais */}
        <button onClick={() => setShowMore(v => !v)} style={{
          flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          gap: 2, background: 'none', border: 'none', cursor: 'pointer',
          color: showMore || isMoreActive ? '#818cf8' : '#4a4a6a',
          transition: 'color 0.15s', padding: '0.25rem 0',
          fontFamily: 'Sora,sans-serif'
        }}>
          <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>{showMore ? '✕' : '•••'}</span>
          <span style={{ fontSize: '0.6rem', fontWeight: 600, letterSpacing: '0.04em' }}>Mais</span>
        </button>
      </nav>
    </>
  )
}
