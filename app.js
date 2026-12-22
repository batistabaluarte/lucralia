'use strict';
const $ = id => document.getElementById(id);
const BRL = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const PCT = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%';
const val = id => $(id).value;
const setVal = (id, v) => { $(id).value = (v === undefined || v === null || v === '') ? '' : v; };

/* ---------- navegação ---------- */
document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('nav button').forEach(x => x.classList.toggle('ativo', x === b));
  document.querySelectorAll('.tela').forEach(t => t.classList.toggle('ativa', t.id === 'tela-' + b.dataset.tela));
  window.scrollTo({ top: 0 });
  if (b.dataset.tela === 'produtos') renderProdutos();
}));
function irPara(tela) { document.querySelector(`nav button[data-tela="${tela}"]`).click(); }

/* ---------- precificar por nicho / profissão ---------- */
const F = (id, rotulo, ajuda) => ({ id, rotulo, ajuda });
const TAXAS_GERAIS = [
  F('taxaCartao', 'Taxa do cartão (%)', 'Veja na sua maquininha. Pix costuma ser 0.'),
  F('taxaMarketplace', 'Taxa de marketplace / app (%)', 'iFood, Shopee, Mercado Livre… se usar.'),
  F('impostos', 'Impostos (%)', 'MEI costuma ser valor fixo; se for o seu caso, some nos custos fixos.')
];
const MARGEM = F('margem', 'Margem de lucro desejada (% do preço de venda)',
  '30% de margem quer dizer: de cada R$ 100 vendidos, R$ 30 são lucro limpo.');
const FIXOS = (qtdId, qtdRotulo) => [
  F('custosFixosMes', 'Custos fixos do mês (R$)', 'Aluguel, luz, internet… tudo que você paga todo mês, vendendo ou não.'),
  F(qtdId, qtdRotulo, 'Divide os custos fixos entre cada venda ou trabalho.')
];

