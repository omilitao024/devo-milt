// O diário: o que você escreveu e os versículos que marcou.
import { app } from '../app.js';
import { indice, lerRef, mostrarRef, textoDe } from '../biblia.js';
import { mesAno, porExtenso } from '../datas.js';
import { html } from '../html.js';

const escritos = dados => Object.entries(dados.registros).filter(([, r]) => r.texto?.trim() || r.oracao?.trim())
  .sort(([, a], [, b]) => b.data.localeCompare(a.data));

function anotacoes(dados) {
  const lista = escritos(dados);
  if (!lista.length) return html`<p>O que você escrever na reflexão e na oração aparece aqui, para reler depois.</p>
    <button class="principal" data-acao="menu" data-tela="hoje">Ir para o devocional de hoje</button>`;
  let mes = '';
  return lista.map(([chave, r]) => {
    const novoMes = mesAno(r.data) !== mes && (mes = mesAno(r.data));
    return html`${novoMes && html`<h2>${novoMes}</h2>`}
      <button class="nota-diario" data-acao="ver" data-chave="${chave}"><small>${porExtenso(r.data)}</small>
        <strong>${r.titulo}</strong>${r.titulo !== r.leitura && html`<small>${r.leitura}</small>`}
        <span>${(r.texto.trim() || r.oracao.trim()).slice(0, 140)}</span></button>`;
  });
}

async function versiculos(dados) {
  const posicao = ref => { const r = lerRef(ref); return indice(r.livro) * 1e6 + r.cap * 1e3 + r.de; };
  const refs = Object.keys(dados.geral.marcados).sort((a, b) => posicao(a) - posicao(b));
  if (!refs.length) return html`<p>Durante a leitura, toque em um versículo e escolha Marcar. Ele fica guardado aqui.</p>
    <button class="principal" data-acao="menu" data-tela="biblia">Abrir a Bíblia</button>`;
  const textos = await Promise.all(refs.map(ref => textoDe(ref, dados.geral.simples)));
  return refs.map((ref, i) => html`<p class="palavra guardado" data-acao="verso" data-ref="${ref}" role="button" tabindex="0">${textos[i]}
    <small>${mostrarRef(ref)}</small></p>`);
}

export default {
  async desenhar({ dados, estado }) {
    const versos = estado.aba === 'versos';
    return html`<section><h1>Diário</h1>
      <div class="escolha"><button data-acao="aba" data-aba="notas" aria-pressed="${!versos}">Anotações</button>
        <button data-acao="aba" data-aba="versos" aria-pressed="${versos}">Versículos</button></div>
      ${versos ? await versiculos(dados) : anotacoes(dados)}</section>`;
  },
  acoes: {
    aba: ({ aba }) => app.ir('diario', { aba }, false),
    ver({ chave }) {
      const r = app.dados.registros[chave];
      app.abrirFolha(r.titulo, html`<p class="nota">${porExtenso(r.data)}${r.titulo !== r.leitura && html`. ${r.leitura}`}</p>
        <label><span>${r.pergunta}</span><textarea id="d-texto" rows="6" data-digita="texto" data-chave="${chave}">${r.texto}</textarea></label>
        <label><span>Sua oração</span><textarea id="d-oracao" rows="4" data-digita="oracao" data-chave="${chave}">${r.oracao}</textarea></label>
        <button class="principal" data-acao="pronto">Salvar</button>`);
    },
    async pronto() { await app.gravarPendente(); app.fecharFolha(); await app.desenhar(); },
  },
  mudancas: {
    texto(campo) { app.dados.registros[campo.dataset.chave].texto = campo.value; app.depois(campo.dataset.chave); },
    oracao(campo) { app.dados.registros[campo.dataset.chave].oracao = campo.value; app.depois(campo.dataset.chave); },
  },
};
