// Primeira experiência: apresenta o app uma única vez e, no navegador, ensina a instalar.
import { app, MARCA } from '../app.js';
import { hoje } from '../datas.js';
import { noClaude } from '../guarda.js';
import { html } from '../html.js';

const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let convite = null; // o Android avisa quando o app pode ser instalado com um toque
addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; if (app.tela === 'entrada') app.desenhar(); });

export const podeInstalar = () => !noClaude && !instalado;
export const comoInstalar = () => convite ? html`<button class="principal" data-acao="instalar">Instalar</button>`
  : iphone ? html`<ol><li>No Safari, toque em <strong>Compartilhar</strong>.</li>
      <li>Escolha <strong>Adicionar à Tela de Início</strong>.</li><li>Abra o Devo Milt pelo novo ícone.</li></ol>`
  : html`<ol><li>No Chrome, abra o menu <strong>⋮</strong>.</li>
      <li>Escolha <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.</li><li>Abra o Devo Milt pelo novo ícone.</li></ol>`;
export async function instalar() {
  convite.prompt();
  const { outcome } = await convite.userChoice;
  convite = null;
  if (outcome === 'accepted') app.avisar('Instalado. Abra pelo ícone na tela inicial.');
  app.desenhar();
}

async function comecar() {
  app.dados.geral.comecou = hoje();
  if (!noClaude) navigator.storage?.persist?.(); // pede ao celular para não apagar os dados sozinho
  await app.salvar('geral');
  await app.ir('hoje');
}

export default {
  cheia: true,
  desenhar({ estado }) {
    if (estado.falhou) return html`<main class="sozinha">${MARCA}<h1>Seus dados não abriram</h1>
      <p>Eles continuam guardados. Confira a internet e tente de novo.</p>
      <button class="principal" data-acao="denovo">Tentar de novo</button></main>`;
    if (estado.instalar) return html`<main class="sozinha">${MARCA}<h1>Instale no seu celular</h1>
      <p>Pelo ícone, suas anotações ficam guardadas dentro do app e a Bíblia abre sem internet.</p>${comoInstalar()}
      <button class="discreto" data-acao="comecar">Continuar no navegador</button></main>`;
    return html`<main class="entrada"><img src="marca/simbolo.svg" alt="">
      <section><h1 class="nome">Devo <b>Milt</b></h1>
        <p class="frase">Um encontro diário com a Palavra.</p>
        <p>Dez minutos por dia: ler uma passagem, refletir, escrever sua resposta e orar. Se um dia escapar, o plano espera por você.</p>
        <button class="principal" data-acao="${podeInstalar() ? 'instrucoes' : 'comecar'}">Começar</button></section></main>`;
  },
  acoes: {
    instalar, comecar,
    instrucoes: () => app.ir('entrada', { instalar: true }),
    denovo: () => app.iniciar(),
  },
};