const NICHOS = {
  palestrante: { emoji: '🎤', nome: 'Palestrante', unidade: 'por palestra',
    desc: 'Para quem vende palestra, aula ou treinamento: seu tempo de palco e de preparo valem dinheiro, e deslocamento e hospedagem entram na conta.',
    campos: [
      F('horasPalestra', 'Horas de palestra', 'Tempo no palco, em horas. Ex.: 2'),
      F('horasPreparo', 'Horas de preparo e estudo', 'Tempo montando e ensaiando a palestra.'),
      F('valorHora', 'Quanto vale sua hora (R$)', 'Quanto você quer ganhar por hora trabalhada.'),
      F('deslocamento', 'Deslocamento (R$)', 'Passagem, combustível, pedágio, táxi… ida e volta.'),
      F('hospedagemAlimentacao', 'Hospedagem e alimentação (R$)', 'Hotel e refeições da viagem, se saírem do seu bolso.'),
      F('material', 'Material / apostila (R$)', 'Impressão, brindes, certificados…'),
      ...FIXOS('palestrasMes', 'Palestras por mês (estimativa)'),
      F('impostos', 'Impostos (%)', 'Nota fiscal, Simples, carnê-leão… conforme o seu caso.'),
      F('taxaCartao', 'Taxa de cartão / plataforma (%)', 'Se receber por cartão ou plataforma de eventos.'),
      MARGEM,
      F('cacheAtual', 'Cachê que você cobra hoje (R$) — opcional', 'Preencha para ver quanto sobra de verdade nesse valor.')
    ],
    exemplo: { nome: 'Palestra motivacional (exemplo)', horasPalestra: 2, horasPreparo: 4, valorHora: 150, deslocamento: 200, hospedagemAlimentacao: 300, material: 50, custosFixosMes: 1000, palestrasMes: 5, impostos: 6, taxaCartao: 0, margem: 30, cacheAtual: 2000 } },
  motorista: { emoji: '🚗', nome: 'Motorista particular', unidade: 'por corrida',
    desc: 'Para motorista particular ou de aplicativo: combustível, desgaste do carro e seu tempo em cada corrida, com o preço por km no resultado.',
    campos: [
      F('km', 'Km da corrida', 'Distância total, incluindo ir buscar o passageiro.'),
      F('consumoKmL', 'Consumo do carro (km por litro)', 'Ex.: carro que faz 10 km com 1 litro, coloque 10.'),
      F('precoCombustivel', 'Preço do combustível (R$ por litro)', 'Preço na bomba.'),
      F('manutencaoKm', 'Manutenção e pneus por km (R$)', 'Revisão, óleo, pneus e desgaste. Uma estimativa comum: R$ 0,40 a R$ 0,70 por km.'),
      F('tempoMin', 'Tempo da corrida (minutos)', 'Do início ao fim, contando espera no trânsito.'),
      F('valorHora', 'Quanto vale sua hora (R$)', 'Quanto você quer ganhar por hora ao volante.'),
      ...FIXOS('corridasMes', 'Corridas por mês (estimativa)'),
      F('taxaApp', 'Taxa do aplicativo (%)', 'Quanto a plataforma fica de cada corrida. Corrida particular direta: 0.'),
      F('impostos', 'Impostos (%)', 'Se emitir nota ou recolher sobre o valor.'),
      MARGEM
    ],
    exemplo: { nome: 'Corrida aeroporto (exemplo)', km: 20, consumoKmL: 10, precoCombustivel: 6, manutencaoKm: 0.5, tempoMin: 60, valorHora: 30, custosFixosMes: 600, corridasMes: 100, taxaApp: 20, impostos: 0, margem: 30 } },
  entregador: { emoji: '🛵', nome: 'Entregador particular', unidade: 'por entrega',
    desc: 'Para entregador de moto, carro ou bike: combustível, desgaste do veículo e seu tempo em cada entrega, com preço por entrega e por km.',
    campos: [
      F('km', 'Km da entrega', 'Distância total, ida e volta se voltar vazio.'),
      F('consumoKmL', 'Consumo do veículo (km por litro)', 'Moto costuma fazer 30 a 45 km por litro. Bike: deixe o combustível zerado.'),
      F('precoCombustivel', 'Preço do combustível (R$ por litro)', 'Preço na bomba. Bike: 0.'),
      F('manutencaoKm', 'Manutenção por km (R$)', 'Pneus, relação, freios e desgaste. Moto: algo como R$ 0,20 a R$ 0,40 por km.'),
      F('tempoMin', 'Tempo da entrega (minutos)', 'Coleta, trajeto e espera no cliente.'),
      F('valorHora', 'Quanto vale sua hora (R$)', 'Quanto você quer ganhar por hora trabalhando.'),
      ...FIXOS('corridasMes', 'Entregas por mês (estimativa)'),
      F('taxaApp', 'Taxa do aplicativo (%)', 'Quanto a plataforma fica de cada entrega. Entrega particular direta: 0.'),
      F('impostos', 'Impostos (%)', 'Se emitir nota ou recolher sobre o valor.'),
      MARGEM
    ],
    exemplo: { nome: 'Entrega de encomenda (exemplo)', km: 8, consumoKmL: 40, precoCombustivel: 6, manutencaoKm: 0.3, tempoMin: 30, valorHora: 20, custosFixosMes: 300, corridasMes: 300, taxaApp: 15, impostos: 0, margem: 35 } },
  calcados: { emoji: '👟', nome: 'Fabricante de calçados', unidade: 'por par',
    desc: 'Para quem fabrica calçados: material e mão de obra por par, perdas de produção, embalagem e o preço do par e do lote.',
    campos: [
      F('materialPar', 'Material por par (R$)', 'Couro, tecido, sola, cola, linha, ilhós… tudo que entra num par.'),
      F('maoObraPar', 'Mão de obra por par (R$)', 'Quanto custa produzir um par, somando corte, costura e montagem.'),
      F('perdasPct', 'Perdas / refugo (%)', 'Pares com defeito ou material perdido. Ex.: 10 quer dizer que de cada 10 pares, 1 se perde.'),
      F('embalagemPar', 'Embalagem por par (R$)', 'Caixa, papel de seda, etiqueta…'),
      ...FIXOS('paresMes', 'Pares produzidos por mês (estimativa)'),
      ...TAXAS_GERAIS,
      MARGEM,
      F('tamanhoLote', 'Pares por lote (opcional)', 'Para ver o preço e o lucro do lote fechado. Ex.: 12')
    ],
    exemplo: { nome: 'Tênis casual (exemplo)', materialPar: 40, maoObraPar: 30, perdasPct: 10, embalagemPar: 3, custosFixosMes: 2000, paresMes: 500, taxaCartao: 5, taxaMarketplace: 10, impostos: 0, margem: 35, tamanhoLote: 12 } },
  sorvete: { emoji: '🍦', nome: 'Fabricante de sorvete', unidade: 'por pote',
    desc: 'Para quem fabrica sorvete ou açaí: custo da batelada, rendimento em potes, perdas e o preço por pote e por litro.',
    campos: [
      F('ingredientesBatelada', 'Ingredientes da batelada (R$)', 'Leite, creme, açúcar, sabor… tudo que entra numa produção.'),
      F('energiaBatelada', 'Energia da batelada (R$)', 'Luz da máquina, freezer e refrigeração dessa produção.'),
      F('rendimentoPotes', 'Quantos potes a batelada rende', 'Quantidade de potes que saem de uma produção.'),
      F('perdasPct', 'Perdas (%)', 'Sorvete que derrete, quebra ou não vende. Ex.: 10'),
      F('embalagemPote', 'Embalagem por pote (R$)', 'Pote, tampa, rótulo, colher…'),
      F('tamanhoPoteMl', 'Tamanho do pote (ml)', 'Ex.: pote de 500 ml. Serve para mostrar o preço por litro.'),
      ...FIXOS('potesMes', 'Potes vendidos por mês (estimativa)'),
      ...TAXAS_GERAIS,
      MARGEM
    ],
    exemplo: { nome: 'Sorvete de creme 500ml (exemplo)', ingredientesBatelada: 120, energiaBatelada: 20, rendimentoPotes: 50, perdasPct: 10, embalagemPote: 1, tamanhoPoteMl: 500, custosFixosMes: 900, potesMes: 900, taxaCartao: 10, taxaMarketplace: 0, impostos: 0, margem: 40 } },
  produto: { emoji: '📦', nome: 'Produto físico', unidade: 'por venda',
    desc: 'Para quem vende ou cria produto físico de qualquer tipo: custo, embalagem, seu tempo, frete, taxas e margem.',
    campos: [
      F('custoProduto', 'Custo do produto / insumos (R$)', 'Matéria-prima, mercadoria, ingredientes…'),
      F('embalagem', 'Embalagem (R$)', 'Caixa, sacola, etiqueta, pote…'),
      F('tempoMin', 'Tempo que você gasta (minutos)', 'Seu tempo também é custo.'),
      F('valorHora', 'Quanto vale sua hora (R$)', 'Quanto você quer ganhar por hora trabalhada.'),
      F('frete', 'Frete / entrega por venda (R$)', 'Se o cliente paga o frete à parte, deixe zero.'),
      ...FIXOS('vendasMes', 'Vendas por mês (estimativa)'),
      ...TAXAS_GERAIS,
      MARGEM
    ],
    exemplo: { nome: 'Bolo caseiro (exemplo)', custoProduto: 18, embalagem: 3.5, tempoMin: 60, valorHora: 20, frete: 0, custosFixosMes: 600, vendasMes: 60, taxaCartao: 0, taxaMarketplace: 0, impostos: 0, margem: 35 } },
  infoproduto: { emoji: '💻', nome: 'Infoproduto / digital', unidade: 'por venda',
    desc: 'Para curso, ebook, planilha, mentoria gravada e qualquer produto digital: produção rateada, plataforma, afiliado, tráfego e reembolso na conta.',
    campos: [
      F('custoProducao', 'Custo para produzir uma vez (R$)', 'Gravação, edição, design, página de vendas… tudo que gastou para criar.'),
      F('vendasEsperadas', 'Vendas esperadas no total', 'Quantas vendas você espera fazer. Divide o custo de produção entre elas.'),
      F('trafegoPorVenda', 'Tráfego / anúncio por venda (R$)', 'Quanto custa, em anúncio, conseguir cada venda. Sem anúncio: 0.'),
      F('outrosCustosVenda', 'Outros custos por venda (R$)', 'Suporte, ferramentas, entrega… por venda.'),
      F('taxaPlataforma', 'Taxa da plataforma (%)', 'Hotmart, Kiwify, Eduzz… veja a taxa do seu plano.'),
      F('comissaoAfiliado', 'Comissão de afiliado (%)', 'Se afiliados vendem por você. Sem afiliado: 0.'),
      F('reembolsoPct', 'Reembolsos (%)', 'Parte das vendas que volta como reembolso. Ex.: 5'),
      F('impostos', 'Impostos (%)', 'Sobre o valor da venda, conforme o seu regime.'),
      MARGEM
    ],
    exemplo: { nome: 'Curso online (exemplo)', custoProducao: 10000, vendasEsperadas: 500, trafegoPorVenda: 15, outrosCustosVenda: 0, taxaPlataforma: 10, comissaoAfiliado: 30, reembolsoPct: 5, impostos: 10, margem: 20 } },
  servico: { emoji: '🛠️', nome: 'Serviço (geral)', unidade: 'por serviço',
    desc: 'Para prestador de serviço de qualquer área: materiais, seu tempo, deslocamento, taxas e margem.',
    campos: [
      F('custoProduto', 'Materiais do serviço (R$)', 'Produtos e materiais que você usa no atendimento.'),
      F('embalagem', 'Descartáveis / embalagem (R$)', 'Luvas, toalhas, embalagem… se houver.'),
      F('tempoMin', 'Tempo do serviço (minutos)', 'Quanto tempo você leva em cada atendimento.'),
      F('valorHora', 'Quanto vale sua hora (R$)', 'Quanto você quer ganhar por hora trabalhada.'),
      F('frete', 'Deslocamento por serviço (R$)', 'Combustível ou passagem para ir atender.'),
      ...FIXOS('vendasMes', 'Serviços por mês (estimativa)'),
      ...TAXAS_GERAIS,
      MARGEM
    ],
    exemplo: { nome: 'Manicure completa (exemplo)', custoProduto: 6, embalagem: 0, tempoMin: 60, valorHora: 25, frete: 0, custosFixosMes: 800, vendasMes: 80, taxaCartao: 3.5, taxaMarketplace: 0, impostos: 0, margem: 40 } }
};

