import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useEmpresa } from '../hooks/useEmpresa'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

function KPI({ label, value, sub, color }) {
  return (
    <div className="card animate-fade" style={{ position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: 0, right: 0, width: 80, height: 80, background: `radial-gradient(circle at top right, ${color}20, transparent)`, borderRadius: '0 14px 0 80px' }} />
      <p style={{ fontSize: '0.7rem', color: '#6666a0', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>{label}</p>
      <p style={{ fontSize: '1.6rem', fontWeight: 800, color: '#e8e8f0', letterSpacing: '-0.03em', lineHeight: 1 }}>{value}</p>
      {sub && <p style={{ fontSize: '0.75rem', color: '#4a4a6a', marginTop: 6 }}>{sub}</p>}
    </div>
  )
}

export default function Dashboard() {
  const empresaId = useEmpresa()
  const [kpis, setKpis] = useState({ receita: 0, despesa: 0, lucro: 0, vendas: 0 })
  const [chartData, setChartData] = useState([])
  const [alertas, setAlertas] = useState({ estoqueByaixo: 0, contasVencendo: 0 })

  useEffect(() => { if (empresaId) load() }, [empresaId])

  async function load() {
    const inicioMes = new Date(); inicioMes.setDate(1); inicioMes.setHours(0,0,0,0)
    const hoje = new Date().toISOString().split('T')[0]

    const [{ data: vendas }, { data: financeiro }, { data: produtos }, { data: vencidas }] = await Promise.all([
      supabase.from('vendas').select('total, created_at').eq('empresa_id', empresaId).gte('created_at', inicioMes.toISOString()),
      supabase.from('financeiro').select('tipo, valor, status, created_at').eq('empresa_id', empresaId).gte('created_at', inicioMes.toISOString()),
      supabase.from('produtos').select('estoque, estoque_minimo').eq('empresa_id', empresaId),
      supabase.from('financeiro').select('id').eq('empresa_id', empresaId).eq('status','pendente').lte('vencimento', hoje),
    ])

    const receita = (financeiro||[]).filter(f=>f.tipo==='receita'&&f.status==='pago').reduce((a,f)=>a+f.valor,0)
    const despesa = (financeiro||[]).filter(f=>f.tipo==='despesa'&&f.status==='pago').reduce((a,f)=>a+f.valor,0)
    const estoqueByaixo = (produtos||[]).filter(p=>(p.estoque||0)<=(p.estoque_minimo||5)).length

    // Chart últimos 7 dias
    const dias = {}
    for (let i=6; i>=0; i--) {
      const d = new Date(); d.setDate(d.getDate()-i)
      const key = d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})
      dias[key] = { dia: key, receita: 0, despesa: 0 }
    }
    ;(vendas||[]).forEach(v => {
      const key = new Date(v.created_at).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})
      if (dias[key]) dias[key].receita += v.total||0
    })

    setKpis({ receita, despesa, lucro: receita-despesa, vendas: (vendas||[]).length })
    setChartData(Object.values(dias))
    setAlertas({ estoqueByaixo, contasVencendo: (vencidas||[]).length })
  }

  const fmt = v => 'R$ ' + Number(v||0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })

  return (
    <div className="animate-fade">
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.03em', color: '#e8e8f0' }}>Dashboard</h1>
        <p style={{ color: '#6666a0', fontSize: '0.85rem', marginTop: 4 }}>Visão geral do mês atual</p>
      </div>

      {/* Alertas */}
      {(alertas.estoqueByaixo > 0 || alertas.contasVencendo > 0) && (
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
          {alertas.estoqueByaixo > 0 && (
            <Link to="/estoque" style={{ textDecoration: 'none' }}>
              <div style={{ padding: '0.6rem 1rem', borderRadius: 10, background: 'rgba(250,204,21,0.08)', border: '1px solid rgba(250,204,21,0.25)', color: '#facc15', fontSize: '0.8rem', fontWeight: 600 }}>
                ⚠️ {alertas.estoqueByaixo} produto(s) com estoque baixo
              </div>
            </Link>
          )}
          {alertas.contasVencendo > 0 && (
            <Link to="/financeiro" style={{ textDecoration: 'none' }}>
              <div style={{ padding: '0.6rem 1rem', borderRadius: 10, background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.25)', color: '#f87171', fontSize: '0.8rem', fontWeight: 600 }}>
                🔴 {alertas.contasVencendo} conta(s) vencida(s)
              </div>
            </Link>
          )}
        </div>
      )}

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <KPI label="Receita (mês)" value={fmt(kpis.receita)} sub="Receitas pagas" color="#4d55f5" />
        <KPI label="Despesas"      value={fmt(kpis.despesa)} sub="Despesas pagas" color="#f87171" />
        <KPI label="Lucro Líquido" value={fmt(kpis.lucro)}   sub={kpis.receita > 0 ? `Margem: ${((kpis.lucro/kpis.receita)*100).toFixed(1)}%` : '—'} color="#4ade80" />
        <KPI label="Vendas PDV"    value={kpis.vendas}        sub="Este mês" color="#facc15" />
      </div>

      {/* Chart */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h2 style={{ fontWeight: 700, fontSize: '1rem', color: '#e8e8f0' }}>Receita × Despesas</h2>
            <p style={{ fontSize: '0.75rem', color: '#6666a0', marginTop: 2 }}>Últimos 7 dias</p>
          </div>
          <div style={{ display: 'flex', gap: 16, fontSize: '0.75rem' }}>
            <span style={{ color: '#818cf8' }}>● Receita</span>
            <span style={{ color: '#f87171' }}>● Despesas</span>
          </div>
        </div>
        {chartData.every(d => d.receita === 0 && d.despesa === 0) ? (
          <div style={{ textAlign: 'center', padding: '2.5rem', color: '#4a4a6a' }}>
            <div style={{ fontSize: '2rem', marginBottom: 8 }}>📊</div>
            <div style={{ fontSize: '0.85rem' }}>Sem vendas nos últimos 7 dias</div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="gRec" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4d55f5" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#4d55f5" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gDesp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f87171" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="dia" tick={{ fill: '#6666a0', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#6666a0', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => 'R$'+(v/1000).toFixed(1)+'k'} />
              <Tooltip contentStyle={{ background: '#111118', border: '1px solid #22223a', borderRadius: 8 }} labelStyle={{ color: '#e8e8f0' }} itemStyle={{ color: '#e8e8f0' }} formatter={v => fmt(v)} />
              <Area type="monotone" dataKey="receita" stroke="#4d55f5" strokeWidth={2} fill="url(#gRec)" />
              <Area type="monotone" dataKey="despesa" stroke="#f87171" strokeWidth={2} fill="url(#gDesp)" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Quick Actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '1rem' }}>
        {[
          { icon: '🖥', label: 'Nova Venda',  desc: 'Abrir PDV',        to: '/pdv' },
          { icon: '📦', label: 'Estoque',     desc: 'Ver produtos',     to: '/estoque' },
          { icon: '🔧', label: 'Nova OS',     desc: 'Ordem de serviço', to: '/servicos' },
          { icon: '🧾', label: 'Emitir NF',   desc: 'Nota fiscal',      to: '/nota-fiscal' },
        ].map(({ icon, label, desc, to }) => (
          <Link key={to} to={to} style={{ textDecoration: 'none' }}>
            <div className="card" style={{ cursor: 'pointer', textAlign: 'center' }}>
              <div style={{ fontSize: '1.75rem', marginBottom: 8 }}>{icon}</div>
              <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#e8e8f0' }}>{label}</div>
              <div style={{ fontSize: '0.75rem', color: '#6666a0', marginTop: 2 }}>{desc}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
