// Hoje: a leitura do dia, os três passos e o caminho do plano.
import { app } from '../app.js';
import { minutos, mostrarRef, textoDe } from '../biblia.js';
import { diaSemana, porExtenso, sequencia, somarDias } from '../datas.js';
import { html, junto } from '../html.js';
import { barras, PASSOS, quadro } from '../partes.js';
import { diaAtual, diaDoPlano, lidos, plano, registro } from '../planos.js';

const colunas = dias => dias <= 30 ? 15 : dias <= 60 ? 20 : dias <= 90 ? 18 : 28;

export function caminho(dados, id, atual) {
  const feitos = lidos(dados, id), total = feitos.filter(Boolean).length;
  return quadro(feitos.map((f, n) => `${f ? 'feito' : ''} ${n === atual ? 'hoje' : ''}`),
    `${total} de ${feitos.length} dias lidos`, colunas(feitos.length));
}

function semana(dados, dia) {
  const seguidos = sequencia(dados.geral.dias, dia), leuHoje = dados.geral.dias[dia];
  const jaLeu = Object.keys(dados.geral.dias).length > 0;
  const titulo = seguidos > 1 ? `${seguidos} dias seguidos` : seguidos === 1 && leuHoje ? 'Hoje você leu'
    : seguidos === 1 ? 'Você leu ontem' : jaLeu ? 'Hoje é um bom dia para voltar' : 'Sua primeira semana';
  const texto = leuHoje ? 'A leitura de hoje está feita.' : seguidos ? 'Leia hoje para continuar.'
    : jaLeu ? 'O plano ficou parado no mesmo lugar, esperando você.' : 'Cada dia de leitura acende um quadradinho.';
  return html`<section class="cartao"><h2>${titulo}</h2>
    <ol class="semana">${Array.from({ length: 7 }, (_, i) => somarDias(dia, i - 6)).map(d => html`
      <li class="${dados.geral.dias[d] ? 'feito' : ''} ${d === dia ? 'hoje' : ''}"><i></i>
        <span aria-hidden="true">${diaSemana(d).slice(0, 3)}</span>
        <span class="oculto">${diaSemana(d)}: ${dados.geral.dias[d] ? 'leu' : 'não leu'}</span></li>`)}</ol>
    <p class="nota">${texto}</p></section>`;
}

export default {
  async desenhar({ dados, dia, estado }) {
    const { geral } = dados, p = plano(geral.plano);
    const n = diaAtual(dados, p.id, dia, estado.adiantar);
    if (n === null) return html`<section class="painel fim"><h1>Você terminou ${p.nome}</h1>
        ${caminho(dados, p.id)}
        <p>${p.dias} dias de leitura completos. Escolha o próximo plano para continuar amanhã.</p>
        <button class="principal" data-acao="menu" data-tela="planos">Escolher o próximo plano</button></section>${semana(dados, dia)}`;

    const d = diaDoPlano(p.id, n), r = registro(dados, p.id, n);
    const proximo = PASSOS.find(x => !r?.[x.campo]);
    const temMais = n + 1 < p.dias;
    return html`<section class="painel">
      <p class="data">${porExtenso(dia)}</p>
      <div class="dia"><div><h1>${junto(d.titulo)}</h1>
          <p>${d.autoral && html`${d.leitura}<br>`}leitura de ${minutos(d.ler)} min</p></div>${barras(r)}</div>
      <button class="principal" data-acao="passo" data-passo="${proximo?.id ?? 'ler'}">${!proximo ? 'Rever o devocional de hoje'
        : proximo.id === 'ler' ? 'Começar a leitura' : proximo.id === 'refletir' ? 'Continuar para a reflexão' : 'Continuar para a oração'}</button></section>

    ${d.verso && html`<section class="cartao guardar"><h2>Para guardar hoje</h2>
      <p class="palavra">${await textoDe(d.verso, geral.simples)}</p>
      <div class="lado"><span>${mostrarRef(d.verso)}</span>
        <button data-acao="guardar" data-ref="${d.verso}">Copiar</button></div></section>`}

    ${semana(dados, dia)}
    <section class="cartao">${caminho(dados, p.id, n)}
      <p class="nota">Dia ${n + 1} de ${p.dias} do plano ${p.nome}.</p></section>
    ${!proximo && temMais && html`<button data-acao="adiantar">Ler também o próximo dia</button>`}
    ${!geral.lembrete && html`<section class="chamada"><h2>Escolha um horário fixo</h2>
      <p>Ler sempre no mesmo momento é o que mais ajuda o hábito a pegar. Coloque um lembrete diário no seu calendário.</p>
      <button data-acao="menu" data-tela="ajustes">Criar lembrete</button></section>`}`;
  },
  acoes: {
    passo: ({ passo }) => app.ir('devocional', { passo, n: diaAtual(app.dados, app.dados.geral.plano, app.dia, app.estado.adiantar) }),
    adiantar: () => app.ir('hoje', { adiantar: true }),
    guardar: async ({ ref }) => app.copiar(`"${await textoDe(ref, app.dados.geral.simples)}"\n${mostrarRef(ref)}`),
  },
};