let nichoAtual = 'produto', editandoId = null, ultimoCalculo = null, ultimosDados = null;

function montarNichos() {
  $('nichos').innerHTML = Object.entries(NICHOS).map(([id, n]) =>
    `<button data-nicho="${id}" class="${id === nichoAtual ? 'ativo' : ''}"><span>${n.emoji}</span>${n.nome}</button>`).join('');
  $('nichos').querySelectorAll('button').forEach(b =>
    b.addEventListener('click', () => selecionarNicho(b.dataset.nicho, true)));
}
function selecionarNicho(id, usarExemplo) {
  nichoAtual = id; editandoId = null;
  const n = NICHOS[id];
  document.querySelectorAll('#nichos button').forEach(b => b.classList.toggle('ativo', b.dataset.nicho === id));
  $('nicho-desc').textContent = n.emoji + ' ' + n.desc;
  $('p-campos').innerHTML = '<div class="grade">' + n.campos.map(c =>
    `<div class="campo"><label>${c.rotulo}<input id="p-${c.id}" inputmode="decimal" type="number" step="any" min="0" placeholder="0">
     <small>${c.ajuda}</small></label><div class="ajuda-slot" id="ajuda-${c.id}"></div></div>`).join('') + '</div>';
  n.campos.forEach(c => {
    $('p-' + c.id).addEventListener('input', calcularPreco);
    /* campo difícil ganha o botão "Não sei, me ajuda" (ajuda.js) */
    const cfg = window.LucraliaAjuda && LucraliaAjuda.ajudaDoCampo(c.id, id);
    if (cfg) LucraliaAjuda.montarAjuda($('ajuda-' + c.id),
      { ...cfg, nicho: id }, $('p-' + c.id), calcularPreco);
  });
  if (usarExemplo) {
    setVal('p-nome', n.exemplo.nome);
    n.campos.forEach(c => setVal('p-' + c.id, n.exemplo[c.id]));
  }
  $('p-aviso-salvar').textContent = '';
  calcularPreco();
}
function dadosPrecificar() {
  const d = { nome: val('p-nome').trim(), nicho: nichoAtual };
  NICHOS[nichoAtual].campos.forEach(c => d[c.id] = val('p-' + c.id));
  return d;
}
function extrasHtml(r) {
  const linhas = [];
  if (r.precoPorKm) linhas.push(['Preço por km rodado', BRL(r.precoPorKm) + '/km']);
  if (r.precoLote) linhas.push(['Preço do lote fechado', BRL(r.precoLote)], ['Lucro do lote', BRL(r.lucroLote)]);
  if (r.precoPorLitro) linhas.push(['Preço por litro', BRL(r.precoPorLitro) + '/litro']);
  if (r.vendasParaPagarProducao) linhas.push(
    ['Sobra de cada venda (antes de pagar a produção)', BRL(r.sobraPorVenda)],
    ['Vendas para pagar o custo de produção', r.vendasParaPagarProducao + ' vendas']);
  if (r.cacheAtual) linhas.push(['No cachê atual de ' + BRL(r.cacheAtual) + ', sobra de verdade',
    BRL(r.lucroCacheAtual) + (r.lucroCacheAtual < 0 ? ' ⚠️ prejuízo' : '')]);
  return linhas.length
    ? '<div class="linhas extras">' + linhas.map(l =>
        `<div class="linha"><span>${l[0]}</span><b>${l[1]}</b></div>`).join('') + '</div>' : '';
}
function calcularPreco() {
  const d = dadosPrecificar();
  const r = Precifica.precificarNicho(nichoAtual, d);
  ultimosDados = d; ultimoCalculo = r.erro ? null : r;
  const box = $('p-resultado');
  if (r.erro) {
    box.innerHTML = NICHOS[nichoAtual].campos.some(c => parseFloat(d[c.id]) > 0)
      ? `<div class="erro">⚠️ ${r.erro}</div>` : '';
    return;
  }
  const unidade = NICHOS[nichoAtual].unidade;
  box.innerHTML = `
    <div class="destaque">
      <div class="rotulo">Preço sugerido ${unidade}</div>
      <div class="preco">${BRL(r.preco)}</div>
      <div class="sub">Lucro limpo de <b>${BRL(r.lucro)}</b> ${unidade} (${PCT(r.margemPct)} de margem)<br>
      De cada R$ 100 vendidos, sobram <b>${BRL(r.sobraPor100)}</b> para você.</div>
    </div>
    <div class="linhas">
      ${r.linhas.map(l => `<div class="linha"><span>${l.rotulo}</span><b>${BRL(l.valor)}</b></div>`).join('')}
      <div class="linha"><span>Taxas (${PCT(r.taxasPct)} do preço)</span><b>${BRL(r.taxasValor)}</b></div>
      <div class="linha"><span><b>Custo total ${unidade}</b></span><b>${BRL(r.custoTotal)}</b></div>
      <div class="linha"><span><b>Seu lucro</b></span><b>${BRL(r.lucro)}</b></div>
    </div>
    ${extrasHtml(r)}
    <div class="aviso"><b>⚠️ Margem não é markup.</b> Querer ${PCT(r.margemPct)} de margem
      <b>não</b> é só somar ${PCT(r.margemPct)} em cima do custo. Veja a diferença:</div>
    <div class="comparacao">
      <div class="lado certo"><p>✅ <b>Do jeito certo</b><br>(margem de ${PCT(r.margemPct)})</p>
        <div class="valor">${BRL(r.preco)}</div>
        <p>Lucro de ${BRL(r.lucro)} ${unidade}</p></div>
      <div class="lado errado"><p>❌ <b>Só somando ${PCT(r.margemPct)}</b><br>(markup)</p>
        <div class="valor">${BRL(r.precoMarkup)}</div>
        <p>Lucro de só ${BRL(r.lucroMarkup)} — margem real de ${PCT(r.margemRealMarkup)}.<br>
        Você perderia ${BRL(r.diferencaMarkup)} ${unidade}.</p></div>
    </div>`;
}
$('p-nome').addEventListener('input', () => { $('p-aviso-salvar').textContent = ''; });

