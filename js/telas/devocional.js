// O devocional do dia: ler, refletir, orar.
import { app } from '../app.js';
import { lerRef } from '../biblia.js';
import { hoje, sequencia } from '../datas.js';
import { html, junto } from '../html.js';
import { barras, PASSOS, passagem } from '../partes.js';
import { LIVROS } from '../livros.js';
import { chave, diaDoPlano, plano, registro } from '../planos.js';

const dia = () => diaDoPlano(app.dados.geral.plano, app.estado.n);
const minhaChave = () => chave(app.dados, app.dados.geral.plano, app.estado.n);

/** O registro do dia; é criado só quando há algo para guardar. */
function abrirRegistro() {
  const d = dia();
  return app.dados.registros[minhaChave()] ??= { data: hoje(), titulo: d.titulo, leitura: d.leitura,
    pergunta: d.pergunta, texto: '', oracao: '', leu: false, refletiu: false, orou: false };
}

export function marcarLeitura(dados, refs) {
  dados.geral.dias[hoje()] = true;
  for (const ref of refs) {
    const r = lerRef(ref), versos = LIVROS.find(l => l[0] === r.livro)[2][r.cap - 1];
    if (r.de === 1 && r.ate === versos) dados.geral.capitulos[`${r.livro} ${r.cap}`] = hoje();
  }
}

const TELA = {
  async ler(d) {
    const textos = await Promise.all(d.ler.map(ref => passagem(ref, app.dados, d.ler.length > 1)));
    return html`<h1>${junto(d.titulo)}</h1>${d.autoral && html`<p class="sob">${d.leitura}</p>`}${textos}
      <p class="nota">Toque em um versículo para marcar ou copiar.</p>
      <button class="principal" data-acao="leu">Terminei de ler</button>`;
  },
  refletir: (d, r) => html`<h1>Refletir</h1>
      ${d.reflexao && html`<p class="texto">${d.reflexao}</p>`}
      <label class="pergunta"><span>${d.pergunta}</span>
        <textarea id="texto" rows="6" data-digita="texto" placeholder="Escreva com as suas palavras">${r?.texto}</textarea></label>
      <button class="principal" data-acao="refletiu">Continuar para a oração</button>`,
  orar: (d, r) => html`<h1>Orar</h1>
      <p class="texto">${d.orar}</p>
      <label><span>Sua oração, se quiser escrever</span>
        <textarea id="oracao" rows="6" data-digita="oracao">${r?.oracao}</textarea></label>
      <button class="principal" data-acao="amem">Amém</button>`,
  fim(d) {
    const seguidos = sequencia(app.dados.geral.dias), p = plano(d.plano), falta = p.dias - d.n - 1;
    return html`<div class="amem">${barras(registro(app.dados, d.plano, d.n), 'fim')}
      <h1>${seguidos > 1 ? `${seguidos} dias seguidos` : 'Devocional feito'}</h1>
      <p>${falta ? html`Na próxima leitura: <strong>${diaDoPlano(d.plano, d.n + 1).titulo}</strong>.`
        : html`Este foi o último dia do plano ${p.nome}.`}</p>
      <button class="principal" data-acao="menu" data-tela="hoje">Concluir</button></div>`;
  },
};

export default {
  cheia: true,
  async desenhar({ dados, estado }) {
    const d = dia(), r = registro(dados, d.plano, d.n);
    return html`<div class="sessao ${estado.passo}">
      <header><button class="fechar" data-acao="menu" data-tela="hoje" aria-label="Fechar">×</button>
        ${estado.passo !== 'fim' && html`<ol class="passos">${PASSOS.map(p => html`<li><button data-acao="passo" data-passo="${p.id}"
          class="${r?.[p.campo] ? 'feito' : ''}" ${estado.passo === p.id ? html`aria-current="step"` : ''}><i></i>${p.nome}</button></li>`)}</ol>`}</header>
      <main>${await TELA[estado.passo](d, r)}</main></div>`;
  },
  acoes: {
    passo: ({ passo }) => app.ir('devocional', { ...app.estado, passo }),
    async leu() {
      const r = abrirRegistro();
      if (!r.leu) Object.assign(r, { leu: true, data: hoje() });
      marcarLeitura(app.dados, dia().ler);
      await Promise.all([app.salvar(minhaChave()), app.salvar('geral')]);
      await app.ir('devocional', { ...app.estado, passo: 'refletir' });
    },
    async refletiu() {
      abrirRegistro().refletiu = true;
      app.pendente = null;
      await app.salvar(minhaChave());
      await app.ir('devocional', { ...app.estado, passo: 'orar' });
    },
    async amem() {
      const r = abrirRegistro();
      r.orou = true;
      app.pendente = null;
      await app.salvar(minhaChave());
      const falta = PASSOS.find(p => !r[p.campo]); // pulou algum passo: volta nele
      await app.ir('devocional', { ...app.estado, passo: falta?.id ?? 'fim' });
    },
  },
  mudancas: {
    texto(campo) { abrirRegistro().texto = campo.value; app.depois(minhaChave()); },
    oracao(campo) { abrirRegistro().oracao = campo.value; app.depois(minhaChave()); },
  },
};
