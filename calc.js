/* Lucralia — cálculos puros, sem tela.
   Estrutura pronta para depois ligar conta/sincronização: os dados
   salvos têm id e atualizadoEm, e ficam isolados no app.js. */
(function (root) {
  'use strict';
  const n = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : 0; };
  const r2 = v => Math.round(v * 100) / 100;

  /* Calculadora de preço completa.
     Taxas (cartão, marketplace, impostos) e margem são % DO PREÇO DE VENDA.
     preço = custoBase / (1 - taxas% - margem%)
     Produção em lote: quem faz várias unidades de uma vez (ex.: 6
     frangos na mesma fornada) informa unidadesLote e o tempo TOTAL
     do lote; tempo, mão de obra e gás/luz/água do lote são divididos
     pelas unidades. Lote = 1 (ou campo vazio) é a conta de sempre:
     um por vez, sem rateio. Custo do produto, embalagem e frete já
     são por unidade. */
  const loteDe = d => Math.max(Math.floor(n(d && d.unidadesLote)) || 1, 1);
  function precificar(d) {
    d = d || {};
    const lote = loteDe(d);
    const custoProduto = n(d.custoProduto), embalagem = n(d.embalagem);
    const tempoMin = n(d.tempoMin), valorHora = n(d.valorHora);
    const maoDeObraLote = tempoMin / 60 * valorHora;
    const maoDeObra = maoDeObraLote / lote;
    const utilidadesLote = n(d.utilidadesLote);
    const utilidadesPorUnidade = utilidadesLote / lote;
    const custosFixosMes = n(d.custosFixosMes), vendasMes = n(d.vendasMes);
    const fixoPorVenda = vendasMes > 0 ? custosFixosMes / vendasMes : 0;
    const frete = n(d.frete);
    const custoBase = custoProduto + embalagem + maoDeObra + utilidadesPorUnidade + fixoPorVenda + frete;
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
      unidadesLote: lote, tempoMin, tempoPorUnidadeMin: r2(tempoMin / lote),
      maoDeObraLote: r2(maoDeObraLote), maoDeObra: r2(maoDeObra),
      utilidadesLote: r2(utilidadesLote), utilidadesPorUnidade: r2(utilidadesPorUnidade),
      fixoPorVenda: r2(fixoPorVenda), custoBase: r2(custoBase),
      /* totais da fornada/lote inteiro (preço, lucro e custo das N unidades) */
      loteProducao: lote > 1 ? {
        unidades: lote, preco: r2(preco * lote), lucro: r2(lucro * lote),
        custoTotal: r2(custoTotal * lote), custoBase: r2(custoBase * lote)
      } : null,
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
      /* Produção em lote: pares que saem de uma vez dividem o tempo
         total e o gás/luz/água do lote. Se o tempo do lote for
         preenchido, ele manda na mão de obra por par; senão vale o
         campo "mão de obra por par" de sempre. */
      const lote = loteDe(d);
      const tempoLoteMin = n(d.tempoLoteMin);
      const maoObraPar = tempoLoteMin > 0
        ? tempoLoteMin / 60 * n(d.valorHora) / lote
        : n(d.maoObraPar);
      const utilidadesPorPar = n(d.utilidadesLote) / lote;
      const custoProducaoPar = n(d.materialPar) + maoObraPar + utilidadesPorPar;
      /* refugo: para sair 1 par bom, produz-se 1/(1-perdas) pares */
      const producao = custoProducaoPar / (1 - perdas / 100);
      const fixo = fixoRateado(n(d.custosFixosMes), n(d.paresMes));
      const base = producao + n(d.embalagemPar) + fixo;
      const taxas = n(d.taxaCartao) + n(d.taxaMarketplace) + n(d.impostos);
      const linhasCalcados = [
        ['Material do par', n(d.materialPar)],
        [tempoLoteMin > 0 && lote > 1
          ? 'Mão de obra rateada (' + tempoLoteMin + ' min ÷ ' + lote + ' pares)'
          : 'Mão de obra do par', maoObraPar]
      ];
      if (n(d.utilidadesLote) > 0) linhasCalcados.push(
        [lote > 1 ? 'Gás, luz e água do lote ÷ ' + lote + ' pares' : 'Gás, luz e água',
         utilidadesPorPar]);
      linhasCalcados.push(
        ['Perdas / refugo (' + perdas + '%)', producao - custoProducaoPar],
        ['Embalagem do par', n(d.embalagemPar)],
        ['Parte dos custos fixos do mês', fixo]);
      const r = nucleo(base, taxas, margem, linhasCalcados,
        { fixoPorVenda: r2(fixo), unidadesLote: lote,
          maoObraPar: r2(maoObraPar), utilidadesPorPar: r2(utilidadesPorPar) });
      if (!r.erro && n(d.tamanhoLote) > 0) {
        r.precoLote = r2(r.preco * n(d.tamanhoLote));
        r.lucroLote = r2(r.lucro * n(d.tamanhoLote));
      }
      return r;
    }
    if (nicho === 'sorvete') {
      /* A batelada já é o lote: ingredientes, energia e o tempo de
         preparo da produção inteira são divididos pelos potes bons. */
      const potes = n(d.rendimentoPotes);
      const perdas = Math.min(n(d.perdasPct), 99);
      const batelada = n(d.ingredientesBatelada) + n(d.energiaBatelada);
      const tempoBateladaMin = n(d.tempoBateladaMin);
      const maoObraBatelada = tempoBateladaMin / 60 * n(d.valorHora);
      const potesBons = potes * (1 - perdas / 100);
      const custoPote = potesBons > 0 ? batelada / potesBons : 0;
      const maoObraPote = potesBons > 0 ? maoObraBatelada / potesBons : 0;
      const fixo = fixoRateado(n(d.custosFixosMes), n(d.potesMes));
      const base = custoPote + maoObraPote + n(d.embalagemPote) + fixo;
      const taxas = n(d.taxaCartao) + n(d.taxaMarketplace) + n(d.impostos);
      const linhasSorvete = [
        ['Ingredientes + energia da batelada ÷ ' + r2(potesBons) + ' potes bons', custoPote]
      ];
      if (tempoBateladaMin > 0) linhasSorvete.push(
        ['Seu tempo da batelada rateado (' + tempoBateladaMin + ' min ÷ ' + r2(potesBons) + ' potes)',
         maoObraPote]);
      linhasSorvete.push(
        ['Embalagem do pote', n(d.embalagemPote)],
        ['Parte dos custos fixos do mês', fixo]);
      const r = nucleo(base, taxas, margem, linhasSorvete,
        { fixoPorVenda: r2(fixo), potesBons: r2(potesBons),
          maoObraBatelada: r2(maoObraBatelada), maoObraPote: r2(maoObraPote) });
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
    /* produto físico, serviço e exemplos antigos: mesma conta de sempre,
       agora com o rateio do lote quando a pessoa faz vários de uma vez */
    const r = precificar(d);
    if (r.erro) return r;
    const lote = r.unidadesLote;
    r.linhas = [
      { rotulo: nicho === 'servico' ? 'Materiais do serviço (por atendimento)'
                                   : 'Produto / insumos (por unidade)',
        valor: r2(n(d.custoProduto)) },
      { rotulo: 'Embalagem (por unidade)', valor: r2(n(d.embalagem)) },
      { rotulo: lote > 1
          ? 'Seu tempo rateado (' + n(d.tempoMin) + ' min ÷ ' + lote + ' de uma vez)'
          : 'Seu tempo (mão de obra)',
        valor: r.maoDeObra }
    ];
    if (n(d.utilidadesLote) > 0) r.linhas.push({
      rotulo: lote > 1
        ? 'Gás, luz e água do lote ÷ ' + lote
        : 'Gás, luz e água',
      valor: r.utilidadesPorUnidade });
    r.linhas.push(
      { rotulo: 'Parte dos custos fixos do mês', valor: r.fixoPorVenda },
      { rotulo: nicho === 'servico' ? 'Deslocamento' : 'Frete / entrega', valor: r2(n(d.frete)) });
    return r;
  }

  /* ============ Assistentes "Não sei, me ajuda" ============
     Estimativas para a pessoa COMEÇAR quando não sabe um valor.
     São referências típicas/editáveis, não promessa: a tela sempre
     diz isso e a pessoa ajusta depois com os números reais dela. */

  /* Manutenção por km: gastos do ano divididos pelos km do ano. */
  function manutencaoKmAno(d) {
    d = d || {};
    const kmAno = n(d.kmAno);
    const itens = {
      pneus: n(d.pneusAno), oleoRevisao: n(d.oleoRevisaoAno),
      pecas: n(d.pecasAno), outros: n(d.outrosAno)
    };
    const totalAno = itens.pneus + itens.oleoRevisao + itens.pecas + itens.outros;
    if (kmAno <= 0) return { erro: 'Informe quantos km você roda por ano.' };
    return { totalAno: r2(totalAno), porKm: Math.round(totalAno / kmAno * 100) / 100,
             porKmExato: totalAno / kmAno };
  }
  /* Tabela típica de manutenção por km (referência para começar). */
  const MANUTENCAO_TIPICA = {
    bike:        { rotulo: 'Bicicleta', porKm: 0.08, detalhe: 'Pneus, câmara, corrente e freios.' },
    moto:        { rotulo: 'Moto', porKm: 0.30, detalhe: 'Pneus ~R$ 0,08 + óleo/revisão ~R$ 0,07 + peças e relação ~R$ 0,15 por km.' },
    carroPopular:{ rotulo: 'Carro popular', porKm: 0.55, detalhe: 'Pneus ~R$ 0,15 + óleo/revisão ~R$ 0,15 + peças e desgaste ~R$ 0,25 por km.' },
    carroMaior:  { rotulo: 'Carro maior / SUV', porKm: 0.85, detalhe: 'Pneus ~R$ 0,25 + óleo/revisão ~R$ 0,20 + peças e desgaste ~R$ 0,40 por km.' }
  };

  /* Perdas % a partir da pergunta fácil: de cada X, quantos se perdem? */
  function perdasDeContagem(d) {
    d = d || {};
    const total = n(d.total), perdidos = n(d.perdidos);
    if (total <= 0) return { erro: 'Informe quantos você faz no total.' };
    if (perdidos < 0 || perdidos >= total) return { erro: 'Os que se perdem precisam ser menos que o total.' };
    return { perdasPct: r2(perdidos / total * 100) };
  }
  const PERDAS_TIPICAS = {
    calcados: { faixa: '5% a 10%', sugerido: 8,  texto: 'Fábrica de calçados costuma perder de 5 a 10 em cada 100 pares (defeito, troca, encalhe).' },
    sorvete:  { faixa: '5% a 15%', sugerido: 10, texto: 'Sorvete e açaí perdem com derretimento, quebra de pote e produto que não vende: 5 a 15 em cada 100.' },
    produto:  { faixa: '3% a 10%', sugerido: 5,  texto: 'Comida caseira e produção em geral: 3 a 10 em cada 100 estragam, quebram ou não vendem.' },
    servico:  { faixa: '0% a 5%',  sugerido: 3,  texto: 'Serviço perde pouco material; conte retrabalho e material desperdiçado.' },
    geral:    { faixa: '3% a 10%', sugerido: 5,  texto: 'Produção em geral costuma perder de 3 a 10 em cada 100.' }
  };

  /* Água, luz e gás por receita/produção (o bolo da confeiteira).
     Luz: preço do kWh × potência do aparelho (kW) × horas de uso.
     Gás: preço do botijão ÷ horas que ele dura × horas de uso.
     Água: parte da conta do mês dividida pelas produções do mês. */
  function utilidadesPorReceita(d) {
    d = d || {};
    const luz = n(d.precoKwh) * n(d.potenciaKw) * n(d.horasLuz);
    const gas = n(d.horasBotijao) > 0
      ? n(d.precoBotijao) / n(d.horasBotijao) * n(d.horasGas) : 0;
    const agua = n(d.producoesMes) > 0
      ? n(d.contaAguaMes) * n(d.parteAguaPct) / 100 / n(d.producoesMes) : 0;
    return { luz: r2(luz), gas: r2(gas), agua: r2(agua), total: r2(luz + gas + agua) };
  }
  /* Potências típicas (kW) para a luz do forno/fogão e cia. */
  const POTENCIAS_TIPICAS = [
    { rotulo: 'Forno elétrico', kw: 2.0 },
    { rotulo: 'Air fryer', kw: 1.5 },
    { rotulo: 'Fogão elétrico (uma boca)', kw: 1.2 },
    { rotulo: 'Micro-ondas', kw: 1.2 },
    { rotulo: 'Batedeira', kw: 0.4 },
    { rotulo: 'Freezer / geladeira (rateio)', kw: 0.15 }
  ];

  /* Valor da hora a partir da meta do mês.
     horasPagasMes = dias/semana × horas/dia × 4,33 semanas × parte faturável. */
  function valorHoraMeta(d) {
    d = d || {};
    const horasMes = n(d.diasSemana) * n(d.horasDia) * 4.33;
    const parteFaturavel = n(d.faturavelDe10) > 0 ? Math.min(n(d.faturavelDe10), 10) / 10 : 1;
    const horasPagas = horasMes * parteFaturavel;
    if (horasPagas <= 0) return { erro: 'Informe os dias e as horas que você trabalha.' };
    return { horasMes: r2(horasMes), horasPagasMes: r2(horasPagas),
             valorHora: r2(n(d.metaMes) / horasPagas) };
  }

  /* Custos fixos guiados: soma só dos itens marcados. */
  const FIXOS_GUIADOS = [
    { id: 'aluguel', rotulo: 'Aluguel do ponto / espaço', tipico: 800 },
    { id: 'luz', rotulo: 'Conta de luz', tipico: 150 },
    { id: 'agua', rotulo: 'Conta de água', tipico: 80 },
    { id: 'internet', rotulo: 'Internet', tipico: 100 },
    { id: 'celular', rotulo: 'Celular / plano', tipico: 60 },
    { id: 'contador', rotulo: 'Contador', tipico: 200 },
    { id: 'dasMei', rotulo: 'DAS do MEI / imposto fixo', tipico: 75 },
    { id: 'transporte', rotulo: 'Transporte / combustível fixo', tipico: 200 },
    { id: 'seguro', rotulo: 'Seguro (veículo, ponto…)', tipico: 100 },
    { id: 'outros', rotulo: 'Outros gastos do mês', tipico: 0 }
  ];
  function somaFixosGuiados(itens) {
    let total = 0;
    (itens || []).forEach(i => { if (i && i.marcado) total += n(i.valor); });
    return r2(total);
  }

  /* Quantidade por mês a partir do ritmo: por dia × dias no mês. */
  function quantidadeMes(d) {
    d = d || {};
    return { porMes: Math.round(n(d.porDia) * n(d.diasMes)) };
  }

  /* Consumo do veículo: km rodados ÷ litros para completar o tanque. */
  function consumoVeiculo(d) {
    d = d || {};
    if (n(d.litros) <= 0) return { erro: 'Informe quantos litros entraram para completar.' };
    return { kmPorLitro: r2(n(d.kmRodados) / n(d.litros)) };
  }
  const CONSUMO_TIPICO = [
    { rotulo: 'Moto', kmL: 35 }, { rotulo: 'Carro popular (gasolina)', kmL: 11 },
    { rotulo: 'Carro popular (etanol)', kmL: 8 }, { rotulo: 'Carro maior / SUV', kmL: 8 }
  ];
  /* Preços de referência do combustível (editáveis, conferir no posto). */
  const COMBUSTIVEL_REFERENCIA = [
    { rotulo: 'Gasolina', preco: 6.20 }, { rotulo: 'Etanol', preco: 4.40 },
    { rotulo: 'Diesel', preco: 6.10 }
  ];

  /* Rendimento: volume da batelada (litros) ÷ tamanho do pote (ml). */
  function rendimentoPotes(d) {
    d = d || {};
    if (n(d.tamanhoPoteMl) <= 0) return { erro: 'Informe o tamanho do pote em ml.' };
    return { potes: Math.floor(n(d.litrosBatelada) * 1000 / n(d.tamanhoPoteMl)) };
  }
  /* Porções: peso total (g) ÷ peso de cada porção (g). */
  function rendimentoPorcoes(d) {
    d = d || {};
    if (n(d.pesoPorcaoG) <= 0) return { erro: 'Informe o peso de cada porção.' };
    return { porcoes: Math.floor(n(d.pesoTotalG) / n(d.pesoPorcaoG)) };
  }

  /* Margem saudável de referência por ramo (não é promessa de lucro). */
  const MARGEM_SUGERIDA = {
    palestrante: { faixa: '30% a 50%', sugerido: 40, texto: 'Palestra vende conhecimento e preparo: margem maior é comum, porque o custo é quase todo o seu tempo.' },
    motorista:   { faixa: '20% a 35%', sugerido: 30, texto: 'Corrida tem muito custo de carro; abaixo de 20% costuma apertar quando vem uma manutenção grande.' },
    entregador:  { faixa: '25% a 40%', sugerido: 35, texto: 'Entrega particular pode mirar um pouco acima do aplicativo, porque o cliente paga pela confiança e pontualidade.' },
    calcados:    { faixa: '30% a 45%', sugerido: 35, texto: 'Indústria e fabricação trabalham com margem maior para aguentar troca, encalhe e prazo de pagamento.' },
    sorvete:     { faixa: '35% a 50%', sugerido: 40, texto: 'Alimento perecível pede margem maior: parte do que produz não vende.' },
    produto:     { faixa: '25% a 40%', sugerido: 35, texto: 'Produto físico caseiro ou revenda: abaixo de 25% qualquer imprevisto come o lucro.' },
    infoproduto: { faixa: '20% a 40%', sugerido: 30, texto: 'Digital tem taxa de plataforma, afiliado e tráfego; a margem é o que sobra depois de tudo isso.' },
    servico:     { faixa: '30% a 50%', sugerido: 40, texto: 'Serviço vende seu tempo e sua habilidade: margem maior é o normal quando o trabalho é bem feito.' }
  };

  /* Taxas típicas de referência (editáveis; conferir contrato/maquininha). */
  const TAXAS_TIPICAS = {
    cartao: [
      { rotulo: 'Pix (direto na sua conta)', pct: 0 },
      { rotulo: 'Débito', pct: 1.5 },
      { rotulo: 'Crédito à vista', pct: 3.5 },
      { rotulo: 'Crédito parcelado (até 12x)', pct: 12 }
    ],
    marketplace: [
      { rotulo: 'Shopee', pct: 16 },
      { rotulo: 'Mercado Livre (anúncio clássico)', pct: 13 },
      { rotulo: 'Mercado Livre (anúncio premium)', pct: 18 },
      { rotulo: 'iFood (plano básico, você entrega)', pct: 12 },
      { rotulo: 'iFood (entrega do iFood)', pct: 27 },
      { rotulo: 'Amazon', pct: 13 }
    ],
    appMotorista: [
      { rotulo: 'Corrida particular direta (sem app)', pct: 0 },
      { rotulo: 'Aplicativo de corrida (média comum)', pct: 25 }
    ],
    appEntregador: [
      { rotulo: 'Entrega particular direta (sem app)', pct: 0 },
      { rotulo: 'Aplicativo de entrega (média comum)', pct: 20 }
    ],
    plataforma: [
      { rotulo: 'Kiwify', pct: 9 },
      { rotulo: 'Hotmart', pct: 10 },
      { rotulo: 'Eduzz', pct: 10 },
      { rotulo: 'Venda direta (Pix, sem plataforma)', pct: 0 }
    ],
    afiliado: [
      { rotulo: 'Sem afiliado', pct: 0 },
      { rotulo: 'Afiliado comum', pct: 30 },
      { rotulo: 'Afiliado forte / lançamento', pct: 50 }
    ],
    reembolso: [
      { rotulo: 'Produto bem avaliado', pct: 3 },
      { rotulo: 'Média comum', pct: 5 },
      { rotulo: 'Começando / tráfego frio', pct: 8 }
    ]
  };

  /* Impostos por situação (referência; contador confirma). */
  const IMPOSTOS_GUIA = [
    { rotulo: 'Sou MEI (pago o DAS fixo todo mês)', pct: 0,
      texto: 'O DAS é valor fixo: coloque ele nos custos fixos do mês (tem assistente lá) e deixe aqui 0%.' },
    { rotulo: 'Simples Nacional — comércio / indústria', pct: 6,
      texto: 'Quem vende produto costuma começar perto de 4% a 6% sobre a venda. Use 6% para não ficar no prejuízo e confirme com o contador.' },
    { rotulo: 'Simples Nacional — serviço', pct: 11,
      texto: 'Serviço no Simples varia bastante (pode ir de 6% a mais de 15%). 11% é um meio-termo para começar; o contador confirma o seu anexo.' },
    { rotulo: 'Ainda informal (sem CNPJ)', pct: 0,
      texto: 'Sem recolhimento por enquanto. Quando formalizar, volte aqui e ajuste — o preço precisa aguentar o imposto.' }
  ];

  /* Tráfego por venda: gasto com anúncio no mês ÷ vendas do mês. */
  function trafegoPorVenda(d) {
    d = d || {};
    if (n(d.vendasMes) <= 0) return { erro: 'Informe quantas vendas o anúncio traz no mês.' };
    return { porVenda: r2(n(d.gastoAnuncioMes) / n(d.vendasMes)) };
  }
  /* Mão de obra por peça/par: minutos × valor da hora ÷ 60. */
  function maoObraPorPeca(d) {
    d = d || {};
    return { porPeca: r2(n(d.minutos) / 60 * n(d.valorHora)) };
  }

  /* Quantos saem de uma vez (lote/fornada): vale o menor entre o que
     cabe (forno, mesa, máquina) e o que a pessoa costuma fazer —
     não adianta caber 10 se ela só faz 6 por vez. Um só preenchido
     já resolve; nenhum = 1 (um por vez). */
  function loteDeUmaVez(d) {
    d = d || {};
    const cabe = Math.floor(n(d.capacidade)), costuma = Math.floor(n(d.costumaFazer));
    if (cabe > 0 && costuma > 0) return { unidades: Math.min(cabe, costuma) };
    if (cabe > 0) return { unidades: cabe };
    if (costuma > 0) return { unidades: costuma };
    return { unidades: 1 };
  }
  /* Tempo total do lote: preparo + tempo preso acompanhando (forno,
     máquina) + acabamento/embalar. É esse total que depois é
     dividido pelas unidades do lote. */
  function tempoTotalLote(d) {
    d = d || {};
    const preparo = n(d.minutosPreparo), acompanhando = n(d.minutosAcompanhando),
          acabamento = n(d.minutosAcabamento);
    return { preparo: r2(preparo), acompanhando: r2(acompanhando),
             acabamento: r2(acabamento),
             totalMin: r2(preparo + acompanhando + acabamento) };
  }

  const estimadores = {
    manutencaoKmAno, MANUTENCAO_TIPICA, perdasDeContagem, PERDAS_TIPICAS,
    utilidadesPorReceita, POTENCIAS_TIPICAS, valorHoraMeta,
    FIXOS_GUIADOS, somaFixosGuiados, quantidadeMes,
    consumoVeiculo, CONSUMO_TIPICO, COMBUSTIVEL_REFERENCIA,
    rendimentoPotes, rendimentoPorcoes, MARGEM_SUGERIDA,
    TAXAS_TIPICAS, IMPOSTOS_GUIA, trafegoPorVenda, maoObraPorPeca,
    loteDeUmaVez, tempoTotalLote
  };

  const api = { precificar, precificarNicho, porcentagem, equilibrio, cenarios, estimadores, _n: n };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Precifica = api;
})(typeof window !== 'undefined' ? window : globalThis);
