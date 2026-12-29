// Liga tudo: guarda o estado na memória, desenha a tela atual e encaminha os toques.
//
// Cada tela (pasta telas/) exporta um objeto com:
//   desenhar(app)   -> html da tela (pode ser async, se precisar do texto bíblico)
//   acoes           -> funções chamadas por data-acao="nome" (toques)
//   mudancas        -> funções chamadas por data-muda="nome" (campo alterado) ou data-digita="nome"
//   cheia           -> true para esconder o topo e o menu
import { livro, mostrarRef, textoDe } from './biblia.js';
import { hoje } from './datas.js';
import * as guarda from './guarda.js';
import { html, icone } from './html.js';
import ajustes from './telas/ajustes.js';
import biblia from './telas/biblia.js';
import devocional from './telas/devocional.js';
import diario from './telas/diario.js';
import entrada from './telas/entrada.js';
import inicio from './telas/hoje.js';
import planos from './telas/planos.js';

const TELAS = { entrada, hoje: inicio, devocional, biblia, planos, diario, ajustes };
const MENU = [['hoje', 'hoje', 'Hoje'], ['biblia', 'livro', 'Bíblia'], ['planos', 'planos', 'Planos'],
  ['diario', 'diario', 'Diário'], ['ajustes', 'ajustes', 'Ajustes']];

const raiz = document.getElementById('app');
const folha = document.getElementById('folha');
const caixaAviso = document.getElementById('aviso');
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
let desenho = 0;

