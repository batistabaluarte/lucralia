'use strict';
/* Lucralia — assistentes "Não sei, me ajuda".
   Quem sabe o valor digita direto no campo. Quem não sabe toca no
   botão e o app estima com perguntas fáceis ou valores típicos.
   Toda estimativa é para COMEÇAR: a tela diz isso e a pessoa pode
   ajustar depois, quando souber o valor real. */
(function () {
  const E = window.Precifica.estimadores;
  const BRL = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const NUM = (v, casas) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  const r2 = v => Math.round(v * 100) / 100;

  /* ---------- pecinhas de tela ---------- */
  const campo = (id, rotulo, padrao, ajuda) =>
    `<label class="aj-campo">${rotulo}
       <input data-aj="${id}" inputmode="decimal" type="number" step="any" min="0" value="${padrao ?? ''}" placeholder="0">
       ${ajuda ? `<small>${ajuda}</small>` : ''}</label>`;
  const opcoes = (lista, fmt) =>
    '<div class="aj-opcoes">' + lista.map((o, i) =>
      `<button type="button" class="aj-opcao" data-valor="${o.valor}" data-i="${i}">
         <b>${o.rotulo}</b><span>${fmt(o.valor)}</span>
         ${o.detalhe ? `<small>${o.detalhe}</small>` : ''}</button>`).join('') + '</div>';
  const secao = (titulo, corpo) => `<div class="aj-secao"><h5>${titulo}</h5>${corpo}</div>`;

  /* ---------- definição de cada assistente ----------
     corpo(ctx): HTML dos controles.
     ler(painel, ctx): { valor, texto } da estimativa atual, ou null.
     aplicar: 'set' troca o campo; 'add' soma ao que já está no campo.
     fmt(valor): como mostrar a estimativa. */
  const AJUDAS = {

    manutencao: {
      titulo: 'Manutenção por km',
      intro: 'Todo veículo gasta com pneus, óleo, revisão e peças. Esse gasto dividido pelos km rodados é a manutenção por km — é ela que evita o susto quando o carro quebra.',
      fmt: v => BRL(v) + ' por km',
      corpo: ctx => {
        const tipicas = Object.values(E.MANUTENCAO_TIPICA).map(t =>
          ({ rotulo: t.rotulo, valor: t.porKm, detalhe: t.detalhe }));
        const padrao = ctx.nicho === 'entregador' ? 0.30 : 0.55;
        return secao('Jeito rápido: valor típico do seu veículo',
            opcoes(tipicas, v => BRL(v) + '/km')) +
          secao('Jeito certo: monte com os seus gastos do ano',
            '<div class="aj-grade">' +
            campo('pneusAno', 'Pneus no ano (R$)', ctx.nicho === 'entregador' ? 400 : 1200, 'Jogo de pneus e alinhamento.') +
            campo('oleoRevisaoAno', 'Óleo e revisões no ano (R$)', ctx.nicho === 'entregador' ? 600 : 1500) +
            campo('pecasAno', 'Peças e consertos no ano (R$)', ctx.nicho === 'entregador' ? 800 : 2000, 'Freios, suspensão, bateria… uma média.') +
            campo('outrosAno', 'Outros gastos no ano (R$)', 0, 'Lavagem, acessórios…') +
            campo('kmAno', 'Km que você roda por ano', ctx.nicho === 'entregador' ? 20000 : 30000, 'Olhe o hodômetro ou estime: km por mês × 12.') +
            '</div>') +
          `<p class="aj-dica">Sem ideia nenhuma? Comece com ${BRL(padrao)} por km e ajuste depois.</p>`;
      },
      ler: painel => {
        if (painel.dataset.modo !== 'opcao') {
          const v = id => painel.querySelector(`[data-aj="${id}"]`).value;
          const r = E.manutencaoKmAno({ pneusAno: v('pneusAno'), oleoRevisaoAno: v('oleoRevisaoAno'),
            pecasAno: v('pecasAno'), outrosAno: v('outrosAno'), kmAno: v('kmAno') });
          if (r.erro) return null;
          return { valor: r.porKm, texto: `${BRL(r.totalAno)} de gastos no ano ÷ ${NUM(Number(v('kmAno')), 0)} km = ${BRL(r.porKm)} por km.` };
        }
        const esc = painel.querySelector('.aj-opcao.ativo');
        return esc ? { valor: parseFloat(esc.dataset.valor), texto: 'Valor típico para começar. Quando tiver seus gastos reais, monte pelo segundo jeito.' } : null;
      }
    },

    perdas: {
      titulo: 'Perdas / refugo',
      intro: 'É a parte do que você produz que estraga, quebra, volta em troca ou simplesmente não vende. Se não contar, o preço fica curto.',
      fmt: v => NUM(v, 1) + '% de perdas',
      corpo: ctx => {
        const t = E.PERDAS_TIPICAS[ctx.nicho] || E.PERDAS_TIPICAS.geral;
        return secao('Pergunta fácil',
            '<p class="aj-pergunta">De cada <b>10</b> que você faz, quantos estragam, quebram ou não vendem?</p>' +
            '<div class="aj-grade">' +
            campo('perdidos', 'Quantos se perdem (de cada 10)', 1, 'Pode ser 0,5 se for um a cada 20.') +
            campo('total', 'De cada quantos no total', 10) +
            '</div>') +
          secao('Ou use a faixa típica do seu ramo',
            `<p class="aj-dica">${t.texto}</p>` +
            opcoes([{ rotulo: 'Começar com o típico (' + t.faixa + ')', valor: t.sugerido }], v => NUM(v, 0) + '%'));
      },
      ler: painel => {
        if (painel.dataset.modo === 'opcao') {
          const esc = painel.querySelector('.aj-opcao.ativo');
          return esc ? { valor: parseFloat(esc.dataset.valor), texto: 'Faixa típica do ramo, para começar.' } : null;
        }
        const perdidos = painel.querySelector('[data-aj="perdidos"]').value;
        const total = painel.querySelector('[data-aj="total"]').value;
        const r = E.perdasDeContagem({ perdidos, total });
        if (r.erro) return null;
        return { valor: r.perdasPct, texto: `${perdidos} perdido(s) em cada ${total} = ${NUM(r.perdasPct, 1)}% de perdas.` };
      }
    },

    utilidades: {
      titulo: 'Água, luz e gás',
      intro: 'Quem faz bolo, frango assado, comida ou qualquer produção em casa gasta água, luz do forno e gás sem perceber. Aqui a gente estima esse gasto da fornada/lote inteiro (ou da receita) — ele entra somado no campo, e o app divide pelos que saem de uma vez.',
      aplicar: 'add',
      fmt: v => BRL(v) + ' por lote/receita',
      corpo: () =>
        secao('💡 Luz (forno, fogão elétrico, batedeira…)',
          '<div class="aj-grade">' +
          campo('precoKwh', 'Preço da luz (R$ por kWh)', 0.95, 'Na conta de luz: total ÷ kWh consumidos. Sem saber, use 0,95.') +
          campo('potenciaKw', 'Potência do aparelho (kW)', 2, 'Forno elétrico ≈ 2 · air fryer ≈ 1,5 · batedeira ≈ 0,4.') +
          campo('horasLuz', 'Horas ligado por lote/receita', 1, 'Ex.: fornada de frango 1,5 hora no forno elétrico; bolo assando 50 min ≈ 0,8 hora.') +
          '</div>') +
        secao('🔥 Gás de cozinha',
          '<div class="aj-grade">' +
          campo('precoBotijao', 'Preço do botijão (R$)', 120) +
          campo('horasBotijao', 'Horas que o botijão dura', 60, 'Botijão de 13 kg rende umas 50–70 horas de forno/boca.') +
          campo('horasGas', 'Horas de gás por lote/receita', 1, 'Forno a gás ligado na fornada inteira. Se usa forno elétrico, deixe 0.') +
          '</div>') +
        secao('💧 Água',
          '<div class="aj-grade">' +
          campo('contaAguaMes', 'Conta de água do mês (R$)', 80) +
          campo('parteAguaPct', 'Parte usada na produção (%)', 30, 'Quanto da água da casa vai para o trabalho.') +
          campo('producoesMes', 'Lotes/receitas por mês', 60, 'Quantas fornadas ou receitas você faz no mês.') +
          '</div>'),
      ler: painel => {
        const v = id => painel.querySelector(`[data-aj="${id}"]`).value;
        const r = E.utilidadesPorReceita({ precoKwh: v('precoKwh'), potenciaKw: v('potenciaKw'),
          horasLuz: v('horasLuz'), precoBotijao: v('precoBotijao'), horasBotijao: v('horasBotijao'),
          horasGas: v('horasGas'), contaAguaMes: v('contaAguaMes'),
          parteAguaPct: v('parteAguaPct'), producoesMes: v('producoesMes') });
        return { valor: r.total,
          texto: `Luz ${BRL(r.luz)} + gás ${BRL(r.gas)} + água ${BRL(r.agua)} = ${BRL(r.total)} por lote/receita. Vai somar no campo do lote inteiro, e o app divide pelas unidades.` };
      }
    },

    valorHora: {
      titulo: 'Quanto vale sua hora',
      intro: 'Pense ao contrário: quanto você quer tirar por mês, trabalhando quantas horas? O app divide e acha o valor da sua hora.',
      fmt: v => BRL(v) + ' por hora',
      corpo: () =>
        '<div class="aj-grade">' +
        campo('metaMes', 'Quanto quer tirar por mês (R$)', 3000, 'Seu salário do negócio, limpo para você.') +
        campo('diasSemana', 'Dias de trabalho por semana', 5) +
        campo('horasDia', 'Horas por dia', 8) +
        campo('faturavelDe10', 'De cada 10 horas, quantas são pagas?', 7,
          'O resto é orçamento, deslocamento, espera, rede social… Se tudo é pago, coloque 10.') +
        '</div>',
      ler: painel => {
        const v = id => painel.querySelector(`[data-aj="${id}"]`).value;
        const r = E.valorHoraMeta({ metaMes: v('metaMes'), diasSemana: v('diasSemana'),
          horasDia: v('horasDia'), faturavelDe10: v('faturavelDe10') });
        if (r.erro) return null;
        return { valor: r.valorHora,
          texto: `${BRL(Number(v('metaMes')))} ÷ ${NUM(r.horasPagasMes, 0)} horas pagas no mês = ${BRL(r.valorHora)} por hora.` };
      }
    },

    fixos: {
      titulo: 'Custos fixos do mês',
      intro: 'Marque o que você paga todo mês, vendendo ou não, e ajuste os valores. O app soma tudo para você.',
      fmt: v => BRL(v) + ' por mês',
      corpo: () =>
        '<div class="aj-fixos">' + E.FIXOS_GUIADOS.map(i =>
          `<label class="aj-fixo"><input type="checkbox" data-fixo="${i.id}">
             <span>${i.rotulo}</span>
             <input data-fixo-valor="${i.id}" inputmode="decimal" type="number" step="any" min="0" value="${i.tipico || ''}" placeholder="R$">
           </label>`).join('') + '</div>' +
        '<p class="aj-dica">Os valores são sugestões para começar — troque pelos das suas contas. Quem trabalha em casa pode ratear luz e água: conte só a parte do trabalho.</p>',
      ler: painel => {
        const itens = E.FIXOS_GUIADOS.map(i => ({
          marcado: painel.querySelector(`[data-fixo="${i.id}"]`).checked,
          valor: painel.querySelector(`[data-fixo-valor="${i.id}"]`).value
        }));
        const total = E.somaFixosGuiados(itens);
        const qtd = itens.filter(i => i.marcado).length;
        return qtd ? { valor: total, texto: `${qtd} item(ns) somando ${BRL(total)} por mês.` } : null;
      }
    },

    impostos: {
      titulo: 'Impostos',
      intro: 'Depende da sua situação. Escolha a mais parecida com a sua — é referência para precificar, quem confirma é o contador.',
      fmt: v => NUM(v, 1) + '% de impostos',
      corpo: () => opcoes(E.IMPOSTOS_GUIA.map(i =>
        ({ rotulo: i.rotulo, valor: i.pct, detalhe: i.texto })), v => NUM(v, 0) + '%'),
      ler: painel => {
        const esc = painel.querySelector('.aj-opcao.ativo');
        return esc ? { valor: parseFloat(esc.dataset.valor),
          texto: 'Referência para começar. Confirme seu regime e sua alíquota com o contador.' } : null;
      }
    },

    taxas: {
      titulo: 'Taxa típica',
      intro: 'Valores de referência mais comuns. Taxa muda por contrato e plano: confira na sua maquininha ou plataforma e ajuste se for diferente.',
      fmt: v => NUM(v, 1) + '% de taxa',
      corpo: ctx => opcoes((E.TAXAS_TIPICAS[ctx.grupo] || []).map(t =>
        ({ rotulo: t.rotulo, valor: t.pct })), v => NUM(v, 1).replace(',0', '') + '%'),
      ler: painel => {
        const esc = painel.querySelector('.aj-opcao.ativo');
        return esc ? { valor: parseFloat(esc.dataset.valor),
          texto: 'Referência típica. Confira a taxa do seu contrato — ela pode ser menor ou maior.' } : null;
      }
    },

    margem: {
      titulo: 'Margem saudável',
      intro: 'Margem é o que sobra limpo de cada venda, depois de todos os custos e taxas. Margem muito baixa quebra no primeiro imprevisto; muito alta pode espantar cliente. Veja a faixa do seu ramo:',
      fmt: v => NUM(v, 0) + '% de margem',
      corpo: ctx => {
        const m = E.MARGEM_SUGERIDA[ctx.nicho] || E.MARGEM_SUGERIDA.produto;
        return `<p class="aj-dica"><b>Faixa comum no seu ramo: ${m.faixa}.</b> ${m.texto}</p>` +
          opcoes([
            { rotulo: 'Começar pelo meio da faixa', valor: m.sugerido },
            { rotulo: 'Mais enxuta (preço menor, vende mais)', valor: Math.max(m.sugerido - 10, 10) },
            { rotulo: 'Mais folgada (preço maior, mais lucro por venda)', valor: m.sugerido + 10 }
          ], v => NUM(v, 0) + '%') +
          '<p class="aj-dica">Margem não é promessa de lucro: ela só vira dinheiro se o preço vender e os custos estiverem certos.</p>';
      },
      ler: painel => {
        const esc = painel.querySelector('.aj-opcao.ativo');
        return esc ? { valor: parseFloat(esc.dataset.valor),
          texto: 'Sugestão para começar. Compare com o preço dos concorrentes e ajuste.' } : null;
      }
    },

    consumo: {
      titulo: 'Consumo do veículo',
      intro: 'Consumo é quantos km o veículo faz com 1 litro. Jeito certo de descobrir: encha o tanque, zere o hodômetro parcial, rode uns dias, complete de novo e divida os km pelos litros que entraram.',
      fmt: v => NUM(v, 1) + ' km por litro',
      corpo: () =>
        secao('Descobrir pelo tanque',
          '<div class="aj-grade">' +
          campo('kmRodados', 'Km rodados desde que encheu', 300) +
          campo('litros', 'Litros para completar de novo', 27) +
          '</div>') +
        secao('Ou valor típico',
          opcoes(E.CONSUMO_TIPICO.map(c => ({ rotulo: c.rotulo, valor: c.kmL })),
            v => NUM(v, 0) + ' km/l')),
      ler: painel => {
        if (painel.dataset.modo === 'opcao') {
          const esc = painel.querySelector('.aj-opcao.ativo');
          return esc ? { valor: parseFloat(esc.dataset.valor), texto: 'Valor típico. Meça pelo tanque quando puder: trânsito e ar-condicionado mudam o consumo.' } : null;
        }
        const km = painel.querySelector('[data-aj="kmRodados"]').value;
        const litros = painel.querySelector('[data-aj="litros"]').value;
        const r = E.consumoVeiculo({ kmRodados: km, litros });
        if (r.erro) return null;
        return { valor: r.kmPorLitro, texto: `${NUM(Number(km), 0)} km ÷ ${NUM(Number(litros), 1)} litros = ${NUM(r.kmPorLitro, 1)} km por litro.` };
      }
    },

    combustivel: {
      titulo: 'Preço do combustível',
      intro: 'Preços de referência para começar. O certo é o preço do posto onde você abastece — troque pelo valor da bomba.',
      fmt: v => BRL(v) + ' por litro',
      corpo: () => opcoes(E.COMBUSTIVEL_REFERENCIA.map(c =>
        ({ rotulo: c.rotulo, valor: c.preco })), v => BRL(v) + '/litro'),
      ler: painel => {
        const esc = painel.querySelector('.aj-opcao.ativo');
        return esc ? { valor: parseFloat(esc.dataset.valor),
          texto: 'Referência editável. Confira o preço no seu posto.' } : null;
      }
    },

    rendimento: {
      titulo: 'Rendimento da produção',
      intro: 'Quantos potes saem da batelada? Divida o volume total pelo tamanho do pote. Ex.: 25 litros em potes de 500 ml = 50 potes.',
      fmt: v => NUM(v, 0) + ' potes',
      corpo: () =>
        '<div class="aj-grade">' +
        campo('litrosBatelada', 'Volume total da batelada (litros)', 25, 'Some o que sai da máquina, já pronto.') +
        campo('tamanhoPoteMl', 'Tamanho do pote (ml)', 500, '500 ml = meio litro · 1 litro = 1000 ml.') +
        '</div>' +
        '<p class="aj-dica">Vale para receita também: peso total ÷ peso de cada porção. Ex.: 2 kg de massa em porções de 100 g = 20 porções.</p>',
      ler: painel => {
        const litros = painel.querySelector('[data-aj="litrosBatelada"]').value;
        const ml = painel.querySelector('[data-aj="tamanhoPoteMl"]').value;
        const r = E.rendimentoPotes({ litrosBatelada: litros, tamanhoPoteMl: ml });
        if (r.erro) return null;
        return { valor: r.potes, texto: `${NUM(Number(litros), 1)} litros ÷ potes de ${NUM(Number(ml), 0)} ml = ${r.potes} potes por batelada.` };
      }
    },

    quantidade: {
      titulo: 'Quantidade por mês',
      intro: 'Não precisa acertar de primeira: estime pelo seu ritmo. Quantos você faz ou vende por dia, em quantos dias do mês?',
      fmt: v => NUM(v, 0) + ' por mês',
      corpo: () =>
        '<div class="aj-grade">' +
        campo('porDia', 'Por dia (média)', 3, 'Some dias bons e ruins e tire a média.') +
        campo('diasMes', 'Dias trabalhados no mês', 22, 'Quem trabalha de segunda a sábado: uns 26.') +
        '</div>',
      ler: painel => {
        const porDia = painel.querySelector('[data-aj="porDia"]').value;
        const dias = painel.querySelector('[data-aj="diasMes"]').value;
        const r = E.quantidadeMes({ porDia, diasMes: dias });
        return r.porMes > 0
          ? { valor: r.porMes, texto: `${NUM(Number(porDia), 1)} por dia × ${NUM(Number(dias), 0)} dias = ${r.porMes} por mês.` }
          : null;
      }
    },

    maoObra: {
      titulo: 'Mão de obra por peça/par',
      intro: 'Cronometre quanto tempo leva para fazer um par ou uma peça e multiplique pelo valor da sua hora (ou do funcionário).',
      fmt: v => BRL(v) + ' por peça/par',
      corpo: () =>
        '<div class="aj-grade">' +
        campo('minutos', 'Minutos para fazer um par/peça', 40, 'Some corte, costura, montagem e acabamento.') +
        campo('valorHora', 'Valor da hora de quem faz (R$)', 20, 'Salário + encargos ÷ horas do mês, ou quanto você quer tirar.') +
        '</div>',
      ler: painel => {
        const min = painel.querySelector('[data-aj="minutos"]').value;
        const hora = painel.querySelector('[data-aj="valorHora"]').value;
        const r = E.maoObraPorPeca({ minutos: min, valorHora: hora });
        return { valor: r.porPeca, texto: `${NUM(Number(min), 0)} min × ${BRL(Number(hora))}/hora = ${BRL(r.porPeca)} por peça/par.` };
      }
    },

    trafego: {
      titulo: 'Tráfego por venda',
      intro: 'É quanto o anúncio custa para trazer cada venda: gasto do mês com anúncio dividido pelas vendas que ele trouxe.',
      fmt: v => BRL(v) + ' por venda',
      corpo: () =>
        '<div class="aj-grade">' +
        campo('gastoAnuncioMes', 'Gasto com anúncio no mês (R$)', 1500) +
        campo('vendasMes', 'Vendas que o anúncio traz no mês', 100) +
        '</div>' +
        '<p class="aj-dica">Sem anúncio pago, deixe o campo principal em 0.</p>',
      ler: painel => {
        const gasto = painel.querySelector('[data-aj="gastoAnuncioMes"]').value;
        const vendas = painel.querySelector('[data-aj="vendasMes"]').value;
        const r = E.trafegoPorVenda({ gastoAnuncioMes: gasto, vendasMes: vendas });
        if (r.erro) return null;
        return { valor: r.porVenda, texto: `${BRL(Number(gasto))} ÷ ${NUM(Number(vendas), 0)} vendas = ${BRL(r.porVenda)} por venda.` };
      }
    },

    lote: {
      titulo: 'Quantos saem de uma vez?',
      intro: 'É quantas unidades você produz na mesma fornada, lote ou sessão — por exemplo, 6 frangos assados de uma vez no forno. Com esse número, o app divide o tempo de preparo e o gás/luz/água entre todas elas, e o custo de cada uma cai. Quem faz um por vez deixa 1.',
      fmt: v => NUM(v, 0) + ' de uma vez',
      corpo: () =>
        '<div class="aj-grade">' +
        campo('capacidade', 'Quantos cabem de uma vez?', 6, 'No forno, na mesa, na máquina ou na turma. Ex.: forno que cabe 6 frangos.') +
        campo('costumaFazer', 'Quantos você costuma fazer de uma vez?', 6, 'No seu ritmo normal, sem forçar. Se sempre enche, repita o número de cima.') +
        '</div>' +
        '<p class="aj-dica">Vale o menor dos dois: não adianta caber 10 se você só faz 6 por vez — o tempo e o gás seriam divididos por 10 e o preço sairia curto.</p>',
      ler: painel => {
        const cabe = painel.querySelector('[data-aj="capacidade"]').value;
        const costuma = painel.querySelector('[data-aj="costumaFazer"]').value;
        const r = E.loteDeUmaVez({ capacidade: cabe, costumaFazer: costuma });
        return { valor: r.unidades,
          texto: r.unidades > 1
            ? `${r.unidades} de uma vez: o tempo total e o gás/luz/água do lote serão divididos por ${r.unidades}.`
            : 'Um por vez: sem rateio, a conta fica como sempre foi.' };
      }
    },

    tempoLote: {
      titulo: 'Tempo total do lote',
      intro: 'Some o tempo da produção inteira, não de cada unidade: preparo, o tempo que você fica preso acompanhando o forno ou a máquina, e o acabamento. Depois o app divide esse total pelos que saem de uma vez — 90 minutos para 6 frangos são 15 minutos por frango.',
      fmt: v => NUM(v, 0) + ' minutos no lote inteiro',
      corpo: () =>
        '<div class="aj-grade">' +
        campo('minutosPreparo', 'Minutos de preparo', 30, 'Temperar, montar, cortar… antes de ir ao forno/máquina.') +
        campo('minutosAcompanhando', 'Minutos acompanhando', 45, 'Tempo preso esperando/olhando o forno ou a máquina. Se você faz outra coisa produtiva nesse tempo, conte só parte.') +
        campo('minutosAcabamento', 'Minutos de acabamento e embalar', 15, 'Tirar, esfriar, embalar o lote todo.') +
        '</div>',
      ler: painel => {
        const v = id => painel.querySelector(`[data-aj="${id}"]`).value;
        const r = E.tempoTotalLote({ minutosPreparo: v('minutosPreparo'),
          minutosAcompanhando: v('minutosAcompanhando'), minutosAcabamento: v('minutosAcabamento') });
        if (r.totalMin <= 0) return null;
        return { valor: r.totalMin,
          texto: `${NUM(r.preparo, 0)} de preparo + ${NUM(r.acompanhando, 0)} acompanhando + ${NUM(r.acabamento, 0)} de acabamento = ${NUM(r.totalMin, 0)} minutos no lote inteiro.` };
      }
    }
  };

  /* Qual assistente vai em cada campo da calculadora */
  function ajudaDoCampo(campoId, nicho) {
    switch (campoId) {
      case 'manutencaoKm': return { tipo: 'manutencao' };
      case 'perdasPct': return { tipo: 'perdas' };
      case 'valorHora': return { tipo: 'valorHora' };
      case 'custosFixosMes': return { tipo: 'fixos' };
      case 'impostos': return { tipo: 'impostos' };
      case 'taxaCartao': return { tipo: 'taxas', grupo: 'cartao' };
      case 'taxaMarketplace': return { tipo: 'taxas', grupo: 'marketplace' };
      case 'taxaApp': return { tipo: 'taxas', grupo: nicho === 'entregador' ? 'appEntregador' : 'appMotorista' };
      case 'taxaPlataforma': return { tipo: 'taxas', grupo: 'plataforma' };
      case 'comissaoAfiliado': return { tipo: 'taxas', grupo: 'afiliado' };
      case 'reembolsoPct': return { tipo: 'taxas', grupo: 'reembolso' };
      case 'margem': return { tipo: 'margem' };
      case 'consumoKmL': return { tipo: 'consumo' };
      case 'precoCombustivel': return { tipo: 'combustivel' };
      case 'rendimentoPotes': return { tipo: 'rendimento' };
      case 'energiaBatelada': return { tipo: 'utilidades' };
      case 'unidadesLote': return { tipo: 'lote' };
      case 'tempoMin':
        /* motorista/entregador: tempo da corrida/entrega, sem lote */
        return (nicho === 'produto' || nicho === 'servico') ? { tipo: 'tempoLote' } : null;
      case 'tempoLoteMin': case 'tempoBateladaMin':
        return { tipo: 'tempoLote' };
      case 'utilidadesLote': return { tipo: 'utilidades' };
      case 'maoObraPar': return { tipo: 'maoObra' };
      case 'trafegoPorVenda': return { tipo: 'trafego' };
      case 'vendasMes': case 'corridasMes': case 'palestrasMes':
      case 'paresMes': case 'potesMes': case 'vendasEsperadas':
        return { tipo: 'quantidade' };
      default: return null;
    }
  }

  /* Monta botão + painel embaixo de um campo.
     alvo: elemento <input> que recebe a estimativa.
     aoAplicar: função chamada depois de aplicar (recalcular). */
  function montarAjuda(container, config, alvo, aoAplicar) {
    const def = AJUDAS[config.tipo];
    if (!def) return null;
    const ctx = { nicho: config.nicho, grupo: config.grupo };
    const wrap = document.createElement('div');
    wrap.className = 'ajuda-wrap';
    wrap.innerHTML =
      `<button type="button" class="ajuda-btn">🤔 Não sei, me ajuda</button>
       <div class="ajuda-painel" hidden>
         <h4>💡 ${def.titulo}</h4>
         <p class="ajuda-intro">${def.intro}</p>
         ${def.corpo(ctx)}
         <div class="ajuda-resultado"></div>
         <button type="button" class="ajuda-usar" disabled>Usar este valor</button>
         <p class="ajuda-nota">É uma estimativa para começar. Quando souber o valor real, é só trocar direto no campo.</p>
       </div>
       <p class="ajuda-aplicada" hidden></p>`;
    container.appendChild(wrap);

    const btn = wrap.querySelector('.ajuda-btn');
    const painel = wrap.querySelector('.ajuda-painel');
    const resultado = wrap.querySelector('.ajuda-resultado');
    const usar = wrap.querySelector('.ajuda-usar');
    const aplicada = wrap.querySelector('.ajuda-aplicada');
    let estimativa = null;

    function atualizar() {
      estimativa = def.ler(painel, ctx);
      if (estimativa && isFinite(estimativa.valor)) {
        resultado.innerHTML = `Estimativa: <b>${def.fmt(estimativa.valor)}</b>` +
          (estimativa.texto ? `<br><small>${estimativa.texto}</small>` : '');
        usar.disabled = false;
        usar.textContent = def.aplicar === 'add'
          ? `Somar ${def.fmt(estimativa.valor)} ao campo`
          : `Usar ${def.fmt(estimativa.valor)}`;
      } else {
        resultado.innerHTML = '<small>Escolha uma opção ou preencha as perguntinhas acima.</small>';
        usar.disabled = true;
        usar.textContent = 'Usar este valor';
      }
    }
    btn.addEventListener('click', () => {
      painel.hidden = !painel.hidden;
      btn.textContent = painel.hidden ? '🤔 Não sei, me ajuda' : 'Fechar ajuda';
      if (!painel.hidden) atualizar();
    });
    painel.addEventListener('input', e => {
      /* digitou num campo de montar: essa estimativa manda */
      if (e.target.matches('[data-aj]')) painel.dataset.modo = 'montar';
      if (e.target.matches('[data-fixo-valor]')) {
        const caixa = painel.querySelector(`[data-fixo="${e.target.dataset.fixoValor}"]`);
        if (caixa && parseFloat(e.target.value) > 0) caixa.checked = true;
      }
      atualizar();
    });
    painel.addEventListener('change', atualizar);
    painel.querySelectorAll('.aj-opcao').forEach(op => op.addEventListener('click', () => {
      painel.querySelectorAll('.aj-opcao').forEach(x => x.classList.toggle('ativo', x === op));
      painel.dataset.modo = 'opcao';
      atualizar();
    }));
    usar.addEventListener('click', () => {
      if (!estimativa) return;
      const atual = parseFloat(String(alvo.value).replace(',', '.')) || 0;
      const novo = def.aplicar === 'add' ? atual + estimativa.valor : estimativa.valor;
      alvo.value = r2(novo);
      aplicada.hidden = false;
      aplicada.textContent = '✅ Estimativa aplicada (' + def.fmt(estimativa.valor) +
        '). Ajuste quando souber o valor real.';
      painel.hidden = true;
      btn.textContent = '🤔 Não sei, me ajuda';
      if (aoAplicar) aoAplicar();
    });
    return { abrir: () => { if (painel.hidden) btn.click(); } };
  }

  window.LucraliaAjuda = { ajudaDoCampo, montarAjuda };
})();
