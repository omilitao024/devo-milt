// Liga tudo: guarda o estado na memória, desenha a tela atual e encaminha os toques.
//
// Cada tela (pasta telas/) exporta um objeto com:
//   desenhar(app)   -> html da tela (pode ser async, se precisar do texto bíblico)
//   acoes           -> funções chamadas por data-acao="nome" (toques)
//   mudancas        -> funções chamadas por data-muda="nome" (campo alterado) ou data-digita="nome"
//   cheia           -> true (ou uma função que responda true) para esconder o topo e o menu
// O que não estiver na tela é procurado nas ações gerais, aqui embaixo e em leitura.js.
import { livro } from './biblia.js';
import { hoje } from './datas.js';
import * as guarda from './guarda.js';
import { html, icone } from './html.js';
import * as leitura from './leitura.js';
import ajustes from './telas/ajustes.js';
import biblia from './telas/biblia.js';
import caminho from './telas/caminho.js';
import devocional from './telas/devocional.js';
import diario from './telas/diario.js';
import entrada from './telas/entrada.js';
import inicio from './telas/hoje.js';
import planos from './telas/planos.js';
import silencio from './telas/silencio.js';

const TELAS = { entrada, hoje: inicio, silencio, devocional, caminho, biblia, planos, diario, ajustes };
const MENU = [['hoje', 'hoje', 'Hoje'], ['biblia', 'livro', 'Bíblia'], ['planos', 'planos', 'Planos'],
  ['diario', 'diario', 'Diário'], ['ajustes', 'ajustes', 'Ajustes']];

const raiz = document.getElementById('app');
const folha = document.getElementById('folha');
const caixaAviso = document.getElementById('aviso');
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
let desenho = 0;
export const MARCA = html`<img class="simbolo" src="marca/simbolo.svg" alt=""><span class="nome">Devo <b>Milt</b></span>`;

