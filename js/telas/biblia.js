// A Bíblia: escolher o livro, o capítulo e ler.
import { app } from '../app.js';
import { ehNovo, indice, nome, TOTAL, totalCapitulos } from '../biblia.js';
import { LIVROS } from '../livros.js';
import { html } from '../html.js';
import { passagem } from '../partes.js';
import { marcarLeitura } from './devocional.js';

const lidosDe = codigo => LIVROS[indice(codigo)][2].filter((_, i) => app.dados.geral.capitulos[`${codigo} ${i + 1}`]).length;

function livros() {
  const { geral } = app.dados, novo = app.estado.novo ?? true, u = geral.ultimo;
  const lidos = Object.keys(geral.capitulos).length;
  return html`<h1>Bíblia</h1>
    <button class="principal" data-acao="abrir" data-livro="${u.livro}" data-cap="${u.cap}">Continuar em ${nome(u.livro)} ${u.cap}</button>
    <div class="escolha">${[[false, 'Antigo Testamento'], [true, 'Novo Testamento']].map(([v, t]) => html`
      <button data-acao="testamento" data-novo="${v ? 1 : ''}" aria-pressed="${v === novo}">${t}</button>`)}</div>
    <ul class="lista livros">${LIVROS.filter(l => ehNovo(l[0]) === novo).map(([codigo, titulo, caps]) => {
      const n = lidosDe(codigo);
      return html`<li><button data-acao="livro" data-livro="${codigo}"><strong>${titulo}</strong>
        <span>${n ? `${n} de ${caps.length}` : caps.length}</span>
        ${n > 0 && html`<span class="medidor"><i style="width:${n / caps.length * 100}%"></i></span>`}</button></li>`;
    })}</ul>
    <p class="nota">${lidos ? `${lidos} de ${TOTAL.toLocaleString('pt-BR')} capítulos lidos.` : 'O número é a quantidade de capítulos de cada livro.'}</p>`;
}

const capitulos = codigo => html`<button class="voltar" data-acao="livros">‹ Livros</button><h1>${nome(codigo)}</h1>
  <div class="capitulos">${Array.from({ length: totalCapitulos(codigo) }, (_, i) => {
    const lido = app.dados.geral.capitulos[`${codigo} ${i + 1}`];
    return html`<button class="${lido ? 'feito' : ''}" data-acao="abrir" data-livro="${codigo}" data-cap="${i + 1}"
      aria-label="Capítulo ${i + 1}${lido ? ', lido' : ''}">${i + 1}</button>`;
  })}</div>
  <p class="nota">Os capítulos lidos ficam acesos.</p>`;

/** Capítulo vizinho, passando de um livro para o outro. */
function vizinho(codigo, cap, passo) {
  if (cap + passo >= 1 && cap + passo <= totalCapitulos(codigo)) return [codigo, cap + passo];
  const outro = LIVROS[indice(codigo) + passo];
  return outro ? [outro[0], passo > 0 ? 1 : outro[2].length] : null;
}

async function capitulo({ livro, cap }) {
  const { geral } = app.dados, lido = geral.capitulos[`${livro} ${cap}`];
  const [antes, depois] = [vizinho(livro, cap, -1), vizinho(livro, cap, 1)];
  const seta = (v, texto) => v ? html`<button data-acao="abrir" data-livro="${v[0]}" data-cap="${v[1]}">${texto(`${nome(v[0])} ${v[1]}`)}</button>` : html`<span></span>`;
  return html`<button class="voltar" data-acao="livro" data-livro="${livro}">‹ Capítulos</button>
    <h1>${nome(livro)} ${cap}</h1>
    ${ehNovo(livro) && html`<div class="escolha">${[[false, 'Bíblia Livre'], [true, 'Linguagem simples']].map(([v, t]) => html`
      <button data-acao="versao" data-simples="${v ? 1 : ''}" aria-pressed="${v === geral.simples}">${t}</button>`)}</div>`}
    ${await passagem(`${livro} ${cap}`, app.dados)}
    ${lido ? html`<p class="faixa">Capítulo lido.</p>` : html`<button class="principal" data-acao="lido">Marcar capítulo como lido</button>`}
    <div class="lado">${seta(antes, t => `‹ ${t}`)}${seta(depois, t => `${t} ›`)}</div>`;
}

export default {
  async desenhar({ estado }) {
    return html`<section>${estado.cap ? await capitulo(estado) : estado.livro ? capitulos(estado.livro) : livros()}</section>`;
  },
  acoes: {
    livros: () => app.ir('biblia', { novo: ehNovo(app.estado.livro) }),
    testamento: ({ novo }) => app.ir('biblia', { novo: !!novo }, false),
    livro: ({ livro }) => app.ir('biblia', { livro }),
    async abrir({ livro, cap }) {
      app.dados.geral.ultimo = { livro, cap: +cap };
      await app.ir('biblia', { livro, cap: +cap });
      await app.salvar('geral');
    },
    async versao({ simples }) {
      app.dados.geral.simples = !!simples;
      await app.desenhar();
      await app.salvar('geral');
    },
    async lido() {
      const { livro, cap } = app.estado;
      marcarLeitura(app.dados, [`${livro} ${cap}`]);
      await app.salvar('geral');
      await app.desenhar();
      app.avisar('Capítulo marcado como lido');
    },
  },
};
