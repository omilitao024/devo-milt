// O que se faz com o texto bíblico aberto: escolher versículos, marcar, copiar, compartilhar e ajustar a letra.
// Vale igual no devocional e na aba Bíblia.
import { app } from './app.js';
import { mostrarVersos, posicao, textoDe, versao } from './biblia.js';
import { hoje } from './datas.js';
import { noClaude } from './guarda.js';
import { html, icone } from './html.js';

const escolhidos = new Set();
const barra = Object.assign(document.createElement('div'), { id: 'barra' });
barra.setAttribute('role', 'region');
barra.setAttribute('aria-label', 'Versículos escolhidos');
document.body.append(barra);

const emOrdem = () => [...escolhidos].sort((a, b) => posicao(a) - posicao(b));
const naTela = ref => document.querySelectorAll(`.verso[data-ref="${ref}"]`);

export async function citacao(refs) {
  const { simples } = app.dados.geral;
  const textos = await Promise.all(refs.map(ref => textoDe(ref, simples)));
  const nomes = [...new Set(refs.map(ref => versao(ref.slice(0, 3), simples)))].join(' e ');
  return `"${textos.join(' ')}"\n${mostrarVersos(refs)}, ${nomes}`;
}
export const podeEnviar = () => !noClaude && !!navigator.share;
async function enviar(refs) {
  const text = await citacao(refs);
  try { await navigator.share({ text }); } catch { /* a pessoa desistiu */ }
}

export function soltarVersos() {
  for (const ref of escolhidos) naTela(ref).forEach(v => { v.classList.remove('escolhido'); v.setAttribute('aria-pressed', 'false'); });
  escolhidos.clear();
  barra.className = '';
  barra.inert = true;
}
soltarVersos();

function mostrarBarra() {
  if (!escolhidos.size) return soltarVersos();
  const refs = emOrdem(), marcados = refs.every(ref => app.dados.geral.marcados[ref]);
  const botao = (acao, forma, nome) => html`<button data-acao="${acao}">${icone(forma)}${nome}</button>`;
  barra.innerHTML = html`<div><strong>${mostrarVersos(refs)}</strong>
      <button class="fechar" data-acao="soltarVersos" aria-label="Soltar versículos">${icone('fechar')}</button></div>
    <div>${botao('marcarEscolhidos', marcados ? 'marcador-cheio' : 'marcador', marcados ? 'Tirar marca' : 'Marcar')}
      ${botao('copiarEscolhidos', 'copiar', 'Copiar')}${podeEnviar() && botao('enviarEscolhidos', 'enviar', 'Compartilhar')}</div>`;
  barra.inert = false;
  barra.className = 'visivel';
}

async function marcar(refs) {
  const { marcados } = app.dados.geral, tirar = refs.every(ref => marcados[ref]);
  for (const ref of refs) {
    if (tirar) delete marcados[ref]; else marcados[ref] ??= hoje();
    // Muda só o versículo na tela, para a leitura não sair do lugar.
    naTela(ref).forEach(v => v.classList.toggle('marcado', !tirar));
  }
  await app.salvar('geral');
  app.avisar(tirar ? 'Marca retirada' : 'Marcado. Está no seu Diário.');
}

/** Painel "Aa": tamanho da letra e tradução, sem sair da leitura. */
function painelLetra() {
  const { letra, simples } = app.dados.geral;
  app.abrirFolha('Texto', html`${campoLetra(letra)}
    <div><p class="rotulo">Novo Testamento em</p><div class="escolha">${[[false, 'Bíblia Livre'], [true, 'Linguagem simples']].map(([v, t]) => html`
      <button data-acao="versao" data-simples="${v ? 1 : ''}" aria-pressed="${v === simples}">${t}</button>`)}</div></div>`);
}
export const campoLetra = letra => html`<label>Tamanho da letra<span class="letras"><span aria-hidden="true">A</span>
  <input type="range" id="letra" min="16" max="28" step="1" value="${letra}" data-digita="letra" data-muda="gravarLetra"><span aria-hidden="true">A</span></span></label>`;

export const acoes = {
  escolherVerso({ ref }, alvo) {
    const entrou = !escolhidos.delete(ref);
    if (entrou) escolhidos.add(ref);
    alvo.classList.toggle('escolhido', entrou);
    alvo.setAttribute('aria-pressed', String(entrou));
    mostrarBarra();
  },
  soltarVersos,
  async marcarEscolhidos() { const refs = emOrdem(); soltarVersos(); await marcar(refs); },
  async copiarEscolhidos() { await app.copiar(await citacao(emOrdem())); soltarVersos(); },
  async enviarEscolhidos() { await enviar(emOrdem()); soltarVersos(); },

  // Um versículo fora da leitura (no Diário) abre em um painel.
  async verso({ ref }) {
    app.abrirFolha(mostrarVersos([ref]), html`<p class="palavra">${await textoDe(ref, app.dados.geral.simples)}</p>
      <div class="botoes"><button class="principal" data-acao="copiarVerso" data-ref="${ref}">Copiar</button>
        ${podeEnviar() && html`<button data-acao="enviarVerso" data-ref="${ref}">Compartilhar</button>`}
        <button data-acao="lerCapitulo" data-ref="${ref}">Ler o capítulo</button>
        <button class="discreto" data-acao="marcarVerso" data-ref="${ref}">${app.dados.geral.marcados[ref] ? 'Tirar marca' : 'Marcar versículo'}</button></div>`);
  },
  copiarVerso: async ({ ref }) => app.copiar(await citacao([ref])),
  enviarVerso: ({ ref }) => enviar([ref]),
  async marcarVerso({ ref }) { app.fecharFolha(); await marcar([ref]); await app.desenhar(); },
  lerCapitulo({ ref }) {
    app.fecharFolha();
    return app.ir('biblia', { livro: ref.slice(0, 3), cap: +ref.slice(4).split(':')[0] });
  },

  painelLetra,
  async versao({ simples }) {
    app.dados.geral.simples = !!simples;
    const altura = scrollY;
    await app.desenhar();
    scrollTo(0, altura);
    document.querySelectorAll('[data-acao=versao]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.simples === simples)));
    await app.salvar('geral');
  },
};
export const mudancas = {
  letra(campo) { app.dados.geral.letra = +campo.value; document.documentElement.style.setProperty('--letra', `${campo.value}px`); },
  gravarLetra: () => app.salvar('geral'),
};
