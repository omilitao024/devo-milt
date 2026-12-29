// Primeira tela: apresenta o app uma única vez.
import { hoje } from '../datas.js';
import { noClaude } from '../guarda.js';
import { html } from '../html.js';
import { app } from '../app.js';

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

export default {
  cheia: true,
  desenhar({ estado }) {
    return html`<div class="entrada"><header><img class="simbolo" src="marca/simbolo.png" alt="">
        <span class="nome">Devo <b>milt</b></span></header>
      <section>${estado.falhou ? html`<h1>Seus dados não abriram</h1>
          <p>Eles continuam guardados. Confira a internet e tente de novo.</p>
          <button class="principal" data-acao="denovo">Tentar de novo</button>`
        : podeInstalar() && !estado.seguir ? html`<h1>Instale no seu celular</h1>
          <p>Assim suas anotações ficam guardadas dentro do app, e a Bíblia abre sem internet.</p>${comoInstalar()}
          <button class="discreto" data-acao="seguir">Continuar no navegador</button>`
        : html`<h1>Dez minutos por dia com a Bíblia</h1>
          <p>Uma passagem curta para ler, uma pergunta para refletir e uma oração. Se um dia escapar, o plano espera por você.</p>
          <button class="principal" data-acao="comecar">Começar o primeiro dia</button>`}</section></div>`;
  },
  acoes: {
    instalar,
    seguir: () => app.ir('entrada', { seguir: true }),
    denovo: () => app.iniciar(),
    async comecar() {
      app.dados.geral.comecou = hoje();
      if (!noClaude) navigator.storage?.persist?.(); // pede ao celular para não apagar os dados sozinho
      await app.salvar('geral');
      await app.ir('hoje');
    },
  },
};
