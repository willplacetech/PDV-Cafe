// Modo demonstração: quando VITE_DEMO_MODE=true, nenhuma chamada sai para o
// servidor. As respostas são geradas localmente com dados fictícios de
// demonstração, guardados apenas nesta aba (sessionStorage).
export const isDemoMode = String(import.meta.env?.VITE_DEMO_MODE || '').trim().toLowerCase() === 'true';

export const DEMO_USER = { id: 'demo', _id: 'demo', username: 'demo', role: 'admin', tenantId: 'demo' };

const STORAGE_KEY = 'pdv_demo_estado_v1';

const hoje = () => new Date().toISOString();

const estadoInicial = () => ({
  produtos: [
    { _id: 'demo-prod-1', nome: 'Prato executivo (demonstração)', categoria: 'Pratos', codigo: '001', preco: 32.9, custo: 14.5, estoque: 40, tipo: 'produto' },
    { _id: 'demo-prod-2', nome: 'Hambúrguer da casa (demonstração)', categoria: 'Lanches', codigo: '002', preco: 28.9, custo: 12.0, estoque: 35, tipo: 'produto' },
    { _id: 'demo-prod-3', nome: 'Suco natural 500ml (demonstração)', categoria: 'Bebidas', codigo: '003', preco: 12.0, custo: 4.5, estoque: 60, tipo: 'produto' },
    { _id: 'demo-prod-4', nome: 'Refrigerante lata (demonstração)', categoria: 'Bebidas', codigo: '004', preco: 7.0, custo: 3.2, estoque: 80, tipo: 'produto' },
    { _id: 'demo-prod-5', nome: 'Sobremesa do dia (demonstração)', categoria: 'Sobremesas', codigo: '005', preco: 14.9, custo: 5.0, estoque: 20, tipo: 'produto' },
  ],
  comandas: [
    {
      _id: 'demo-comanda-1', numero: '1', mesa: 1, status: 'aberta', clienteNome: 'Cliente demonstração',
      itens: [{ _id: 'demo-item-1', produto: 'demo-prod-1', nome: 'Prato executivo (demonstração)', quantidade: 2, precoUnitario: 32.9 }],
      total: 65.8, createdAt: hoje(),
    },
    {
      _id: 'demo-comanda-2', numero: '2', mesa: 2, status: 'fechada', clienteNome: 'Cliente demonstração',
      itens: [{ _id: 'demo-item-2', produto: 'demo-prod-2', nome: 'Hambúrguer da casa (demonstração)', quantidade: 1, precoUnitario: 28.9 }],
      total: 28.9, formaPagamento: 'pix', createdAt: hoje(),
    },
  ],
  clientes: [
    { _id: 'demo-cliente-1', nome: 'Cliente demonstração', telefone: '' },
  ],
  mesas: [1, 2, 3, 4, 5, 6].map((numero) => ({ _id: `demo-mesa-${numero}`, numero, status: numero <= 2 ? 'ocupada' : 'livre' })),
});

let estado = null;
const carregarEstado = () => {
  if (estado) return estado;
  try {
    const salvo = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
    estado = salvo && Array.isArray(salvo.produtos) ? salvo : estadoInicial();
  } catch {
    estado = estadoInicial();
  }
  return estado;
};
const salvarEstado = () => {
  try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(estado)); } catch { /* aba sem storage */ }
};

const resposta = (config, data, status = 200) => ({
  data, status, statusText: 'OK', headers: {}, config,
});

const dashboardDemo = () => {
  const { comandas, produtos } = carregarEstado();
  const fechadas = comandas.filter((c) => c.status === 'fechada');
  const total = fechadas.reduce((soma, c) => soma + Number(c.total || 0), 0);
  const itens = fechadas.reduce((soma, c) => soma + (c.itens || []).reduce((s, i) => s + Number(i.quantidade || 0), 0), 0);
  const resumo = {
    pedidos: fechadas.length, vendas: fechadas.length, itens, total,
    recebido: total, pendente: 0,
    ticketMedio: fechadas.length ? total / fechadas.length : 0,
    status: { fechada: fechadas.length },
    pagamentos: total ? [{ tipo: 'pix', total }] : [],
    produtos: produtos.slice(0, 3).map((p) => ({ nome: p.nome, quantidade: 1, total: p.preco })),
    clientes: 1,
    vendasPorDia: [{ dia: new Date().toLocaleDateString('pt-BR'), total }],
    periodo: 'Demonstração',
  };
  return {
    vendasHoje: { pedidos: fechadas.length, itens, total, recebido: total, pendente: 0 },
    pedidosHoje: fechadas,
    relatorioMes: resumo,
    relatorioClientes: { periodo: 'Demonstração', totalCadastrados: 1, clientesComCompra: 1, totalVendido: total, totalRecebido: total, totalPendente: 0, clientes: [{ nome: 'Cliente demonstração', telefone: '' }] },
    insights: {},
    taxasCartao: {},
  };
};