/* ---------- exemplos rápidos antigos (continuam acessíveis) ---------- */
const EXEMPLOS = {
  bolo:     { nicho: 'produto', nome:'Bolo caseiro (exemplo)', custoProduto:18, embalagem:3.5, tempoMin:60, valorHora:20, frete:0, custosFixosMes:600, vendasMes:60, taxaCartao:0, taxaMarketplace:0, impostos:0, margem:35 },
  camiseta: { nicho: 'produto', nome:'Camiseta estampada (exemplo)', custoProduto:22, embalagem:2, tempoMin:15, valorHora:20, frete:0, custosFixosMes:900, vendasMes:100, taxaCartao:4.99, taxaMarketplace:14, impostos:0, margem:30 },
  manicure: { nicho: 'servico', nome:'Manicure completa (exemplo)', custoProduto:6, embalagem:0, tempoMin:60, valorHora:25, frete:0, custosFixosMes:800, vendasMes:80, taxaCartao:3.5, taxaMarketplace:0, impostos:0, margem:40 },
  marmita:  { nicho: 'produto', nome:'Marmita do dia (exemplo)', custoProduto:9, embalagem:1.2, tempoMin:20, valorHora:18, frete:4, custosFixosMes:1200, vendasMes:300, taxaCartao:0, taxaMarketplace:12, impostos:0, margem:25 }
};
document.querySelectorAll('[data-exemplo]').forEach(b => b.addEventListener('click', () => {
  const ex = EXEMPLOS[b.dataset.exemplo];
  selecionarNicho(ex.nicho, false);
  setVal('p-nome', ex.nome);
  NICHOS[ex.nicho].campos.forEach(c => setVal('p-' + c.id, ex[c.id]));
  calcularPreco();
  $('p-resultado').scrollIntoView({ behavior: 'smooth', block: 'start' });
}));

