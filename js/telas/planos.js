// Os planos de leitura: em qual estou, quanto já andei e qual vem depois.
import { app } from '../app.js';
import { html } from '../html.js';
import { medidor } from '../partes.js';
import { diaAtual, diaDoPlano, lidos, PLANOS, plano, tempoMedio } from '../planos.js';
import { caminho } from './hoje.js';

const quantosLidos = id => lidos(app.dados, id).filter(Boolean).length;
const medida = p => `${p.dias} dias, cerca de ${tempoMedio(p.id)} min por dia`;
const andamento = (p, n) => n === p.dias ? 'Concluído' : `${n} de ${p.dias} dias lidos`;

export default {
  desenhar({ dados, dia }) {
    const atual = plano(dados.geral.plano), feitos = quantosLidos(atual.id), n = diaAtual(dados, atual.id, dia);
    return html`<h1>Planos</h1>
    <section class="chamada"><div><p class="objetivo">${atual.objetivo}</p><h2>${atual.nome}</h2></div>
      <p>${atual.sobre}</p><p class="nota">${medida(atual)}</p>
      ${caminho(dados, atual.id, n)}
      <p class="nota">${andamento(atual, feitos)}${n !== null && html`. ${feitos ? 'Você está em' : 'Começa por'} ${diaDoPlano(atual.id, n).titulo}.`}</p>
      ${n !== null && html`<button class="principal" data-acao="menu" data-tela="hoje">${feitos ? 'Continuar' : 'Começar'}</button>`}
      ${feitos > 0 && html`<button class="discreto" data-acao="recomecar">Recomeçar este plano</button>`}</section>
    <section><h2>Outros planos</h2>
      <ul class="lista">${PLANOS.filter(p => p !== atual).map(p => {
        const lido = quantosLidos(p.id);
        return html`<li><button class="plano" data-acao="escolher" data-id="${p.id}"><span class="objetivo">${p.objetivo}</span><strong>${p.nome}</strong>
          <span>${p.sobre}</span><small>${medida(p)}</small>${lido > 0 && html`${medidor(lido / p.dias)}<small>${andamento(p, lido)}</small>`}</button></li>`;
      })}</ul>
      <p class="nota">Troque quando quiser. Cada plano guarda o ponto em que você parou.</p></section>`;
  },
  acoes: {
    escolher({ id }) {
      const p = plano(id), n = quantosLidos(id), proximo = diaAtual(app.dados, id, app.dia);
      app.abrirFolha(p.nome, html`<p>${p.sobre}</p><p class="nota">${medida(p)}.</p>
        ${proximo !== null && html`<p>${n ? `Você parou no dia ${proximo + 1}` : 'O primeiro dia é'}: <strong>${diaDoPlano(id, proximo).titulo}</strong>.</p>`}
        <button class="principal" data-acao="usar" data-id="${id}">${n ? 'Continuar este plano' : 'Começar este plano'}</button>`);
    },
    async usar({ id }) {
      app.dados.geral.plano = id;
      app.fecharFolha();
      await app.salvar('geral');
      await app.ir('hoje');
    },
    recomecar() {
      const { id, nome } = plano(app.dados.geral.plano);
      app.confirmar(`Recomeçar ${nome}?`, 'O plano volta ao primeiro dia. O que você escreveu continua no Diário.', 'Recomeçar', async () => {
        app.dados.geral.voltas[id] = (app.dados.geral.voltas[id] ?? 0) + 1;
        app.fecharFolha();
        await app.salvar('geral');
        await app.desenhar();
      });
    },
  },
};
