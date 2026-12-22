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

/* ---------- precificar ---------- */
const CAMPOS = ['custoProduto','embalagem','tempoMin','valorHora','frete','custosFixosMes','vendasMes','taxaCartao','taxaMarketplace','impostos','margem'];
let editandoId = null, ultimoCalculo = null, ultimosDados = null;

function dadosPrecificar() {
  const d = { nome: val('p-nome').trim() };
  CAMPOS.forEach(c => d[c] = val('p-' + c));
  return d;
}
function calcularPreco() {
  const d = dadosPrecificar();
  const r = Precifica.precificar(d);
  ultimosDados = d; ultimoCalculo = r.erro ? null : r;
  const box = $('p-resultado');
  if (r.erro) {
    box.innerHTML = (CAMPOS.some(c => parseFloat(d[c]) > 0))
      ? `<div class="erro">⚠️ ${r.erro}</div>` : '';
    return;
  }
  box.innerHTML = `
    <div class="destaque">
      <div class="rotulo">Preço de venda sugerido</div>
      <div class="preco">${BRL(r.preco)}</div>
      <div class="sub">Lucro limpo de <b>${BRL(r.lucro)}</b> em cada venda (${PCT(r.margemPct)} de margem)<br>
      De cada R$ 100 vendidos, sobram <b>${BRL(r.sobraPor100)}</b> para você.</div>
    </div>
    <div class="linhas">
      <div class="linha"><span>Produto / insumos</span><b>${BRL(parseFloat(d.custoProduto)||0)}</b></div>
      <div class="linha"><span>Embalagem</span><b>${BRL(parseFloat(d.embalagem)||0)}</b></div>
      <div class="linha"><span>Seu tempo (mão de obra)</span><b>${BRL(r.maoDeObra)}</b></div>
      <div class="linha"><span>Parte dos custos fixos do mês</span><b>${BRL(r.fixoPorVenda)}</b></div>
      <div class="linha"><span>Frete / entrega</span><b>${BRL(parseFloat(d.frete)||0)}</b></div>
      <div class="linha"><span>Taxas (${PCT(r.taxasPct)} do preço)</span><b>${BRL(r.taxasValor)}</b></div>
      <div class="linha"><span><b>Custo total de cada venda</b></span><b>${BRL(r.custoTotal)}</b></div>
      <div class="linha"><span><b>Seu lucro</b></span><b>${BRL(r.lucro)}</b></div>
    </div>
    <div class="aviso"><b>⚠️ Margem não é markup.</b> Querer ${PCT(r.margemPct)} de margem
      <b>não</b> é só somar ${PCT(r.margemPct)} em cima do custo. Veja a diferença:</div>
    <div class="comparacao">
      <div class="lado certo"><p>✅ <b>Do jeito certo</b><br>(margem de ${PCT(r.margemPct)})</p>
        <div class="valor">${BRL(r.preco)}</div>
        <p>Lucro de ${BRL(r.lucro)} por venda</p></div>
      <div class="lado errado"><p>❌ <b>Só somando ${PCT(r.margemPct)}</b><br>(markup)</p>
        <div class="valor">${BRL(r.precoMarkup)}</div>
        <p>Lucro de só ${BRL(r.lucroMarkup)} — margem real de ${PCT(r.margemRealMarkup)}.<br>
        Você perderia ${BRL(r.diferencaMarkup)} em cada venda.</p></div>
    </div>`;
}
CAMPOS.forEach(c => $('p-' + c).addEventListener('input', calcularPreco));
$('p-nome').addEventListener('input', () => { $('p-aviso-salvar').textContent = ''; });

/* ---------- exemplos editáveis ---------- */
const EXEMPLOS = {
  bolo:     { nome:'Bolo caseiro (exemplo)', custoProduto:18, embalagem:3.5, tempoMin:60, valorHora:20, frete:0, custosFixosMes:600, vendasMes:60, taxaCartao:0, taxaMarketplace:0, impostos:0, margem:35 },
  camiseta: { nome:'Camiseta estampada (exemplo)', custoProduto:22, embalagem:2, tempoMin:15, valorHora:20, frete:0, custosFixosMes:900, vendasMes:100, taxaCartao:4.99, taxaMarketplace:14, impostos:0, margem:30 },
  manicure: { nome:'Manicure completa (exemplo)', custoProduto:6, embalagem:0, tempoMin:60, valorHora:25, frete:0, custosFixosMes:800, vendasMes:80, taxaCartao:3.5, taxaMarketplace:0, impostos:0, margem:40 },
  marmita:  { nome:'Marmita do dia (exemplo)', custoProduto:9, embalagem:1.2, tempoMin:20, valorHora:18, frete:4, custosFixosMes:1200, vendasMes:300, taxaCartao:0, taxaMarketplace:12, impostos:0, margem:25 }
};
document.querySelectorAll('[data-exemplo]').forEach(b => b.addEventListener('click', () => {
  const ex = EXEMPLOS[b.dataset.exemplo];
  editandoId = null;
  setVal('p-nome', ex.nome);
  CAMPOS.forEach(c => setVal('p-' + c, ex[c]));
  calcularPreco();
  $('p-resultado').scrollIntoView({ behavior: 'smooth', block: 'start' });
}));

/* ---------- produtos salvos (só neste aparelho) ----------
   Cada item tem id + atualizadoEm: pronto para sincronizar depois,
   se Junio quiser conta. Hoje: localStorage, funciona offline. */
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
    const r = Precifica.precificar(p.dados);
    const nums = r.erro ? '<span>Recalcular</span>'
      : `<span>Preço <b>${BRL(r.preco)}</b></span><span>Lucro <b>${BRL(r.lucro)}</b> (${PCT(r.margemPct)})</span>`;
    return `<div class="produto"><h4>${escapeHtml(p.dados.nome || 'Sem nome')}</h4>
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
      editandoId = p.id; setVal('p-nome', p.dados.nome);
      CAMPOS.forEach(c => setVal('p-' + c, p.dados[c]));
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
  setVal('e-fixos', ultimosDados.custosFixosMes);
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

/* começa com o exemplo do bolo para a pessoa já ver funcionando */
document.querySelector('[data-exemplo="bolo"]').click();
window.scrollTo({ top: 0 });
/* link direto para uma aba: #equilibrio, #produtos etc. */
const abaInicial = location.hash.replace('#', '');
if (document.querySelector(`nav button[data-tela="${abaInicial}"]`)) irPara(abaInicial);