/* ---------- produtos salvos (só neste aparelho) ----------
   Cada item tem id + atualizadoEm: pronto para sincronizar depois,
   se Junio quiser conta. Hoje: localStorage, funciona offline.
   Itens antigos, sem nicho, abrem como produto físico. */
const CHAVE = 'lucralia-produtos-v1';
const CHAVE_ANTIGA = 'precifica-certo-produtos-v1'; /* nome provisório anterior */
const lerProdutos = () => { try {
  const atual = localStorage.getItem(CHAVE);
  if (atual) return JSON.parse(atual) || [];
  const antigos = localStorage.getItem(CHAVE_ANTIGA);
  if (antigos) { localStorage.setItem(CHAVE, antigos); return JSON.parse(antigos) || []; }
  return [];
} catch { return []; } };
const gravarProdutos = lista => localStorage.setItem(CHAVE, JSON.stringify(lista));

$('btnSalvar').addEventListener('click', () => {
  if (!ultimoCalculo) { $('p-aviso-salvar').textContent = 'Preencha os custos primeiro para salvar.'; return; }
  const lista = lerProdutos();
  const item = { id: editandoId || ('p' + Date.now()), atualizadoEm: new Date().toISOString(),
                 dados: { ...ultimosDados, nome: ultimosDados.nome || 'Sem nome' } };
  const i = lista.findIndex(p => p.id === item.id);
  if (i >= 0) lista[i] = item; else lista.unshift(item);
  gravarProdutos(lista); editandoId = item.id;
  $('p-aviso-salvar').textContent = '✅ Salvo em Meus produtos.';
});