export const app = {
  dados: null,
  tela: 'entrada',
  estado: {},   // o que a tela atual quiser lembrar; zera ao trocar de tela
  dia: hoje(),

  /** Vai para outra tela. `historico`: 'nova' cria um passo no botão voltar, 'troca' usa o atual e 'nada' não mexe. */
  async ir(tela, estado = {}, historico = 'nova') {
    let falha = null;
    try { await app.gravarPendente(); } catch (erro) { falha = erro; } // continua na fila; não prende a pessoa na tela
    leitura.soltarVersos();
    Object.assign(app, { tela, estado, dia: hoje() });
    caixaAviso.className = '';
    try {
      if (historico === 'nova') history.pushState({ tela, estado }, '');
      if (historico === 'troca') history.replaceState({ tela, estado }, '');
    } catch { /* sem histórico */ }
    if (!await app.desenhar()) return;
    scrollTo(0, 0);
    const principal = raiz.querySelector('main');
    principal?.setAttribute('tabindex', '-1'); // quem usa leitor de tela ou teclado começa do conteúdo novo
    principal?.focus({ preventScroll: true });
    if (!calmo.matches) principal?.animate({ opacity: [0, 1] }, { duration: 220, easing: 'ease-out' });
    if (falha) app.avisar(falha.message, true);
  },
  async desenhar() {
    const vez = ++desenho, tela = TELAS[app.tela];
    const cheia = typeof tela.cheia === 'function' ? tela.cheia(app) : tela.cheia;
    // Só mostra que está carregando se demorar; quase sempre o texto já está no aparelho.
    const espera = setTimeout(() => raiz.classList.add('carregando'), 250);
    let conteudo;
    try { conteudo = await tela.desenhar(app); }
    catch (erro) { console.error(erro); conteudo = naoAbriu(erro, cheia); }
    finally { clearTimeout(espera); }
    if (vez !== desenho) return false; // outra tela já foi pedida
    raiz.classList.remove('carregando');
    raiz.innerHTML = cheia ? conteudo : moldura(conteudo);
    document.documentElement.style.setProperty('--letra', `${app.dados?.geral.letra ?? 19}px`);
    lido();
    return true;
  },
  /** Grava uma parte dos dados ('geral' ou a chave de um registro). */
  salvar: parte => guarda.salvar(app.dados, parte),

  // Textos digitados são gravados numa pausa, e na hora ao sair da tela. Se a gravação falhar,
  // a parte volta para a fila e o app tenta de novo sozinho.
  pendentes: new Set(),
  depois(parte) {
    app.pendentes.add(parte);
    mostrarSalvo('Salvando…');
    clearTimeout(app.relogio);
    app.relogio = setTimeout(() => executar(app.gravarPendente), 700);
  },
  async gravarPendente() {
    clearTimeout(app.relogio);
    const partes = [...app.pendentes];
    if (!partes.length) return;
    app.pendentes.clear();
    try {
      for (const parte of partes) await app.salvar(parte);
      mostrarSalvo(`Salvo ${guarda.LUGAR}`);
    } catch (erro) {
      partes.forEach(parte => app.pendentes.add(parte));
      mostrarSalvo('Ainda não foi salvo. Vamos tentar de novo.');
      app.relogio = setTimeout(() => app.gravarPendente().catch(() => {}), 8000);
      throw erro;
    }
  },
  salvarJa(parte) { app.pendentes.add(parte); return app.gravarPendente(); },
  avisar(mensagem, erro = false, botao = '') {
    caixaAviso.innerHTML = html`<span>${mensagem}</span>${botao}`;
    caixaAviso.className = erro ? 'visivel erro' : 'visivel';
    clearTimeout(app.relogioAviso);
    app.relogioAviso = setTimeout(() => { caixaAviso.className = ''; }, botao ? 12000 : erro ? 6000 : 2500);
    (folha.open ? folha : document.body).append(caixaAviso); // o aviso precisa ficar por cima do painel
  },
  /** Painel que sobe de baixo. */
  abrirFolha(titulo, conteudo) {
    document.body.append(caixaAviso);
    folha.innerHTML = html`<header><h2>${titulo}</h2>
      <button class="fechar" data-acao="fecharFolha" aria-label="Fechar">${icone('fechar')}</button></header>${conteudo}`;
    if (!folha.open) folha.showModal();
  },
  fecharFolha() { document.body.append(caixaAviso); if (folha.open) folha.close(); },
  confirmar(titulo, texto, botao, aoConfirmar) {
    app.aoConfirmar = aoConfirmar;
    app.abrirFolha(titulo, html`<p>${texto}</p><div class="botoes">
      <button class="perigo" data-acao="confirmado">${botao}</button>
      <button data-acao="fecharFolha">Cancelar</button></div>`);
  },
  async copiar(texto) {
    try { await navigator.clipboard.writeText(texto); }
    catch { throw new Error('Não foi possível copiar.'); }
    app.avisar('Copiado');
  },
};

/** Quando a tela não abre (sem internet na primeira leitura, por exemplo). */
function naoAbriu(erro, cheia) {
  const conteudo = html`<section class="vazio"><h1>Esta página não abriu</h1>
    <p>${erro instanceof TypeError ? 'Algo deu errado aqui dentro. O que você escreveu continua guardado.' : erro.message}</p>
    <button class="principal" data-acao="abrirDeNovo">Tentar de novo</button>
    <button class="discreto" data-acao="menu" data-tela="hoje">Ir para Hoje</button></section>`;
  return cheia ? html`<main class="sozinha">${conteudo}</main>` : conteudo;
}

function mostrarSalvo(texto) { document.querySelectorAll('.salvo').forEach(e => { e.textContent = texto; }); }

/** Quanto da passagem já passou pela tela; enche a barrinha do passo atual. */
function lido() {
  const texto = raiz.querySelector('.sessao .passagem') && raiz.querySelector('.sessao > main');
  if (!texto) return;
  const { top, height } = texto.getBoundingClientRect();
  const parte = Math.min(1, Math.max(0, (innerHeight - top) / height));
  raiz.style.setProperty('--lido', parte.toFixed(3));
}
addEventListener('scroll', lido, { passive: true });

