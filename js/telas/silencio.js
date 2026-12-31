// Momento de silêncio: uma pausa opcional antes da leitura. O botão de começar já nasce ativo.
import { app } from '../app.js';
import { cena } from '../partes.js';
import { html } from '../html.js';

const ler = () => app.ir('devocional', { passo: 'ler', n: app.estado.n }, 'troca');

export default {
  cheia: true,
  desenhar: () => html`<main class="silencio">
    <button class="pular" data-acao="ler">Pular</button>${cena()}
    <div><h1>Respire</h1><p>Você não precisa chegar pronto. É só chegar.</p>
      <button class="principal" data-acao="ler">Começar a leitura</button>
      <button class="discreto" data-acao="desligar">Não mostrar mais esta pausa</button></div></main>`,
  acoes: {
    ler,
    async desligar() {
      app.dados.geral.silencio = false;
      await app.salvar('geral');
      await ler();
      app.avisar('Pausa desligada. Ela volta em Ajustes.');
    },
  },
};