const LISTAS = ['/products', '/comandas', '/customers', '/mesas', '/orders', '/reservas', '/compras', '/despesas', '/auditoria', '/auth/users', '/entregas/pedidos', '/entregas/entregadores', '/production/recipes', '/production/stock', '/production/movements', '/estoque/baixo', '/products/sem-custo', '/products/reajuste-recomendado', '/products/mais-vendidos', '/comandas/cozinha', '/comandas/a-receber', '/reservas/agenda', '/publico/delivery/catalogo'];

export function demoAdapter(config) {
  const metodo = String(config.method || 'get').toLowerCase();
  const caminho = String(config.url || '').split('?')[0];
  const dados = carregarEstado();
  let corpo = {};
  try { corpo = typeof config.data === 'string' ? JSON.parse(config.data || '{}') : (config.data || {}); } catch { corpo = {}; }

  if (metodo === 'get') {
    if (caminho === '/dashboard') return Promise.resolve(resposta(config, dashboardDemo()));
    if (caminho === '/dashboard/comparar-vendas') return Promise.resolve(resposta(config, { periodoA: { total: 0, pedidos: 0 }, periodoB: { total: 0, pedidos: 0 } }));
    if (caminho.startsWith('/products')) return Promise.resolve(resposta(config, dados.produtos));
    if (caminho === '/comandas') {
      const abertas = String(config.url).includes('status=aberta');
      return Promise.resolve(resposta(config, abertas ? dados.comandas.filter((c) => c.status === 'aberta') : dados.comandas));
    }
    if (caminho.startsWith('/customers')) return Promise.resolve(resposta(config, dados.clientes));
    if (caminho === '/mesas') return Promise.resolve(resposta(config, dados.mesas));
    if (caminho === '/entregas/estatisticas') return Promise.resolve(resposta(config, { prontos: 0, despachados: 0, pendentes: 0 }));
    if (caminho === '/configuracoes') return Promise.resolve(resposta(config, { exigirAutorizacaoGerente: false, bloqueadoPorSuporte: false }));
    if (caminho === '/configuracoes/branding') return Promise.resolve(resposta(config, {}));
    if (caminho === '/payment-settings') {
      return Promise.resolve(resposta(config, {
        formasPagamento: [
          { value: 'dinheiro', label: 'Dinheiro', taxaPercentual: 0 },
          { value: 'pix', label: 'Pix', taxaPercentual: 0 },
          { value: 'cartao_credito', label: 'Cartão de crédito', taxaPercentual: 0 },
          { value: 'cartao_debito', label: 'Cartão de débito', taxaPercentual: 0 },
        ],
      }));
    }
    if (caminho === '/production/dashboard') return Promise.resolve(resposta(config, { receitasPossiveis: [], baixoEstoque: [] }));
    if (LISTAS.some((prefixo) => caminho.startsWith(prefixo))) return Promise.resolve(resposta(config, []));
    return Promise.resolve(resposta(config, {}));
  }

  // Escritas na demo: aplicadas só no estado local desta aba.
  if (caminho === '/auth/login') return Promise.resolve(resposta(config, { user: DEMO_USER, token: 'demo' }));
  if (caminho === '/comandas' && metodo === 'post') {
    const nova = { _id: `demo-comanda-${Date.now()}`, numero: String(dados.comandas.length + 1), status: 'aberta', itens: [], total: 0, createdAt: hoje(), ...corpo };
    dados.comandas = [...dados.comandas, nova];
    salvarEstado();
    return Promise.resolve(resposta(config, nova, 201));
  }
  const itemMatch = caminho.match(/^\/comandas\/([^/]+)\/itens(?:\/([^/]+))?$/);
  if (itemMatch) {
    const comanda = dados.comandas.find((c) => c._id === itemMatch[1]);
    if (comanda) {
      comanda.itens = comanda.itens || [];
      if (metodo === 'post') comanda.itens.push({ _id: `demo-item-${Date.now()}`, quantidade: 1, ...corpo });
      if (metodo === 'delete') comanda.itens = comanda.itens.filter((i) => i._id !== itemMatch[2]);
      if (metodo === 'patch') comanda.itens = comanda.itens.map((i) => (i._id === itemMatch[2] ? { ...i, ...corpo } : i));
      comanda.total = comanda.itens.reduce((soma, i) => soma + Number(i.quantidade || 0) * Number(i.precoUnitario || i.preco || 0), 0);
      salvarEstado();
      return Promise.resolve(resposta(config, comanda));
    }
  }
  const comandaMatch = caminho.match(/^\/comandas\/([^/]+)/);
  if (comandaMatch) {
    const comanda = dados.comandas.find((c) => c._id === comandaMatch[1]);
    if (comanda) {
      Object.assign(comanda, corpo);
      salvarEstado();
      return Promise.resolve(resposta(config, comanda));
    }
  }
  if (caminho === '/configuracoes/autorizacao-gerente') {
    return Promise.resolve(resposta(config, { exigirAutorizacaoGerente: corpo.valor !== false }));
  }
  return Promise.resolve(resposta(config, { ...corpo, _id: corpo._id || `demo-${Date.now()}`, msg: 'Demonstração: alteração salva apenas nesta aba.' }));
}