function moldura(conteudo) {
  const aba = app.tela === 'caminho' ? 'hoje' : app.tela;
  return html`<header class="topo">${MARCA}</header>
    <main class="tela-${app.tela}">${conteudo}</main>
    <nav aria-label="Menu">${MENU.map(([tela, forma, nome]) => html`
      <button data-acao="menu" data-tela="${tela}" ${aba === tela ? html`aria-current="page"` : ''}>
        <span class="peca">${icone(aba === tela ? `${forma}-cheio` : forma)}</span>${nome}</button>`)}</nav>`;
}

const acoesGerais = {
  menu: ({ tela }) => app.ir(tela),
  fecharFolha: () => app.fecharFolha(),
  confirmado: () => app.aoConfirmar(),
  abrirDeNovo: () => app.desenhar(),
  recarregar: async () => { await app.gravarPendente(); location.reload(); },
  ...leitura.acoes,
};

// --- Toques e campos -------------------------------------------------------------------

export async function executar(tarefa) {
  try { await tarefa(); }
  catch (erro) { console.error(erro); app.avisar(erro.message || 'Algo deu errado.', true); }
}

document.addEventListener('click', e => {
  if (e.target === folha) return app.fecharFolha(); // tocou fora do painel
  const alvo = e.target.closest('[data-acao]');
  if (!alvo) return;
  const acao = TELAS[app.tela].acoes?.[alvo.dataset.acao] ?? acoesGerais[alvo.dataset.acao];
  executar(() => acao(alvo.dataset, alvo));
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('p[data-acao]')) { e.preventDefault(); e.target.click(); }
});
for (const [evento, atributo] of [['change', 'muda'], ['input', 'digita']]) {
  document.addEventListener(evento, e => {
    const nome = e.target.dataset?.[atributo];
    if (nome) executar(() => (TELAS[app.tela].mudancas?.[nome] ?? leitura.mudancas[nome])(e.target));
  });
}
// Fechar o painel de qualquer jeito (botão, Esc, toque fora) guarda o que foi digitado nele.
folha.addEventListener('close', () => executar(async () => {
  await app.gravarPendente();
  if (app.tela === 'diario') await app.desenhar();
}));
// O botão "voltar" do celular volta uma tela, em vez de fechar o app.
addEventListener('popstate', e => {
  app.fecharFolha();
  if (app.dados && e.state?.tela && e.state.tela !== 'entrada') executar(() => app.ir(e.state.tela, e.state.estado, 'nada'));
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) executar(app.gravarPendente);
  else if (app.dados && app.tela === 'hoje' && app.dia !== hoje()) executar(() => app.ir('hoje', {}, 'nada')); // virou o dia
});

addEventListener('online', () => { app.gravarPendente().catch(() => {}); });
addEventListener('pagehide', () => { app.gravarPendente().catch(() => {}); });

async function iniciar() {
  try {
    app.dados = await guarda.abrir(dados => { // outro aparelho gravou algo
      if (app.pendentes.size) return;
      app.dados = dados;
      const digitando = document.activeElement?.matches('textarea, input');
      if (!folha.open && !digitando && ['hoje', 'caminho', 'planos', 'diario'].includes(app.tela)) executar(app.desenhar);
    });
  } catch (erro) {
    console.error(erro);
    return app.ir('entrada', { falhou: true }, 'nada');
  }
  await app.ir(app.dados.geral.comecou ? 'hoje' : 'entrada', {});
  if (app.dados.geral.comecou) livro(app.dados.geral.ultimo.livro).catch(() => {});
}
app.iniciar = iniciar;

if (!guarda.noClaude && 'serviceWorker' in navigator) {
  const jaTinha = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (jaTinha) app.avisar('Versão nova pronta.', false, html`<button data-acao="recarregar">Atualizar</button>`);
  });
  navigator.serviceWorker.register('sw.js').catch(console.error);
}
executar(iniciar);
