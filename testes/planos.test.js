import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { lerRef, minutos, mostrarLeitura, TOTAL } from '../js/biblia.js';
import { sequencia, somarDias, porExtenso } from '../js/datas.js';
import { TRINTA } from '../js/devocionais.js';
import { LIVROS } from '../js/livros.js';
import { completar, dadosValidos, novosDados } from '../js/modelo.js';
import { diaAtual, diaDoPlano, leituras, PLANOS } from '../js/planos.js';

const json = c => JSON.parse(readFileSync(new URL(`../biblia/${c}.json`, import.meta.url)));
const texto = (ref, versao = 'livre') => { const r = lerRef(ref); return json(`${versao}/${r.livro}`).capitulos[r.cap - 1].slice(r.de - 1, r.ate); };

test('a Bíblia está completa: 66 livros, 1.189 capítulos e nenhum versículo vazio', () => {
  assert.equal(readdirSync(new URL('../biblia/livre', import.meta.url)).length, 66);
  assert.equal(TOTAL, 1189);
  let versos = 0;
  for (const [codigo, , caps] of LIVROS) {
    const livro = json(`livre/${codigo}`).capitulos;
    assert.equal(livro.length, caps.length, codigo);
    livro.forEach((c, i) => { assert.equal(c.length, caps[i], `${codigo} ${i + 1}`); assert.ok(c.every(v => v.trim()), `${codigo} ${i + 1}`); versos += c.length; });
  }
  assert.ok(versos >= 31102);
});

test('todo plano tem todos os dias preenchidos e não repete nem pula capítulos', () => {
  const quantos = { evangelhos: 89, salmos: 181, novo: 260, ano: 1189 };
  for (const p of PLANOS) {
    const dias = leituras(p.id);
    assert.equal(dias.length, p.dias, p.id);
    assert.ok(dias.every(d => d.length), p.id);
    if (quantos[p.id]) { const todos = dias.flat(); assert.equal(todos.length, quantos[p.id], p.id); assert.equal(new Set(todos).size, todos.length, p.id); }
    const tempos = dias.map(minutos);
    console.log(p.id, 'minutos por dia:', Math.min(...tempos), 'a', Math.max(...tempos));
  }
});

test('as passagens e versículos dos 30 dias existem nas duas traduções', () => {
  assert.equal(TRINTA.length, 30);
  for (const d of TRINTA) for (const ref of [d.ler, d.verso]) {
    const r = lerRef(ref);
    assert.equal(texto(ref).filter(Boolean).length, r.ate - r.de + 1, ref);
    if (LIVROS.findIndex(l => l[0] === r.livro) >= 39) assert.equal(texto(ref, 'simples').filter(Boolean).length, r.ate - r.de + 1, ref);
  }
  for (const d of TRINTA) { // o versículo para guardar está dentro da leitura
    const l = lerRef(d.ler), v = lerRef(d.verso);
    assert.ok(l.livro === v.livro && l.cap === v.cap && v.de >= l.de && v.ate <= l.ate, d.titulo);
  }
});

test('referências por extenso', () => {
  assert.equal(mostrarLeitura(['JHN 1:1-18']), 'João 1:1-18');
  assert.equal(mostrarLeitura(['PSA 23']), 'Salmo 23');
  assert.equal(mostrarLeitura(['GEN 1', 'GEN 2', 'MAT 1']), 'Gênesis 1-2 e Mateus 1');
});

test('o plano espera por quem falta e não anda duas vezes no mesmo dia', () => {
  const d = novosDados();
  assert.equal(diaAtual(d, 'trinta', '2026-12-29'), 0);
  d.registros['trinta-0-0'] = { data: '2026-12-29', leu: true };
  assert.equal(diaAtual(d, 'trinta', '2026-12-29'), 0);
  assert.equal(diaAtual(d, 'trinta', '2026-12-29', true), 1);
  assert.equal(diaAtual(d, 'trinta', '2027-01-15'), 1);
  for (let n = 0; n < 30; n++) d.registros[`trinta-0-${n}`] = { data: '2026-12-01', leu: true };
  assert.equal(diaAtual(d, 'trinta', '2027-01-15'), null);
  d.geral.voltas.trinta = 1;
  assert.equal(diaAtual(d, 'trinta', '2027-01-15'), 0);
  assert.ok(diaDoPlano('ano', 364).pergunta);
});

test('sequência de dias, inclusive na virada do ano', () => {
  const dias = { '2026-12-30': true, '2026-12-31': true, '2027-01-01': true };
  assert.equal(sequencia(dias, '2027-01-01'), 3);
  assert.equal(sequencia(dias, '2027-01-02'), 3);
  assert.equal(sequencia(dias, '2027-01-03'), 0);
  assert.equal(somarDias('2026-12-31', 1), '2027-01-01');
  assert.equal(porExtenso('2026-12-29'), 'terça, 29 de dezembro');
});

test('cópia de segurança: aceita a certa e recusa a errada', () => {
  assert.ok(dadosValidos(novosDados()));
  assert.ok(!dadosValidos({ geral: {} })); assert.ok(!dadosValidos([]));
  assert.ok(!dadosValidos({ geral: {}, registros: { a: { data: 'x' } } }));
  assert.equal(completar({ geral: { plano: 'novo' } }).geral.letra, 19);
});