export const app = {
  dados: null,
  tela: 'entrada',
  estado: {},   // o que a tela atual quiser lembrar; zera ao trocar de tela
  dia: hoje(),

  async ir(tela, estado = {}, empilhar = true) {
    await app.gravarPendente();
    Object.assign(app, { tela, estado, dia: hoje() });
    caixaAviso.className = '';
    if (empilhar) try { history.pushState({ tela, estado }, ''); } catch { /* sem histórico */ }
    if (!await app.desenhar()) return;
    scrollTo(0, 0);
    // O conteúdo entra de leve; o fundo azul fica parado, para a tela não piscar.
    if (!calmo.matches) for (const e of raiz.querySelectorAll('main > :not(.painel), .painel > *')) {
      e.animate({ opacity: [0, 1], transform: ['translateY(6px)', 'none'] }, { duration: 240, easing: 'ease-out' });
    }
  },
  async desenhar() {
    const vez = ++desenho, tela = TELAS[app.tela];
    const conteudo = await tela.desenhar(app);
    if (vez !== desenho) return false; // outra tela já foi pedida
    raiz.innerHTML = tela.cheia ? conteudo : moldura(conteudo);
    document.documentElement.style.setProperty('--letra', `${app.dados?.geral.letra ?? 19}px`);
    return true;
  },
  /** Grava uma parte dos dados ('geral' ou a chave de um registro). */
  salvar: parte => guarda.salvar(app.dados, parte),

  // Textos digitados são gravados numa pausa, e na hora ao sair da tela.
  depois(parte) {
    app.pendente = parte;
    clearTimeout(app.relogio);
    app.relogio = setTimeout(() => executar(app.gravarPendente), 700);
  },
  async gravarPendente() {
    clearTimeout(app.relogio);
    const parte = app.pendente;
    app.pendente = null;
    if (parte) await app.salvar(parte);
  },
  avisar(mensagem, erro = false) {
    caixaAviso.textContent = mensagem;
    caixaAviso.className = erro ? 'visivel erro' : 'visivel';
    clearTimeout(app.relogioAviso);
    app.relogioAviso = setTimeout(() => { caixaAviso.className = ''; }, erro ? 6000 : 2500);
    (folha.open ? folha : document.body).append(caixaAviso); // o aviso precisa ficar por cima do painel
  },
  /** Painel que sobe de baixo. */
  abrirFolha(titulo, conteudo) {
    document.body.append(caixaAviso);
    folha.innerHTML = html`<header><h2>${titulo}</h2>
      <button class="fechar" data-acao="fecharFolha" aria-label="Fechar">×</button></header>${conteudo}`;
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

function moldura(conteudo) {
  return html`<header class="topo"><img class="simbolo" src="marca/simbolo.svg" alt="">
      <span class="nome">Devo Milt</span></header>
    <main class="tela-${app.tela}">${conteudo}</main>
    <nav aria-label="Menu">${MENU.map(([tela, forma, nome]) => html`
      <button data-acao="menu" data-tela="${tela}" ${app.tela === tela ? html`aria-current="page"` : ''}>
        <span class="peca">${icone(app.tela === tela ? `${forma}-cheio` : forma)}</span>${nome}</button>`)}</nav>`;
}

const acoesGerais = {
  menu: ({ tela }) => app.ir(tela),
  fecharFolha: () => app.fecharFolha(),
  confirmado: () => app.aoConfirmar(),
  async verso({ ref }) {
    const marcado = !!app.dados.geral.marcados[ref];
    app.abrirFolha(mostrarRef(ref), html`<p class="palavra">${await textoDe(ref, app.dados.geral.simples)}</p>
      <div class="botoes"><button class="principal" data-acao="marcar" data-ref="${ref}">${marcado ? 'Tirar marca' : 'Marcar versículo'}</button>
        <button data-acao="copiarVerso" data-ref="${ref}">Copiar</button>
        ${!guarda.noClaude && navigator.share && html`<button data-acao="enviarVerso" data-ref="${ref}">Compartilhar</button>`}</div>`);
  },
  async marcar({ ref }) {
    const { marcados } = app.dados.geral;
    if (marcados[ref]) delete marcados[ref]; else marcados[ref] = hoje();
    // Muda só o versículo na tela, para a leitura não sair do lugar.
    document.querySelectorAll(`.verso[data-ref="${ref}"]`).forEach(v => v.classList.toggle('marcado', !!marcados[ref]));
    app.fecharFolha();
    if (['diario', 'hoje'].includes(app.tela)) await app.desenhar();
    await app.salvar('geral');
    app.avisar(marcados[ref] ? 'Marcado. Está no seu Diário.' : 'Marca retirada');
  },
  copiarVerso: async ({ ref }) => app.copiar(await citacao(ref)),
  async enviarVerso({ ref }) {
    try { await navigator.share({ text: await citacao(ref) }); } catch { /* a pessoa desistiu */ }
  },
};
const citacao = async ref => `"${await textoDe(ref, app.dados.geral.simples)}"\n${mostrarRef(ref)}`;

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
    if (nome) executar(() => TELAS[app.tela].mudancas[nome](e.target));
  });
}
// O botão "voltar" do celular volta uma tela, em vez de fechar o app.
addEventListener('popstate', e => {
  app.fecharFolha();
  if (app.dados && e.state?.tela && e.state.tela !== 'entrada') executar(() => app.ir(e.state.tela, e.state.estado, false));
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) executar(app.gravarPendente);
  else if (app.dados && app.tela === 'hoje' && app.dia !== hoje()) executar(() => app.ir('hoje', {}, false)); // virou o dia
});

async function iniciar() {
  try {
    app.dados = await guarda.abrir(dados => { // outro aparelho gravou algo
      if (app.pendente) return;
      app.dados = dados;
      const digitando = document.activeElement?.matches('textarea, input');
      if (!folha.open && !digitando && ['hoje', 'planos', 'diario'].includes(app.tela)) executar(app.desenhar);
    });
  } catch (erro) {
    console.error(erro);
    return app.ir('entrada', { falhou: true }, false);
  }
  await app.ir(app.dados.geral.comecou ? 'hoje' : 'entrada', {});
  if (app.dados.geral.comecou) livro(app.dados.geral.ultimo.livro).catch(() => {});
}
app.iniciar = iniciar;

if (!guarda.noClaude && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);
executar(iniciar);
