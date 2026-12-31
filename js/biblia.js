// Os textos bíblicos: carrega um livro por vez e entende referências como 'JHN 1:1-18'.
import { LIVROS } from './livros.js';

const guardados = new Map();
const PRIMEIRO_NT = 39; // Mateus

export const indice = codigo => LIVROS.findIndex(l => l[0] === codigo);
export const nome = codigo => LIVROS[indice(codigo)][1];
export const totalCapitulos = codigo => LIVROS[indice(codigo)][2].length;
export const ehNovo = codigo => indice(codigo) >= PRIMEIRO_NT;
export const TOTAL = LIVROS.reduce((s, l) => s + l[2].length, 0);

/** Texto de um livro: { capitulos: [[versículo, ...], ...], titulos? } */
export async function livro(codigo, simples = false) {
  const chave = `${simples && ehNovo(codigo) ? 'simples' : 'livre'}/${codigo}`;
  if (!guardados.has(chave)) {
    const pedido = fetch(`biblia/${chave}.json`).then(r => {
      if (!r.ok) throw new Error();
      return r.json();
    }).catch(() => {
      guardados.delete(chave);
      throw new Error('O texto não carregou. Confira a internet e tente de novo.');
    });
    guardados.set(chave, pedido);
  }
  return guardados.get(chave);
}

/** 'JHN 1:1-18', 'JHN 3:16' ou 'PSA 23' -> { livro, cap, de, ate } */
export function lerRef(ref) {
  const [, codigo, cap, de, ate] = ref.match(/^(\w{3}) (\d+)(?::(\d+)(?:-(\d+))?)?$/);
  const total = LIVROS[indice(codigo)][2][cap - 1];
  return { livro: codigo, cap: +cap, de: +(de ?? 1), ate: +(ate ?? de ?? total) };
}

/** 'JHN 1:1-18' -> 'João 1:1-18' */
export const mostrarRef = ref => {
  const nomeLivro = ref.startsWith('PSA') ? 'Salmo' : nome(ref.slice(0, 3));
  return `${nomeLivro}${ref.slice(3)}`;
};

/** Junta capítulos vizinhos: ['MAT 1', 'MAT 2', 'PSA 3'] -> 'Mateus 1-2 e Salmo 3' */
export function mostrarLeitura(refs) {
  const grupos = [];
  for (const ref of refs) {
    const r = lerRef(ref), ultimo = grupos.at(-1);
    if (ultimo && !ref.includes(':') && ultimo.livro === r.livro && ultimo.fim === r.cap - 1) ultimo.fim = r.cap;
    else grupos.push({ livro: r.livro, ref, inicio: r.cap, fim: r.cap });
  }
  const partes = grupos.map(g => g.fim === g.inicio ? mostrarRef(g.ref) : `${nome(g.livro)} ${g.inicio}-${g.fim}`);
  return partes.length > 1 ? `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}` : partes[0];
}

/** Ordem de um versículo na Bíblia, para pôr uma lista em sequência. */
export const posicao = ref => { const r = lerRef(ref); return indice(r.livro) * 1e6 + r.cap * 1e3 + r.de; };

/** Versículos soltos em uma referência só: ['JHN 1:5', 'JHN 1:6', 'JHN 1:9'] -> 'João 1:5-6, 9' */
export function mostrarVersos(refs) {
  const caps = new Map();
  for (const ref of [...refs].sort((a, b) => posicao(a) - posicao(b))) {
    const [cap, v] = ref.split(':'), grupos = caps.get(cap) ?? [];
    if (grupos.at(-1)?.[1] === v - 1) grupos.at(-1)[1] = +v; else grupos.push([+v, +v]);
    caps.set(cap, grupos);
  }
  return [...caps].map(([cap, grupos]) =>
    `${mostrarRef(cap)}:${grupos.map(([a, b]) => a === b ? a : `${a}-${b}`).join(', ')}`).join('; ');
}

/** O nome da tradução em que o livro está sendo lido. */
export const versao = (codigo, simples) => simples && ehNovo(codigo) ? 'Bíblia Livre Para Todos' : 'Bíblia Livre';

export async function textoDe(ref, simples) {
  const r = lerRef(ref);
  return (await livro(r.livro, simples)).capitulos[r.cap - 1].slice(r.de - 1, r.ate).filter(Boolean).join(' ');
}

/** Tempo de leitura, em minutos: perto de 9 versículos por minuto. */
export const minutos = refs => Math.max(1, Math.round(refs.reduce((s, ref) => {
  const r = lerRef(ref); return s + r.ate - r.de + 1;
}, 0) / 9));
