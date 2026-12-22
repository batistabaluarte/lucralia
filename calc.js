/* Lucralia — cálculos puros, sem tela.
   Estrutura pronta para depois ligar conta/sincronização: os dados
   salvos têm id e atualizadoEm, e ficam isolados no app.js. */
(function (root) {
  'use strict';
  const n = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : 0; };
  const r2 = v => Math.round(v * 100) / 100;

  /* Calculadora de preço completa.
     Taxas (cartão, marketplace, impostos) e margem são % DO PREÇO DE VENDA.
     preço = custoBase / (1 - taxas% - margem%)  */
  function precificar(d) {
    const custoProduto = n(d.custoProduto), embalagem = n(d.embalagem);
    const tempoMin = n(d.tempoMin), valorHora = n(d.valorHora);
    const maoDeObra = tempoMin / 60 * valorHora;
    const custosFixosMes = n(d.custosFixosMes), vendasMes = n(d.vendasMes);
    const fixoPorVenda = vendasMes > 0 ? custosFixosMes / vendasMes : 0;
    const frete = n(d.frete);
    const custoBase = custoProduto + embalagem + maoDeObra + fixoPorVenda + frete;
    const taxaCartao = n(d.taxaCartao), taxaMarketplace = n(d.taxaMarketplace), impostos = n(d.impostos);
    const taxasPct = taxaCartao + taxaMarketplace + impostos;
    const margemPct = n(d.margem);
    const divisor = 1 - taxasPct / 100 - margemPct / 100;
    if (custoBase <= 0) return { erro: 'Informe pelo menos um custo para calcular.' };
    if (divisor <= 0) return { erro: 'Taxas + margem somam 100% ou mais. Diminua a margem ou as taxas, senão não sobra nada para pagar os custos.' };
    const preco = custoBase / divisor;
    const taxasValor = preco * taxasPct / 100;
    const lucro = preco * margemPct / 100;
    const custoTotal = custoBase + taxasValor;
    /* Markup: só somar a % em cima do custo (o erro mais comum).
       Mantemos as taxas sobre o preço para comparar justo. */
    const precoMarkup = custoBase * (1 + margemPct / 100) / (1 - taxasPct / 100);
    const lucroMarkup = precoMarkup - custoBase - precoMarkup * taxasPct / 100;
    const margemRealMarkup = precoMarkup > 0 ? lucroMarkup / precoMarkup * 100 : 0;
    return {
      maoDeObra: r2(maoDeObra), fixoPorVenda: r2(fixoPorVenda), custoBase: r2(custoBase),
      taxasPct: r2(taxasPct), taxasValor: r2(taxasValor),
      preco: r2(preco), lucro: r2(lucro), margemPct: r2(margemPct),
      custoTotal: r2(custoTotal), sobraPor100: r2(margemPct),
      precoMarkup: r2(precoMarkup), lucroMarkup: r2(lucroMarkup),
      margemRealMarkup: r2(margemRealMarkup),
      diferencaMarkup: r2(lucro - lucroMarkup)
    };
  }

  function porcentagem(tipo, a, b) {
    a = n(a); b = n(b);
    if (tipo === 'desconto') { const v = a * (1 - b / 100); return { resultado: r2(v), detalhe: r2(a - v) }; }
    if (tipo === 'acrescimo') { const v = a * (1 + b / 100); return { resultado: r2(v), detalhe: r2(v - a) }; }
    if (tipo === 'quanto') { return { resultado: r2(a * b / 100), detalhe: null }; } // a% de b -> chamamos porcentagem('quanto', pct, valor)
    if (tipo === 'variacao') {
      if (a === 0) return { erro: 'O preço antigo não pode ser zero.' };
      return { resultado: r2((b - a) / a * 100), detalhe: r2(b - a) };
    }
    return { erro: 'Tipo desconhecido.' };
  }

  /* Ponto de equilíbrio */
  function equilibrio(d) {
    const fixos = n(d.custosFixosMes), preco = n(d.precoVenda);
    const custoVariavel = n(d.custoPorVenda); // produto+embalagem+mão de obra+frete, sem fixos
    const taxasPct = n(d.taxasPct);
    const lucroPorVenda = preco - custoVariavel - preco * taxasPct / 100;
    if (preco <= 0) return { erro: 'Informe o preço de venda.' };
    if (lucroPorVenda <= 0) return { erro: 'Cada venda não deixa lucro (ou dá prejuízo). Reveja preço e custos antes de pensar em quantidade.', lucroPorVenda: r2(lucroPorVenda) };
    const vendasEquilibrio = Math.ceil(fixos / lucroPorVenda);
    const meta = n(d.metaLucroMes);
    const vendasMeta = meta > 0 ? Math.ceil((fixos + meta) / lucroPorVenda) : null;
    return {
      lucroPorVenda: r2(lucroPorVenda), vendasEquilibrio,
      faturamentoEquilibrio: r2(vendasEquilibrio * preco),
      vendasMeta, faturamentoMeta: vendasMeta ? r2(vendasMeta * preco) : null,
      vendasPorDia: r2(vendasEquilibrio / 30),
      vendasMetaPorDia: vendasMeta ? r2(vendasMeta / 30) : null
    };
  }

  /* Cenários: desconto / cartão parcelado / Pix à vista */
  function cenarios(d) {
    const preco = n(d.preco), custo = n(d.custoTotal);
    if (preco <= 0) return { erro: 'Informe o preço de venda.' };
    const mk = (precoFinal, taxaPct) => {
      const recebe = precoFinal * (1 - taxaPct / 100);
      const lucro = recebe - custo;
      return { precoFinal: r2(precoFinal), recebe: r2(recebe), lucro: r2(lucro),
               margemReal: precoFinal > 0 ? r2(lucro / precoFinal * 100) : 0 };
    };
    return {
      cheio: mk(preco, 0),
      desconto: mk(preco * (1 - n(d.descontoPct) / 100), 0),
      cartao: mk(preco, n(d.taxaCartaoPct)),
      pix: mk(preco * (1 - n(d.descontoPixPct) / 100), 0)
    };
  }

  const api = { precificar, porcentagem, equilibrio, cenarios, _n: n };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Precifica = api;
})(typeof window !== 'undefined' ? window : globalThis);