function renderProdutos() {
  const lista = lerProdutos();
  const box = $('lista-produtos');
  if (!lista.length) {
    box.innerHTML = '<div class="vazio">📦<br>Nenhum produto salvo ainda.<br>Faça um cálculo na aba Precificar e toque em “Salvar”.</div>';
    return;
  }
  box.innerHTML = lista.map(p => {
    const nicho = NICHOS[p.dados.nicho] ? p.dados.nicho : 'produto';
    const r = Precifica.precificarNicho(nicho, p.dados);
    const nums = r.erro ? '<span>Recalcular</span>'
      : `<span>Preço <b>${BRL(r.preco)}</b> ${NICHOS[nicho].unidade}</span><span>Lucro <b>${BRL(r.lucro)}</b> (${PCT(r.margemPct)})</span>`;
    return `<div class="produto"><h4>${NICHOS[nicho].emoji} ${escapeHtml(p.dados.nome || 'Sem nome')}</h4>
      <div class="nums">${nums}</div>
      <div class="acoes">
        <button data-acao="abrir" data-id="${p.id}">Abrir / editar</button>
        <button data-acao="duplicar" data-id="${p.id}">Duplicar</button>
        <button data-acao="excluir" data-id="${p.id}" class="excluir">Excluir</button>
      </div></div>`;
  }).join('');
  box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    const lista2 = lerProdutos();
    const p = lista2.find(x => x.id === b.dataset.id);
    if (!p) return;
    if (b.dataset.acao === 'abrir') {
      const nicho = NICHOS[p.dados.nicho] ? p.dados.nicho : 'produto';
      selecionarNicho(nicho, false);
      editandoId = p.id; setVal('p-nome', p.dados.nome);
      NICHOS[nicho].campos.forEach(c => setVal('p-' + c.id, p.dados[c.id]));
      calcularPreco(); irPara('precificar');
    } else if (b.dataset.acao === 'duplicar') {
      lista2.unshift({ id: 'p' + Date.now(), atualizadoEm: new Date().toISOString(),
        dados: { ...p.dados, nome: (p.dados.nome || 'Sem nome') + ' (cópia)' } });
      gravarProdutos(lista2); renderProdutos();
    } else if (b.dataset.acao === 'excluir') {
      if (confirm('Excluir "' + (p.dados.nome || 'Sem nome') + '"?')) {
        gravarProdutos(lista2.filter(x => x.id !== p.id)); renderProdutos();
      }
    }
  }));
}
const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- porcentagem rápida ---------- */
function ligarPorcentagem(ids, fn) {
  const upd = () => fn(...ids.map(val));
  ids.forEach(id => $(id).addEventListener('input', upd));
}
ligarPorcentagem(['pc-desc-preco','pc-desc-pct'], (preco, pct) => {
  const r = Precifica.porcentagem('desconto', preco, pct);
  $('pc-desc-saida').textContent = preco && pct ? `Preço final: ${BRL(r.resultado)} (desconto de ${BRL(r.detalhe)})` : '';
});
ligarPorcentagem(['pc-acr-preco','pc-acr-pct'], (preco, pct) => {
  const r = Precifica.porcentagem('acrescimo', preco, pct);
  $('pc-acr-saida').textContent = preco && pct ? `Valor final: ${BRL(r.resultado)} (acréscimo de ${BRL(r.detalhe)})` : '';
});
ligarPorcentagem(['pc-q-pct','pc-q-valor'], (pct, valor) => {
  const r = Precifica.porcentagem('quanto', pct, valor);
  $('pc-q-saida').textContent = pct && valor ? `${PCT(parseFloat(pct))} de ${BRL(parseFloat(valor))} = ${BRL(r.resultado)}` : '';
});
ligarPorcentagem(['pc-v-antigo','pc-v-novo'], (antigo, novo) => {
  if (!antigo || !novo) { $('pc-v-saida').textContent = ''; return; }
  const r = Precifica.porcentagem('variacao', antigo, novo);
  $('pc-v-saida').textContent = r.erro || `${r.resultado >= 0 ? 'Subiu' : 'Caiu'} ${PCT(Math.abs(r.resultado))} (${r.detalhe >= 0 ? '+' : '−'}${BRL(Math.abs(r.detalhe))})`;
});

