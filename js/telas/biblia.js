// A Bíblia: escolher o livro, o capítulo e ler.
import { app } from '../app.js';
import { ehNovo, indice, nome, TOTAL, totalCapitulos, versao } from '../biblia.js';
import { LIVROS } from '../livros.js';
import { html, icone } from '../html.js';
import { medidor, passagem } from '../partes.js';
import { soltarVersos } from '../leitura.js';
import { marcarLeitura } from './devocional.js';

// Os grupos de livros, na ordem da Bíblia: [nome, quantos livros].
const GRUPOS = { velho: [['Lei', 5], ['História de Israel', 12], ['Poesia e sabedoria', 5], ['Profetas maiores', 5], ['Profetas menores', 12]],
  novo: [['Evangelhos', 4], ['História da igreja', 1], ['Cartas de Paulo', 13], ['Outras cartas', 8], ['Profecia', 1]] };

const lidosDe = codigo => LIVROS[indice(codigo)][2].filter((_, i) => app.dados.geral.capitulos[`${codigo} ${i + 1}`]).length;

function livros() {
  const { geral } = app.dados, novo = app.estado.novo ?? true, u = geral.ultimo;
  const lidos = Object.keys(geral.capitulos).length;
  const linha = ([codigo, titulo, caps]) => {
    const n = lidosDe(codigo);
    return html`<li><button data-acao="livro" data-livro="${codigo}"><strong>${titulo}</strong>
      <span>${n ? `${n} de ${caps.length}` : caps.length}<span class="oculto"> capítulos</span></span>${n > 0 && medidor(n / caps.length)}</button></li>`;
  };
  const lista = LIVROS.filter(l => ehNovo(l[0]) === novo);
  let i = 0;
  return html`<h1>Bíblia</h1>
    <button class="continuar" data-acao="abrir" data-livro="${u.livro}" data-cap="${u.cap}"><span><small>Continuar em</small>${nome(u.livro)} ${u.cap}</span>${icone('adiante')}</button>
    <div class="escolha">${[[false, 'Antigo Testamento'], [true, 'Novo Testamento']].map(([v, t]) => html`
      <button data-acao="testamento" data-novo="${v ? 1 : ''}" aria-pressed="${v === novo}">${t}</button>`)}</div>
    ${GRUPOS[novo ? 'novo' : 'velho'].map(([grupo, n]) => html`<section class="grupo"><h2>${grupo}</h2>
      <ul class="lista livros">${lista.slice(i, i += n).map(linha)}</ul></section>`)}
    <p class="nota">${lidos ? `${lidos} de ${TOTAL.toLocaleString('pt-BR')} capítulos lidos.` : 'O número é a quantidade de capítulos de cada livro.'}</p>`;
}

const capitulos = codigo => html`<button class="voltar" data-acao="livros">${icone('atras')}Livros</button><h1>${nome(codigo)}</h1>
  <div class="capitulos">${Array.from({ length: totalCapitulos(codigo) }, (_, i) => {
    const lido = app.dados.geral.capitulos[`${codigo} ${i + 1}`];
    return html`<button class="${lido ? 'feito' : ''}" data-acao="abrir" data-livro="${codigo}" data-cap="${i + 1}"
      aria-label="Capítulo ${i + 1}${lido ? ', lido' : ''}">${i + 1}</button>`;
  })}</div>
  <p class="nota">Os capítulos lidos ficam em azul.</p>`;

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
  const texto = await passagem(`${livro} ${cap}`, app.dados);
  const fim = html`${lido ? html`<p class="faixa">Capítulo lido</p>` : html`<button class="principal" data-acao="lido">Marcar capítulo como lido</button>`}
    <div class="lado">${seta(antes, t => html`${icone('atras')}<span>${t}</span>`)}${seta(depois, t => html`<span>${t}</span>${icone('adiante')}`)}</div>`;
  const aa = html`<button class="aa" data-acao="painelLetra" aria-label="Tamanho da letra e tradução">Aa</button>`;
  if (app.estado.imersivo) return html`<div class="sessao imersao"><header>
      <button class="fechar" data-acao="imersao" aria-label="Sair da tela cheia">${icone('fechar')}</button><strong>${nome(livro)} ${cap}</strong>${aa}</header>
    <main>${texto}${fim}</main></div>`;
  return html`<div class="ferramentas"><button class="voltar" data-acao="livro" data-livro="${livro}">${icone('atras')}Capítulos</button>
      ${aa}<button class="redondo" data-acao="imersao" aria-label="Ler em tela cheia">${icone('ampliar')}</button></div>
    <div><h1>${nome(livro)} ${cap}</h1><p class="nota">${versao(livro, geral.simples)}</p></div>${texto}${fim}`;
}

export default {
  cheia: ({ estado }) => !!(estado.cap && estado.imersivo),
  desenhar: ({ estado }) => estado.cap ? capitulo(estado) : estado.livro ? capitulos(estado.livro) : livros(),
  acoes: {
    livros: () => app.ir('biblia', { novo: ehNovo(app.estado.livro) }),
    testamento: ({ novo }) => app.ir('biblia', { novo: !!novo }, 'troca'),
    livro: ({ livro }) => app.ir('biblia', { livro }),
    async abrir({ livro, cap }) {
      app.dados.geral.ultimo = { livro, cap: +cap };
      await app.ir('biblia', { livro, cap: +cap, imersivo: app.estado.imersivo });
      await app.salvar('geral');
    },
    async imersao() {
      const altura = scrollY;
      app.estado.imersivo = !app.estado.imersivo;
      soltarVersos();
      await app.desenhar();
      scrollTo(0, altura);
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
