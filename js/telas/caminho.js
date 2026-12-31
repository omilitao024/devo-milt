// Seu caminho: os dias lidos, os planos e o que ficou marcado. Mostra o que foi feito, nunca o que faltou.
import { app } from '../app.js';
import { calendario, hoje, mesAno, porExtenso, sequencia, somarMeses } from '../datas.js';
import { html, icone } from '../html.js';
import { medidor } from '../partes.js';
import { concluidos, lidos, PLANOS } from '../planos.js';

const quantos = (n, um, varios) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;

export default {
  desenhar({ dados, estado }) {
    const { geral } = dados, dias = Object.keys(geral.dias).sort(), seguidos = sequencia(geral.dias);
    const atual = hoje().slice(0, 7), mes = estado.mes ?? atual, primeiro = (dias[0] ?? hoje()).slice(0, 7);
    const seta = (n, forma, nome, pode) => html`<button class="redondo" data-acao="mes" data-mes="${somarMeses(mes, n)}" aria-label="${nome}"
      ${pode ? '' : html`disabled`}>${icone(forma)}</button>`;
    const andamento = PLANOS.map(p => ({ p, n: lidos(dados, p.id).filter(Boolean).length, fim: concluidos(dados, p.id) })).filter(x => x.n || x.fim);
    const capitulos = Object.keys(geral.capitulos).length, marcados = Object.keys(geral.marcados).length;

    return html`<button class="voltar" data-acao="menu" data-tela="hoje">${icone('atras')}Hoje</button>
    <h1>Seu caminho</h1>
    <p class="frase">${dias.length ? `Você esteve com a Palavra em ${quantos(dias.length, 'dia', 'dias')}.` : 'Seu caminho começa na primeira leitura.'}</p>
    ${seguidos > 1 && html`<p class="nota">Os últimos ${seguidos} foram seguidos.</p>`}

    <section><div class="mes">${seta(-1, 'atras', 'Mês anterior', mes > primeiro)}<h2>${mesAno(`${mes}-01`)}</h2>${seta(1, 'adiante', 'Mês seguinte', mes < atual)}</div>
      <ol class="calendario">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(d => html`<li class="letra" aria-hidden="true">${d}</li>`)}
        ${calendario(mes).map(d => d ? html`<li class="${geral.dias[d] ? 'feito' : ''} ${d === hoje() ? 'hoje' : ''}"><span aria-hidden="true">${+d.slice(8)}</span>${
          geral.dias[d] && html`<span class="oculto">${porExtenso(d)}: leu</span>`}</li>` : html`<li></li>`)}</ol></section>

    ${andamento.length > 0 && html`<section><h2>Planos</h2><ul class="linhas">${andamento.map(({ p, n, fim }) => html`
      <li><div class="lado"><strong>${p.nome}</strong><span>${n === p.dias || (fim && !n) ? 'Concluído' : `${n} de ${p.dias} dias`}</span></div>
        ${medidor(fim && !n ? 1 : n / p.dias)}${fim > 0 && n > 0 && n < p.dias && html`<small>Já lido inteiro ${quantos(fim, 'vez', 'vezes')}.</small>`}</li>`)}</ul></section>`}

    <section><h2>Na Bíblia</h2><ul class="linhas">
      <li><button data-acao="menu" data-tela="biblia"><span>${capitulos ? quantos(capitulos, 'capítulo lido', 'capítulos lidos') : 'Nenhum capítulo inteiro ainda'}</span>${icone('adiante')}</button></li>
      <li><button data-acao="versos"><span>${marcados ? quantos(marcados, 'versículo marcado', 'versículos marcados') : 'Nenhum versículo marcado ainda'}</span>${icone('adiante')}</button></li></ul></section>`;
  },
  acoes: {
    mes: ({ mes }) => { app.estado.mes = mes; return app.desenhar(); },
    versos: () => app.ir('diario', { filtro: 'versos' }),
  },
};
