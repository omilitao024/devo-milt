// Os planos de leitura: em qual estou, quanto falta e qual vem depois.
import { app } from '../app.js';
import { minutos } from '../biblia.js';
import { html } from '../html.js';
import { diaAtual, leituras, lidos, PLANOS, plano } from '../planos.js';
import { caminho } from './hoje.js';

// Os 30 dias têm textos curtos, mas incluem a reflexão escrita.
const media = id => {
  if (id === 'trinta') return 10;
  const d = leituras(id); return Math.round(d.reduce((s, r) => s + minutos(r), 0) / d.length);
};

export default {
  desenhar({ dados, dia }) {
    const atual = plano(dados.geral.plano), feitos = lidos(dados, atual.id).filter(Boolean).length;
    return html`<section><h1>Planos</h1>
      <div class="chamada"><h2>${atual.nome}</h2><p>${atual.sobre}</p>
        ${caminho(dados, atual.id, diaAtual(dados, atual.id, dia))}
        <p class="nota">${feitos} de ${atual.dias} dias lidos.</p>
        ${feitos > 0 && html`<button class="discreto" data-acao="recomecar">Recomeçar este plano</button>`}</div></section>
    <section><h2>Outros planos</h2>
      <ul class="lista">${PLANOS.filter(p => p !== atual).map(p => {
        const n = lidos(dados, p.id).filter(Boolean).length;
        return html`<li><button data-acao="escolher" data-id="${p.id}"><span><strong>${p.nome}</strong><small>${p.sobre}</small></span>
          <span>${n ? `${n} de ${p.dias} dias` : `${p.dias} dias`}<small>${media(p.id)} min por dia</small></span></button></li>`;
      })}</ul>
      <p class="nota">Você pode trocar quando quiser. O andamento de cada plano fica guardado.</p></section>`;
  },
  acoes: {
    escolher({ id }) {
      const p = plano(id), n = lidos(app.dados, id).filter(Boolean).length;
      app.abrirFolha(p.nome, html`<p>${p.sobre}</p><p>${p.dias} dias, cerca de ${media(id)} minutos por dia.</p>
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
