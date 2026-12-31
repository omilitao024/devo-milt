// O diário: reflexões, orações e versículos marcados, do mais novo para o mais antigo.
import { app } from '../app.js';
import { mostrarRef, posicao, textoDe } from '../biblia.js';
import { diaDoMes, diaSemana, mesAno, porExtenso } from '../datas.js';
import { LUGAR } from '../guarda.js';
import { html, icone, junto } from '../html.js';

const FILTROS = [['tudo', 'Tudo'], ['texto', 'Reflexões'], ['oracao', 'Orações'], ['versos', 'Versículos']];
/** Sem acentos nem maiúsculas, para 'oracao' achar 'Oração'. */
export const simplificar = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const curto = texto => texto.length > 220 ? `${texto.slice(0, 220).trimEnd()}…` : texto;

/** Tudo o que cabe no filtro e na busca, em ordem de data. */
async function itens({ dados, estado }) {
  const { filtro = 'tudo', busca = '' } = estado, procura = simplificar(busca.trim()), lista = [];
  if (filtro !== 'versos') for (const [chave, r] of Object.entries(dados.registros)) {
    const texto = filtro !== 'oracao' ? r.texto?.trim() : '', oracao = filtro !== 'texto' ? r.oracao?.trim() : '';
    if (texto || oracao) lista.push({ data: r.data, chave, r, texto, oracao, tudo: [r.titulo, r.leitura, r.pergunta, texto, oracao].join(' ') });
  }
  if (['tudo', 'versos'].includes(filtro)) lista.push(...await Promise.all(Object.entries(dados.geral.marcados).map(async ([ref, data]) => {
    const texto = await textoDe(ref, dados.geral.simples);
    return { data, ref, texto, tudo: `${mostrarRef(ref)} ${texto}` };
  })));
  return lista.filter(i => simplificar(i.tudo).includes(procura))
    .sort((a, b) => b.data.localeCompare(a.data) || !!a.ref - !!b.ref || (a.ref ? posicao(a.ref) - posicao(b.ref) : 0));
}

const nota = ({ chave, r, texto, oracao }) => html`<button class="escrito" data-acao="ver" data-chave="${chave}"><strong>${junto(r.titulo)}</strong>
  ${r.titulo !== r.leitura && html`<small>${junto(r.leitura)}</small>`}${texto && html`<span>${curto(texto)}</span>`}
  ${oracao && html`<span class="prece">${icone('orar')}<span class="oculto">Oração: </span><span>${curto(oracao)}</span></span>`}</button>`;
const verso = ({ ref, texto }) => html`<button class="escrito citado" data-acao="verso" data-ref="${ref}"><span>${texto}</span><small>${mostrarRef(ref)}</small></button>`;

async function lista(app) {
  const achados = await itens(app), { filtro = 'tudo', busca = '' } = app.estado;
  if (!achados.length) {
    if (busca.trim()) return html`<div class="vazio"><p>Nada encontrado para “${busca.trim()}”.</p></div>`;
    return filtro === 'versos' ? html`<div class="vazio"><p>Durante a leitura, toque em um versículo e escolha Marcar. Ele fica guardado aqui.</p>
        <button class="principal" data-acao="menu" data-tela="biblia">Abrir a Bíblia</button></div>`
      : html`<div class="vazio"><p>${filtro === 'oracao' ? 'As orações que você escrever aparecem aqui.' : 'O que você escrever na reflexão e na oração aparece aqui, para reler depois.'}</p>
        <button class="principal" data-acao="menu" data-tela="hoje">Ir para a leitura de hoje</button></div>`;
  }
  const dias = Map.groupBy ? Map.groupBy(achados, i => i.data) : achados.reduce((m, i) => m.set(i.data, [...m.get(i.data) ?? [], i]), new Map());
  let mes = '';
  return [...dias].map(([data, doDia]) => {
    const novo = mesAno(data) !== mes && (mes = mesAno(data));
    return html`${novo && html`<h2>${novo}</h2>`}<div class="folha-dia"><p><span class="oculto">${porExtenso(data)}</span>
      <b aria-hidden="true">${diaDoMes(data)}</b><small aria-hidden="true">${diaSemana(data).slice(0, 3)}</small></p>
      <div>${doDia.map(i => i.ref ? verso(i) : nota(i))}</div></div>`;
  });
}

let vez = 0;
async function atualizar() { // só a lista, para o teclado não fechar durante a busca
  const minha = ++vez, novo = html`${await lista(app)}`, lugar = document.getElementById('escritos');
  if (minha === vez && lugar) lugar.innerHTML = novo;
}

export default {
  async desenhar(app) {
    const { filtro = 'tudo', busca = '' } = app.estado;
    return html`<h1>Diário</h1>
      <label class="busca">${icone('busca')}<span class="oculto">Procurar no diário</span><input type="search" id="busca" data-digita="busca"
        placeholder="Procurar no diário" value="${busca}" autocomplete="off"></label>
      <div class="filtros" role="group" aria-label="Mostrar">${FILTROS.map(([id, nome]) => html`
        <button data-acao="filtrar" data-filtro="${id}" aria-pressed="${id === filtro}">${nome}</button>`)}</div>
      <div id="escritos">${await lista(app)}</div>`;
  },
  acoes: {
    async filtrar({ filtro }) {
      app.estado.filtro = filtro;
      document.querySelectorAll('[data-acao=filtrar]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filtro === filtro)));
      await atualizar();
    },
    ver({ chave }) {
      const r = app.dados.registros[chave];
      app.abrirFolha(r.titulo, html`<p class="nota">${porExtenso(r.data)}${r.titulo !== r.leitura && html`. ${r.leitura}`}</p>
        <label class="pergunta"><span>${r.pergunta}</span><textarea id="d-texto" rows="5" data-digita="texto" data-chave="${chave}">${r.texto}</textarea></label>
        <label><span>Sua oração</span><textarea id="d-oracao" rows="4" data-digita="oracao" data-chave="${chave}">${r.oracao}</textarea></label>
        <p class="salvo">Salvo ${LUGAR}</p>
        <button class="principal" data-acao="fecharFolha">Pronto</button>`);
    },
  },
  mudancas: {
    busca(campo) { app.estado.busca = campo.value; return atualizar(); },
    texto(campo) { app.dados.registros[campo.dataset.chave].texto = campo.value; app.depois(campo.dataset.chave); },
    oracao(campo) { app.dados.registros[campo.dataset.chave].oracao = campo.value; app.depois(campo.dataset.chave); },
  },
};