/* ---------- equilíbrio ---------- */
function calcularEquilibrio() {
  const r = Precifica.equilibrio({ custosFixosMes: val('e-fixos'), precoVenda: val('e-preco'),
    custoPorVenda: val('e-custo'), taxasPct: val('e-taxas'), metaLucroMes: val('e-meta') });
  const box = $('e-resultado');
  if (r.erro) { box.innerHTML = val('e-preco') ? `<div class="erro">⚠️ ${r.erro}</div>` : ''; return; }
  box.innerHTML = `
    <div class="destaque"><div class="rotulo">Para não ficar no vermelho</div>
      <div class="preco">${r.vendasEquilibrio} vendas/mês</div>
      <div class="sub">Cerca de ${r.vendasPorDia.toLocaleString('pt-BR')} por dia · faturamento de ${BRL(r.faturamentoEquilibrio)}<br>
      Cada venda deixa ${BRL(r.lucroPorVenda)} para pagar as contas do mês.</div></div>
    ${r.vendasMeta ? `<div class="linhas">
      <div class="linha"><span>🎯 Para bater sua meta de lucro</span><b>${r.vendasMeta} vendas/mês</b></div>
      <div class="linha"><span>Por dia</span><b>${r.vendasMetaPorDia.toLocaleString('pt-BR')} vendas</b></div>
      <div class="linha"><span>Faturamento necessário</span><b>${BRL(r.faturamentoMeta)}</b></div></div>` : ''}`;
}
['e-fixos','e-preco','e-custo','e-taxas','e-meta'].forEach(id => $(id).addEventListener('input', calcularEquilibrio));
$('btnImportarEquilibrio').addEventListener('click', () => {
  if (!ultimoCalculo) { alert('Faça primeiro um cálculo na aba Precificar.'); irPara('precificar'); return; }
  setVal('e-fixos', ultimosDados.custosFixosMes || 0);
  setVal('e-preco', ultimoCalculo.preco);
  setVal('e-custo', (ultimoCalculo.custoBase - ultimoCalculo.fixoPorVenda).toFixed(2));
  setVal('e-taxas', ultimoCalculo.taxasPct);
  calcularEquilibrio();
});

