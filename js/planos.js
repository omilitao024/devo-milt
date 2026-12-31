// Os planos de leitura. O plano anda conforme você lê, e não conforme o calendário:
// quem falta um dia continua de onde parou, sem ficar "atrasado".
import { minutos, mostrarLeitura } from './biblia.js';
import { ORACOES, PERGUNTAS, TRINTA } from './devocionais.js';
import { LIVROS } from './livros.js';

const capitulos = codigos => codigos.flatMap(c => {
  const [codigo, , versos] = LIVROS.find(l => l[0] === c);
  return versos.map((v, i) => ({ ref: `${codigo} ${i + 1}`, versos: v }));
});
const AT = LIVROS.slice(0, 39).map(l => l[0]), NT = LIVROS.slice(39).map(l => l[0]);

/** Reparte capítulos inteiros em `dias`, com quantidades parecidas de versículos e nenhum dia vazio. */
export function repartir(caps, dias) {
  let resto = caps.reduce((s, c) => s + c.versos, 0), i = 0;
  return Array.from({ length: dias }, (_, d) => {
    const alvo = resto / (dias - d), dia = [];
    let soma = 0;
    while (i < caps.length && caps.length - i >= dias - d
      && (!dia.length || d === dias - 1 || (caps.length - i > dias - d - 1 && soma + caps[i].versos / 2 <= alvo))) {
      soma += caps[i].versos; dia.push(caps[i++].ref);
    }
    resto -= soma;
    return dia;
  });
}

const lados = (a, b) => a.map((dia, i) => [...dia, ...b[i]]);

export const PLANOS = [
  { id: 'trinta', objetivo: 'Criar o hábito', nome: 'Primeiros 30 dias', dias: 30,
    sobre: 'Uma passagem curta por dia, com reflexão, pergunta e oração. O melhor começo.',
    montar: () => TRINTA.map(d => [d.ler]) },
  { id: 'evangelhos', objetivo: 'Conhecer Jesus de perto', nome: 'Os quatro Evangelhos', dias: 45,
    sobre: 'A vida de Jesus contada por Mateus, Marcos, Lucas e João.',
    montar: () => repartir(capitulos(['MAT', 'MRK', 'LUK', 'JHN']), 45) },
  { id: 'salmos', objetivo: 'Aprender a orar', nome: 'Salmos e Provérbios', dias: 60,
    sobre: 'Salmos para orar todo dia e, dia sim, dia não, um capítulo de Provérbios.',
    montar: () => { // 31 capítulos de Provérbios: um dia sim, um dia não
      const pro = capitulos(['PRO']);
      return repartir(capitulos(['PSA']), 60).map((dia, i) => [...dia,
        ...pro.slice(Math.floor(i * 31 / 60), Math.floor((i + 1) * 31 / 60)).map(c => c.ref)]);
    } },
  { id: 'novo', objetivo: 'Ver a igreja nascer', nome: 'Novo Testamento', dias: 90,
    sobre: 'De Mateus a Apocalipse, em uns três capítulos por dia.',
    montar: () => repartir(capitulos(NT), 90) },
  { id: 'ano', objetivo: 'Ler a Bíblia inteira', nome: 'A Bíblia em um ano', dias: 365,
    sobre: 'Todo dia, um trecho do Antigo Testamento e outro do Novo Testamento ou dos Salmos.',
    montar: () => lados(repartir(capitulos(AT.filter(c => c !== 'PSA')), 365), repartir(capitulos([...NT, 'PSA']), 365)) },
];

export const plano = id => PLANOS.find(p => p.id === id) ?? PLANOS[0];
const montados = new Map();
export function leituras(id) {
  if (!montados.has(id)) montados.set(id, plano(id).montar());
  return montados.get(id);
}

/** Tudo o que a tela precisa para o dia `n` (de 0 em diante) de um plano. */
export function diaDoPlano(id, n) {
  const ler = leituras(id)[n], proprio = id === 'trinta' ? TRINTA[n] : null;
  return { plano: id, n, ler, leitura: mostrarLeitura(ler),
    titulo: proprio?.titulo ?? mostrarLeitura(ler), autoral: !!proprio,
    verso: proprio?.verso ?? null, reflexao: proprio?.reflexao ?? null,
    pergunta: proprio?.pergunta ?? PERGUNTAS[n % PERGUNTAS.length],
    orar: proprio?.orar ?? ORACOES[n % ORACOES.length] };
}

// --- Andamento. Cada dia feito é um registro 'plano-volta-dia' em dados.registros. ---------

export const chave = (dados, id, n) => `${id}-${dados.geral.voltas[id] ?? 0}-${n}`;
export const registro = (dados, id, n) => dados.registros[chave(dados, id, n)];
export const lidos = (dados, id) => Array.from({ length: plano(id).dias }, (_, n) => !!registro(dados, id, n)?.leu);

/** Dia a mostrar: o que foi lido hoje ou, se hoje ainda não houve leitura, o próximo. null = terminou. */
export function diaAtual(dados, id, hoje, adiantar = false) {
  const feitos = lidos(dados, id);
  if (!adiantar) {
    const deHoje = feitos.findLastIndex((feito, n) => feito && registro(dados, id, n).data === hoje);
    if (deHoje >= 0) return deHoje;
  }
  const proximo = feitos.indexOf(false);
  return proximo < 0 ? null : proximo;
}

/** Quantas vezes o plano foi lido até o fim, contando as voltas anteriores. */
export function concluidos(dados, id) {
  const { dias } = plano(id), porVolta = {};
  for (const [chave, r] of Object.entries(dados.registros)) {
    const [de, volta] = chave.split('-');
    if (de === id && r.leu) porVolta[volta] = (porVolta[volta] ?? 0) + 1;
  }
  return Object.values(porVolta).filter(n => n >= dias).length;
}

// Os 30 dias têm textos curtos, mas incluem a reflexão escrita.
export const tempoMedio = id => id === 'trinta' ? 10
  : Math.round(leituras(id).reduce((s, r) => s + minutos(r), 0) / plano(id).dias);
