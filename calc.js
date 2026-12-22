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

  /* ============ Nichos / profissões ============
     Cada nicho monta o custo base com os campos próprios da profissão
     e cai no mesmo núcleo: preço = custoBase / (1 - taxas% - margem%).
     Taxas e margem são sempre % DO PREÇO DE VENDA. */
  function nucleo(custoBase, taxasPct, margemPct, linhas, extras) {
    const divisor = 1 - taxasPct / 100 - margemPct / 100;
    if (custoBase <= 0) return { erro: 'Informe pelo menos um custo para calcular.' };
    if (divisor <= 0) return { erro: 'Taxas + margem somam 100% ou mais. Diminua a margem ou as taxas, senão não sobra nada para pagar os custos.' };
    const preco = custoBase / divisor;
    const taxasValor = preco * taxasPct / 100;
    const lucro = preco * margemPct / 100;
    const precoMarkup = custoBase * (1 + margemPct / 100) / (1 - taxasPct / 100);
    const lucroMarkup = precoMarkup - custoBase - precoMarkup * taxasPct / 100;
    return Object.assign({
      custoBase: r2(custoBase), taxasPct: r2(taxasPct), taxasValor: r2(taxasValor),
      preco: r2(preco), lucro: r2(lucro), margemPct: r2(margemPct),
      custoTotal: r2(custoBase + taxasValor), sobraPor100: r2(margemPct),
      precoMarkup: r2(precoMarkup), lucroMarkup: r2(lucroMarkup),
      margemRealMarkup: precoMarkup > 0 ? r2(lucroMarkup / precoMarkup * 100) : 0,
      diferencaMarkup: r2(lucro - lucroMarkup),
      linhas: linhas.map(l => ({ rotulo: l[0], valor: r2(l[1]) }))
    }, extras || {});
  }
  const fixoRateado = (mes, qtd) => qtd > 0 ? mes / qtd : 0;

  function precificarNicho(nicho, d) {
    d = d || {};
    const margem = n(d.margem);
    if (nicho === 'palestrante') {
      const valorHora = n(d.valorHora);
      const palestra = n(d.horasPalestra) * valorHora;
      const preparo = n(d.horasPreparo) * valorHora;
      const fixo = fixoRateado(n(d.custosFixosMes), n(d.palestrasMes));
      const base = palestra + preparo + n(d.deslocamento) + n(d.hospedagemAlimentacao) + n(d.material) + fixo;
      const taxas = n(d.impostos) + n(d.taxaCartao);
      const r = nucleo(base, taxas, margem, [
        ['Seu tempo de palco (' + n(d.horasPalestra) + 'h)', palestra],
        ['Preparo e estudo (' + n(d.horasPreparo) + 'h)', preparo],
        ['Deslocamento', n(d.deslocamento)],
        ['Hospedagem e alimentação', n(d.hospedagemAlimentacao)],
        ['Material / apostila', n(d.material)],
        ['Parte dos custos fixos do mês', fixo]
      ], { fixoPorVenda: r2(fixo) });
      if (!r.erro && n(d.cacheAtual) > 0) {
        r.cacheAtual = r2(n(d.cacheAtual));
        r.lucroCacheAtual = r2(n(d.cacheAtual) - base - n(d.cacheAtual) * taxas / 100);
      }
      return r;
    }
    if (nicho === 'motorista' || nicho === 'entregador') {
      const km = n(d.km), consumo = n(d.consumoKmL);
      const combustivel = consumo > 0 ? km / consumo * n(d.precoCombustivel) : 0;
      const manutencao = km * n(d.manutencaoKm);
      const tempo = n(d.tempoMin) / 60 * n(d.valorHora);
      const fixo = fixoRateado(n(d.custosFixosMes), n(d.corridasMes));
      const base = combustivel + manutencao + tempo + fixo;
      const taxas = n(d.taxaApp) + n(d.impostos);
      const r = nucleo(base, taxas, margem, [
        ['Combustível (' + km + ' km)', combustivel],
        ['Manutenção, pneus e desgaste', manutencao],
        ['Seu tempo', tempo],
        ['Parte dos custos fixos do mês', fixo]
      ], { fixoPorVenda: r2(fixo), combustivel: r2(combustivel), manutencao: r2(manutencao) });
      if (!r.erro) r.precoPorKm = km > 0 ? r2(r.preco / km) : 0;
      return r;
    }
    if (nicho === 'calcados') {
      const perdas = Math.min(n(d.perdasPct), 99);
      /* refugo: para sair 1 par bom, produz-se 1/(1-perdas) pares */
      const producao = (n(d.materialPar) + n(d.maoObraPar)) / (1 - perdas / 100);
      const fixo = fixoRateado(n(d.custosFixosMes), n(d.paresMes));
      const base = producao + n(d.embalagemPar) + fixo;
      const taxas = n(d.taxaCartao) + n(d.taxaMarketplace) + n(d.impostos);
      const r = nucleo(base, taxas, margem, [
        ['Material + mão de obra do par', n(d.materialPar) + n(d.maoObraPar)],
        ['Perdas / refugo (' + perdas + '%)', producao - n(d.materialPar) - n(d.maoObraPar)],
        ['Embalagem do par', n(d.embalagemPar)],
        ['Parte dos custos fixos do mês', fixo]
      ], { fixoPorVenda: r2(fixo) });
      if (!r.erro && n(d.tamanhoLote) > 0) {
        r.precoLote = r2(r.preco * n(d.tamanhoLote));
        r.lucroLote = r2(r.lucro * n(d.tamanhoLote));
      }
      return r;
    }
    if (nicho === 'sorvete') {
      const potes = n(d.rendimentoPotes);
      const perdas = Math.min(n(d.perdasPct), 99);
      const batelada = n(d.ingredientesBatelada) + n(d.energiaBatelada);
      const potesBons = potes * (1 - perdas / 100);
      const custoPote = potesBons > 0 ? batelada / potesBons : 0;
      const fixo = fixoRateado(n(d.custosFixosMes), n(d.potesMes));
      const base = custoPote + n(d.embalagemPote) + fixo;
      const taxas = n(d.taxaCartao) + n(d.taxaMarketplace) + n(d.impostos);
      const r = nucleo(base, taxas, margem, [
        ['Ingredientes + energia por pote', custoPote],
        ['Embalagem do pote', n(d.embalagemPote)],
        ['Parte dos custos fixos do mês', fixo]
      ], { fixoPorVenda: r2(fixo), potesBons: r2(potesBons) });
      if (!r.erro && n(d.tamanhoPoteMl) > 0) r.precoPorLitro = r2(r.preco * 1000 / n(d.tamanhoPoteMl));
      return r;
    }
    if (nicho === 'infoproduto') {
      const producaoPorVenda = fixoRateado(n(d.custoProducao), n(d.vendasEsperadas));
      const base = producaoPorVenda + n(d.trafegoPorVenda) + n(d.outrosCustosVenda);
      const taxas = n(d.taxaPlataforma) + n(d.comissaoAfiliado) + n(d.reembolsoPct) + n(d.impostos);
      const r = nucleo(base, taxas, margem, [
        ['Produção rateada por venda', producaoPorVenda],
        ['Tráfego / anúncio por venda', n(d.trafegoPorVenda)],
        ['Outros custos por venda', n(d.outrosCustosVenda)]
      ], { fixoPorVenda: r2(producaoPorVenda), producaoPorVenda: r2(producaoPorVenda) });
      if (!r.erro) {
        /* sobra de cada venda antes de pagar a produção (inclui o lucro) */
        const sobra = r.preco - r.taxasValor - n(d.trafegoPorVenda) - n(d.outrosCustosVenda);
        r.sobraPorVenda = r2(sobra);
        r.vendasParaPagarProducao = (n(d.custoProducao) > 0 && sobra > 0)
          ? Math.ceil(n(d.custoProducao) / sobra) : null;
      }
      return r;
    }
    /* produto físico, serviço e exemplos antigos: mesma conta de sempre */
    const r = precificar(d);
    if (r.erro) return r;
    r.linhas = [
      { rotulo: nicho === 'servico' ? 'Materiais do serviço' : 'Produto / insumos', valor: r2(n(d.custoProduto)) },
      { rotulo: 'Embalagem', valor: r2(n(d.embalagem)) },
      { rotulo: 'Seu tempo (mão de obra)', valor: r.maoDeObra },
      { rotulo: 'Parte dos custos fixos do mês', valor: r.fixoPorVenda },
      { rotulo: nicho === 'servico' ? 'Deslocamento' : 'Frete / entrega', valor: r2(n(d.frete)) }
    ];
    return r;
  }

  const api = { precificar, precificarNicho, porcentagem, equilibrio, cenarios, _n: n };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Precifica = api;
})(typeof window !== 'undefined' ? window : globalThis);
