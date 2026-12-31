// Hoje: onde a pessoa está no plano e o que fazer agora.
import { app } from '../app.js';
import { minutos, mostrarRef, textoDe } from '../biblia.js';
import { diaDoMes, diaSemana, porExtenso, saudacao, sequencia, somarDias } from '../datas.js';
import { html, icone, junto } from '../html.js';
import { citacao } from '../leitura.js';
import { PASSOS, quadro, trilha } from '../partes.js';
import { diaAtual, diaDoPlano, lidos, plano, registro } from '../planos.js';

const colunas = dias => dias <= 30 ? 15 : dias <= 60 ? 20 : dias <= 90 ? 18 : 28;

export function caminho(dados, id, atual) {
  const feitos = lidos(dados, id), total = feitos.filter(Boolean).length;
  return quadro(feitos.map((f, n) => `${f ? 'feito' : ''} ${n === atual ? 'hoje' : ''}`),
    `${total} de ${feitos.length} dias lidos`, colunas(feitos.length));
}

/** Uma frase curta para o momento. Quem ficou dias fora é recebido, nunca cobrado. */
function recado(dados, dia, r) {
  const { dias } = dados.geral, seguidos = sequencia(dias, dia);
  if (r?.leu && r.refletiu && r.orou) return 'O momento de hoje está completo. Leve um versículo com você.';
  if (r?.leu) return 'Você já leu. Continue de onde parou, quando puder.';
  if (dias[dia]) return 'Você já esteve com a Palavra hoje.';
  if (seguidos) return 'Reserve dez minutos. O plano continua daqui.';
  return Object.keys(dias).length ? 'Que bom ter você aqui. O plano ficou no mesmo lugar, esperando.' : 'Dez minutos bastam para começar.';
}

function semana(dados, dia) {
  const seguidos = sequencia(dados.geral.dias, dia);
  return html`<section><div class="lado"><h2>${seguidos > 1 ? `${seguidos} dias seguidos` : 'Sua semana'}</h2>
      <button class="ligacao" data-acao="menu" data-tela="caminho">Seu caminho${icone('adiante')}</button></div>
    <ol class="semana">${Array.from({ length: 7 }, (_, i) => somarDias(dia, i - 6)).map(d => html`
      <li class="${dados.geral.dias[d] ? 'feito' : ''} ${d === dia ? 'hoje' : ''}"><small aria-hidden="true">${diaSemana(d).slice(0, 3)}</small>
        <span aria-hidden="true">${diaDoMes(d)}</span><span class="oculto">${diaSemana(d)}, ${diaDoMes(d)}${dados.geral.dias[d] ? ': leu' : ''}</span></li>`)}</ol></section>`;
}

const cumprimento = dia => html`<header class="cumprimento"><p>${saudacao()}</p><small>${porExtenso(dia)}</small></header>`;

export default {
  async desenhar({ dados, dia, estado }) {
    const { geral } = dados, p = plano(geral.plano);
    const n = diaAtual(dados, p.id, dia, estado.adiantar);
    if (n === null) return html`${cumprimento(dia)}<section class="pagina"><h1>Você terminou ${p.nome}</h1>
        <p>Foram ${p.dias} dias de leitura. Escolha o próximo plano quando quiser.</p>
        <button class="principal" data-acao="menu" data-tela="planos">Escolher o próximo</button></section>${semana(dados, dia)}`;

    const d = diaDoPlano(p.id, n), r = registro(dados, p.id, n);
    const proximo = PASSOS.find(x => !r?.[x.campo]);
    return html`${cumprimento(dia)}
    <section class="pagina">
      <p>Dia ${n + 1} de ${p.dias}</p>
      <div><h1 class="${d.titulo.length > 24 ? 'longo' : ''}">${junto(d.titulo)}</h1>
        <p>${d.autoral && html`${junto(d.leitura)}<br>`}${minutos(d.ler)} min de leitura</p></div>
      ${trilha(r)}
      <button class="principal" data-acao="passo" data-passo="${proximo?.id ?? 'ler'}">${!proximo ? 'Rever a leitura'
        : proximo.id === 'ler' ? 'Começar a leitura' : proximo.id === 'refletir' ? 'Continuar a refletir' : 'Continuar para orar'}</button></section>
    <p class="recado">${recado(dados, dia, r)}</p>
    ${!proximo && n + 1 < p.dias && html`<button data-acao="adiantar">Ler também o próximo dia</button>`}

    ${d.verso && html`<section class="guardar"><h2>Para guardar hoje</h2>
      <blockquote class="palavra">${await textoDe(d.verso, geral.simples)}</blockquote>
      <div class="lado"><span>${mostrarRef(d.verso)}</span>
        <button class="ligacao" data-acao="guardar" data-ref="${d.verso}">${icone('copiar')}Copiar</button></div></section>`}

    ${semana(dados, dia)}
    ${!geral.lembrete && html`<section class="chamada"><h2>Escolha um horário fixo</h2>
      <p>Ler sempre no mesmo momento é o que mais ajuda o hábito a pegar.</p>
      <button data-acao="menu" data-tela="ajustes">Criar lembrete</button></section>`}`;
  },
  acoes: {
    passo({ passo }) {
      const { geral } = app.dados, n = diaAtual(app.dados, geral.plano, app.dia, app.estado.adiantar);
      // A pausa aparece uma vez por dia, só antes de uma leitura nova.
      if (passo === 'ler' && geral.silencio && app.pausa !== app.dia && !registro(app.dados, geral.plano, n)?.leu) {
        app.pausa = app.dia;
        return app.ir('silencio', { n });
      }
      return app.ir('devocional', { passo, n });
    },
    adiantar: () => app.ir('hoje', { adiantar: true }),
    guardar: async ({ ref }) => app.copiar(await citacao([ref])),
  },
};
