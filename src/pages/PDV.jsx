import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useEmpresa } from '../hooks/useEmpresa'
import { useDevice } from '../hooks/useDevice'

export default function PDV() {
  const empresaId = useEmpresa()
  const { isMobile } = useDevice()
  const [produtos, setProdutos] = useState([])
  const [busca, setBusca] = useState('')
  const [carrinho, setCarrinho] = useState([])
  const [desconto, setDesconto] = useState(0)
  const [pagamento, setPagamento] = useState('dinheiro')
  const [sucesso, setSucesso] = useState(false)
  const [showCarrinho, setShowCarrinho] = useState(false)

  useEffect(() => {
    if (!empresaId) return
    supabase.from('produtos').select('*').eq('empresa_id', empresaId).gt('estoque', 0).then(({ data }) => setProdutos(data || []))
  }, [empresaId])

  const filtrados = produtos.filter(p =>
    p.nome?.toLowerCase().includes(busca.toLowerCase()) || p.codigo?.includes(busca)
  )

  function addCarrinho(produto) {
    setCarrinho(c => {
      const exist = c.find(i => i.id === produto.id)
      if (exist) return c.map(i => i.id === produto.id ? { ...i, qty: i.qty + 1 } : i)
      return [...c, { ...produto, qty: 1 }]
    })
    if (isMobile) setShowCarrinho(true)
  }

  function removeItem(id) { setCarrinho(c => c.filter(i => i.id !== id)) }
  function setQty(id, qty) {
    if (qty <= 0) return removeItem(id)
    setCarrinho(c => c.map(i => i.id === id ? { ...i, qty } : i))
  }

  const subtotal = carrinho.reduce((acc, i) => acc + (i.preco * i.qty), 0)
  const total = Math.max(0, subtotal - desconto)
  const qtdItens = carrinho.reduce((a, i) => a + i.qty, 0)

  async function finalizarVenda() {
    if (carrinho.length === 0) return
    await supabase.from('vendas').insert({ empresa_id: empresaId, itens: carrinho, subtotal, desconto, total, pagamento })
    // Decrementar estoque
    for (const item of carrinho) {
      await supabase.from('produtos').update({ estoque: (item.estoque || 0) - item.qty }).eq('id', item.id)
    }
    setSucesso(true)
    setCarrinho([])
    setDesconto(0)
    setShowCarrinho(false)
    setTimeout(() => setSucesso(false), 3000)
    // Recarregar produtos
    supabase.from('produtos').select('*').eq('empresa_id', empresaId).gt('estoque', 0).then(({ data }) => setProdutos(data || []))
  }

  const fmt = v => 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })

  const CarrinhoContent = () => (
    <>
      {sucesso && (
        <div style={{ margin: '0 0 1rem', padding: '0.75rem', borderRadius: 8, background: 'rgba(74,222,128,0.1)', border: '1px solid rgba(74,222,128,0.3)', color: '#4ade80', fontSize: '0.85rem', textAlign: 'center' }}>
          ✅ Venda finalizada!
        </div>
      )}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0.75rem 1rem' }}>
        {carrinho.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#4a4a6a', paddingTop: '2rem', fontSize: '0.85rem' }}>
            <div style={{ fontSize: '2rem', marginBottom: 8 }}>🛒</div>
            Adicione produtos ao carrinho
          </div>
        ) : carrinho.map(item => (
          <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: '0.75rem', padding: '0.75rem', background: '#0a0a0f', borderRadius: 10 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#e8e8f0' }}>{item.nome}</div>
              <div style={{ fontSize: '0.75rem', color: '#6666a0' }}>{fmt(item.preco)}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button onClick={() => setQty(item.id, item.qty - 1)} style={{ width: 28, height: 28, borderRadius: 6, background: '#1a1a26', border: '1px solid #22223a', color: '#e8e8f0', cursor: 'pointer', fontFamily: 'Sora,sans-serif', fontSize: '1rem' }}>−</button>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#e8e8f0', minWidth: 20, textAlign: 'center' }}>{item.qty}</span>
              <button onClick={() => setQty(item.id, item.qty + 1)} style={{ width: 28, height: 28, borderRadius: 6, background: '#1a1a26', border: '1px solid #22223a', color: '#e8e8f0', cursor: 'pointer', fontFamily: 'Sora,sans-serif', fontSize: '1rem' }}>+</button>
            </div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#818cf8', minWidth: 70, textAlign: 'right' }}>{fmt(item.preco * item.qty)}</div>
            <button onClick={() => removeItem(item.id)} style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', fontSize: '1rem' }}>✕</button>
          </div>
        ))}
      </div>
      <div style={{ padding: '1rem', borderTop: '1px solid #1a1a2e' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.8rem', color: '#6666a0' }}>
          <span>Subtotal</span><span>{fmt(subtotal)}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span style={{ fontSize: '0.8rem', color: '#6666a0', whiteSpace: 'nowrap' }}>Desconto R$</span>
          <input type="number" className="input" value={desconto} min={0} max={subtotal} onChange={e => setDesconto(Number(e.target.value))} style={{ flex: 1, padding: '0.35rem 0.6rem', fontSize: '0.8rem' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontSize: '1.1rem', fontWeight: 800, color: '#e8e8f0' }}>
          <span>Total</span><span style={{ color: '#4ade80' }}>{fmt(total)}</span>
        </div>
        <select className="input" value={pagamento} onChange={e => setPagamento(e.target.value)} style={{ marginBottom: 12 }}>
          <option value="dinheiro">💵 Dinheiro</option>
          <option value="cartao_credito">💳 Crédito</option>
          <option value="cartao_debito">💳 Débito</option>
          <option value="pix">⚡ PIX</option>
        </select>
        <button className="btn-primary" onClick={finalizarVenda} style={{ width: '100%', padding: '0.75rem', fontSize: '0.95rem' }}>
          ✅ Finalizar Venda
        </button>
      </div>
    </>
  )

  return (
    <div className="animate-fade">
      <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#e8e8f0', letterSpacing: '-0.03em' }}>PDV</h1>
          <p style={{ color: '#6666a0', fontSize: '0.85rem', marginTop: 2 }}>Ponto de Venda</p>
        </div>
        {isMobile && qtdItens > 0 && (
          <button onClick={() => setShowCarrinho(true)} style={{
            background: '#4d55f5', border: 'none', borderRadius: 10, padding: '0.6rem 1rem',
            color: 'white', fontFamily: 'Sora,sans-serif', fontWeight: 700, fontSize: '0.85rem',
            cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8,
            boxShadow: '0 0 20px rgba(77,85,245,0.4)'
          }}>
            🛒 {qtdItens} · {fmt(total)}
          </button>
        )}
      </div>

      <input className="input" placeholder="🔍  Buscar produto ou código..." value={busca}
        onChange={e => setBusca(e.target.value)} style={{ marginBottom: '1rem' }} />

      {/* Layout: desktop = lado a lado | mobile = só produtos */}
      <div style={{ display: 'flex', gap: '1.5rem', height: isMobile ? 'auto' : 'calc(100vh - 12rem)' }}>
        {/* Produtos */}
        <div style={{ flex: 1, overflowY: isMobile ? 'unset' : 'auto' }}>
          {filtrados.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#4a4a6a', paddingTop: '3rem' }}>
              <div style={{ fontSize: '2rem', marginBottom: 8 }}>📦</div>
              <div style={{ fontSize: '0.85rem' }}>{produtos.length === 0 ? 'Cadastre produtos no Estoque primeiro' : 'Nenhum resultado'}</div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.75rem' }}>
              {filtrados.map(p => (
                <button key={p.id} onClick={() => addCarrinho(p)} style={{
                  background: '#111118', border: '1px solid #22223a', borderRadius: 12,
                  padding: '1rem', cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s',
                  fontFamily: 'Sora,sans-serif'
                }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = '#4d55f5'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = '#22223a'}>
                  <div style={{ fontSize: '1.5rem', marginBottom: 8 }}>📦</div>
                  <div style={{ fontWeight: 600, fontSize: '0.8rem', color: '#e8e8f0', marginBottom: 4 }}>{p.nome}</div>
                  <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#818cf8' }}>R$ {Number(p.preco).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                  <div style={{ fontSize: '0.7rem', color: p.estoque > 5 ? '#4ade80' : '#facc15', marginTop: 4 }}>
                    Estoque: {p.estoque}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Carrinho desktop */}
        {!isMobile && (
          <div style={{ width: 320, background: '#111118', border: '1px solid #22223a', borderRadius: 16, display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0 }}>
            <div style={{ padding: '1.25rem', borderBottom: '1px solid #1a1a2e' }}>
              <h2 style={{ fontWeight: 700, color: '#e8e8f0', fontSize: '1rem' }}>Carrinho {qtdItens > 0 && <span style={{ color: '#818cf8' }}>({qtdItens})</span>}</h2>
            </div>
            <CarrinhoContent />
          </div>
        )}
      </div>

      {/* Carrinho mobile — bottom sheet */}
      {isMobile && showCarrinho && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 100, display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ width: '100%', background: '#111118', borderRadius: '18px 18px 0 0', border: '1px solid #22223a', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #1a1a2e', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontWeight: 700, color: '#e8e8f0', fontSize: '1rem' }}>Carrinho {qtdItens > 0 && <span style={{ color: '#818cf8' }}>({qtdItens})</span>}</h2>
              <button onClick={() => setShowCarrinho(false)} style={{ background: 'none', border: 'none', color: '#6666a0', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
            </div>
            <CarrinhoContent />
          </div>
        </div>
      )}
    </div>
  )
}