/* ---------- cenários ---------- */
function calcularCenarios() {
  const r = Precifica.cenarios({ preco: val('c-preco'), custoTotal: val('c-custo'),
    descontoPct: val('c-desconto'), taxaCartaoPct: val('c-cartao'), descontoPixPct: val('c-pix') });
  const box = $('c-resultado');
  if (r.erro) { box.innerHTML = ''; return; }
  const linha = (emoji, nome, det, c) => `
    <div class="cenario"><div><div class="nome">${emoji} ${nome}</div>
      <div class="det">${det}<br>Você recebe ${BRL(c.recebe)} · margem real ${PCT(c.margemReal)}</div></div>
      <div class="lucro ${c.lucro < 0 ? 'neg' : ''}">${BRL(c.lucro)}<div class="det">de lucro</div></div></div>`;
  box.innerHTML =
    linha('🏷️', 'Preço cheio', `Cliente paga ${BRL(r.cheio.precoFinal)}`, r.cheio) +
    linha('🎁', `Com desconto de ${PCT(parseFloat(val('c-desconto'))||0)}`, `Cliente paga ${BRL(r.desconto.precoFinal)}`, r.desconto) +
    linha('💳', `Cartão parcelado (taxa de ${PCT(parseFloat(val('c-cartao'))||0)})`, `Cliente paga ${BRL(r.cartao.precoFinal)}`, r.cartao) +
    linha('⚡', `Pix à vista (desconto de ${PCT(parseFloat(val('c-pix'))||0)})`, `Cliente paga ${BRL(r.pix.precoFinal)}`, r.pix) +
    (r.desconto.lucro < 0 || r.cartao.lucro < 0
      ? '<div class="aviso">⚠️ Em algum cenário o lucro ficou negativo: você pagaria para vender. Reveja o desconto ou o preço.</div>' : '');
}
['c-preco','c-custo','c-desconto','c-cartao','c-pix'].forEach(id => $(id).addEventListener('input', calcularCenarios));
$('btnImportarCenarios').addEventListener('click', () => {
  if (!ultimoCalculo) { alert('Faça primeiro um cálculo na aba Precificar.'); irPara('precificar'); return; }
  setVal('c-preco', ultimoCalculo.preco);
  setVal('c-custo', ultimoCalculo.custoBase);
  if (!val('c-desconto')) setVal('c-desconto', 10);
  if (!val('c-cartao')) setVal('c-cartao', ultimosDados.taxaCartao || 12);
  if (!val('c-pix')) setVal('c-pix', 5);
  calcularCenarios();
});

/* ---------- contribuição voluntária ----------
   O aplicativo é gratuito; a contribuição é voluntária e não libera
   nem bloqueia função nenhuma.
   >>> PARA COLOCAR A CHAVE PIX: cole a chave entre as aspas abaixo
       (chavePix: '...') e pronto — ela aparece na aba Apoiar e o
       botão "Copiar chave Pix" é ativado sozinho. <<< */
const CONTRIBUICAO = {
  chavePix: '',               // <-- colar aqui a chave Pix quando Junio passar
  nomeRecebedor: 'Kauan Angel'
};
(function configurarContribuicao() {
  const chave = (CONTRIBUICAO.chavePix || '').trim();
  const btn = $('btnCopiarPix');
  if (chave) {
    $('pixChave').textContent = chave;
    btn.disabled = false;
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(chave);
        $('pixAviso').textContent = '✅ Chave Pix copiada. Obrigado pela contribuição!';
      } catch {
        $('pixAviso').textContent = 'Copie a chave acima e cole no seu banco.';
      }
    });
  } else {
    $('pixChave').textContent = 'Chave Pix em breve';
    btn.disabled = true;
  }
})();
$('btnApoiarRodape').addEventListener('click', () => irPara('apoiar'));

/* ---------- instalar / offline ---------- */
let promptInstalar = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); promptInstalar = e; $('btnInstalar').hidden = false;
});
$('btnInstalar').addEventListener('click', async () => {
  if (!promptInstalar) return;
  promptInstalar.prompt();
  await promptInstalar.userChoice;
  promptInstalar = null; $('btnInstalar').hidden = true;
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

/* assistentes também no equilíbrio (custos fixos) e nos cenários (cartão) */
if (window.LucraliaAjuda) {
  LucraliaAjuda.montarAjuda($('ajuda-e-fixos'), { tipo: 'fixos', nicho: 'produto' },
    $('e-fixos'), calcularEquilibrio);
  LucraliaAjuda.montarAjuda($('ajuda-c-cartao'), { tipo: 'taxas', grupo: 'cartao', nicho: 'produto' },
    $('c-cartao'), calcularCenarios);
}

/* começa no produto físico com o exemplo do bolo já calculado */
montarNichos();
selecionarNicho('produto', true);
window.scrollTo({ top: 0 });
/* link direto: #equilibrio, #produtos etc., #nicho-palestrante
   ou #nicho-motorista-ajuda-manutencaoKm (abre o assistente do campo) */
const abaInicial = location.hash.replace('#', '');
const mAjuda = abaInicial.match(/^nicho-([a-z]+)-ajuda-([A-Za-z]+)$/);
if (mAjuda && NICHOS[mAjuda[1]]) {
  selecionarNicho(mAjuda[1], true);
  const slot = $('ajuda-' + mAjuda[2]);
  const btnAjuda = slot && slot.querySelector('.ajuda-btn');
  if (btnAjuda) { btnAjuda.click(); }
} else if (abaInicial.startsWith('nicho-') && NICHOS[abaInicial.slice(6)]) selecionarNicho(abaInicial.slice(6), true);
else if (document.querySelector(`nav button[data-tela="${abaInicial}"]`)) irPara(abaInicial);
