// Pedaços de tela usados em mais de um lugar.
import { lerRef, livro, mostrarRef } from './biblia.js';
import { html, icone } from './html.js';

export const PASSOS = [
  { id: 'ler', nome: 'Ler', forma: 'livro', campo: 'leu' },
  { id: 'refletir', nome: 'Refletir', forma: 'refletir', campo: 'refletiu' },
  { id: 'orar', nome: 'Orar', forma: 'orar', campo: 'orou' },
];

/** Os três passos do dia, como um caminho. A estrela da marca mostra onde a pessoa está. */
export function trilha(registro) {
  const proximo = PASSOS.find(p => !registro?.[p.campo])?.id;
  return html`<div class="trilha">${PASSOS.map(p => {
    const feito = !!registro?.[p.campo], vez = proximo === p.id;
    return html`<button class="${feito ? 'feito' : vez ? 'vez' : ''}" data-acao="passo" data-passo="${p.id}">
      <span class="ponto">${icone(feito ? 'certo' : vez ? 'estrela' : p.forma)}</span><span>${p.nome}</span><span class="oculto">${
        feito ? '(feito)' : vez ? '(você está aqui)' : ''}</span></button>`;
  })}</div>`;
}

/** Um quadradinho por item: 'feito', 'hoje' ou vazio. */
export const quadro = (itens, texto, colunas) => html`<div class="quadro" role="img" aria-label="${texto}"
  style="--colunas:${colunas}">${itens.map(classe => html`<i class="${classe}"></i>`)}</div>`;

export const medidor = parte => html`<span class="medidor"><i style="width:${Math.round(parte * 100)}%"></i></span>`;

/** A estrela sobre as páginas abertas: o desenho da marca do tamanho da tela. */
export const cena = () => html`<div class="cena" aria-hidden="true"><i class="brilho">${icone('estrela')}</i><i class="paginas"></i></div>`;

/** Os versículos de uma passagem, prontos para tocar e escolher. */
export async function passagem(ref, dados, comTitulo = false) {
  const r = lerRef(ref);
  const conteudo = await livro(r.livro, dados.geral.simples);
  const abertura = r.de === 1 && conteudo.titulos?.[r.cap];
  return html`<article class="passagem">${comTitulo && html`<h2>${mostrarRef(ref)}</h2>`}
    ${abertura && html`<p class="abertura">${abertura}</p>`}
    ${conteudo.capitulos[r.cap - 1].slice(r.de - 1, r.ate).map((texto, i) => {
      const v = `${r.livro} ${r.cap}:${r.de + i}`;
      return texto && html`<p class="verso ${dados.geral.marcados[v] ? 'marcado' : ''}" data-acao="escolherVerso" data-ref="${v}"
        role="button" tabindex="0" aria-pressed="false"><sup>${r.de + i}</sup>${texto}</p>`;
    })}</article>`;
}
