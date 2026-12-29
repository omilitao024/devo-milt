// Pedaços de tela usados em mais de um lugar.
import { lerRef, livro, mostrarRef } from './biblia.js';
import { html, icone } from './html.js';

export const PASSOS = [
  { id: 'ler', nome: 'Ler', forma: 'livro', campo: 'leu' },
  { id: 'refletir', nome: 'Refletir', forma: 'refletir', campo: 'refletiu' },
  { id: 'orar', nome: 'Orar', forma: 'orar', campo: 'orou' },
];

/** As três barras do logo do milt Finance, aqui como os três passos do dia. */
export function barras(registro, atual) {
  const proximo = PASSOS.find(p => !registro?.[p.campo])?.id;
  return html`<div class="barras">${PASSOS.map(p => {
    const feito = !!registro?.[p.campo];
    return html`<button class="${feito ? 'feito' : ''} ${(atual ?? proximo) === p.id ? 'vez' : ''}" data-acao="passo" data-passo="${p.id}"
      ${atual === p.id ? html`aria-current="step"` : ''}>
      <span class="barra">${icone(feito ? 'certo' : p.forma)}</span><span>${p.nome}</span><span class="oculto">${feito ? '(feito)' : ''}</span></button>`;
  })}</div>`;
}

/** Um quadradinho por item: 'feito', 'hoje' ou vazio. */
export const quadro = (itens, texto, colunas) => html`<div class="quadro" role="img" aria-label="${texto}"
  style="--colunas:${colunas}">${itens.map(classe => html`<i class="${classe}"></i>`)}</div>`;

/** Os versículos de uma passagem, prontos para tocar e marcar. */
export async function passagem(ref, dados, comTitulo = false) {
  const r = lerRef(ref);
  const conteudo = await livro(r.livro, dados.geral.simples);
  const abertura = r.de === 1 && conteudo.titulos?.[r.cap];
  return html`<article class="passagem">${comTitulo && html`<h2>${mostrarRef(ref)}</h2>`}
    ${abertura && html`<p class="abertura">${abertura}</p>`}
    ${conteudo.capitulos[r.cap - 1].slice(r.de - 1, r.ate).map((texto, i) => {
      const v = `${r.livro} ${r.cap}:${r.de + i}`;
      return texto && html`<p class="verso ${dados.geral.marcados[v] ? 'marcado' : ''}" data-acao="verso" data-ref="${v}"
        role="button" tabindex="0"><sup>${r.de + i}</sup>${texto}</p>`;
    })}</article>`;
}
