// Regras novas e conferência dos arquivos de instalação.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { mostrarVersos } from '../js/biblia.js';
import { calendario, saudacao, somarMeses } from '../js/datas.js';
import { completar, novosDados } from '../js/modelo.js';
import { concluidos, PLANOS, tempoMedio } from '../js/planos.js';

test('versículos escolhidos viram uma referência só', () => {
  assert.equal(mostrarVersos(['JHN 1:5']), 'João 1:5');
  assert.equal(mostrarVersos(['JHN 1:9', 'JHN 1:6', 'JHN 1:5']), 'João 1:5-6, 9');
  assert.equal(mostrarVersos(['MAT 1:2', 'GEN 2:3', 'GEN 1:31']), 'Gênesis 1:31; Gênesis 2:3; Mateus 1:2');
  assert.equal(mostrarVersos(['PSA 23:1']), 'Salmo 23:1');
});

test('calendário do mês, mês vizinho e saudação', () => {
  assert.deepEqual(calendario('2026-12').slice(0, 3), [null, null, '2026-12-01']); // começou numa terça
  assert.equal(calendario('2028-02').filter(Boolean).length, 29);
  assert.equal(somarMeses('2026-12', 1), '2027-01');
  assert.equal(somarMeses('2027-01', -1), '2026-12');
  assert.deepEqual([4, 5, 12, 18].map(saudacao), ['Boa noite', 'Bom dia', 'Boa tarde', 'Boa noite']);
});

test('planos concluídos contam cada volta inteira, e só ela', () => {
  const d = novosDados();
  for (let n = 0; n < 30; n++) d.registros[`trinta-0-${n}`] = { data: '2026-12-01', leu: true };
  d.registros['trinta-1-0'] = { data: '2026-12-02', leu: true };
  assert.equal(concluidos(d, 'trinta'), 1);
  assert.equal(concluidos(d, 'ano'), 0);
  for (const p of PLANOS) assert.ok(p.objetivo && tempoMedio(p.id) > 0, p.id);
});

test('dados de versões antigas abrem com os ajustes novos', () => {
  const antigo = { geral: { versao: 1, plano: 'ano', letra: 24, marcados: { 'JHN 1:5': '2026-12-29' } }, registros: { 'ano-0-0': { data: '2026-12-29', texto: 'oi' } } };
  const d = completar(antigo);
  assert.equal(d.geral.silencio, true);
  assert.equal(d.geral.letra, 24);
  assert.deepEqual(d.registros, antigo.registros);
  assert.deepEqual(d.geral.marcados, antigo.geral.marcados);
  assert.match(readFileSync('js/guarda.js', 'utf8'), /CHAVE = 'devo-milt'/); // mudar esta chave apagaria os dados de quem já usa
});

test('o sw.js guarda todos os arquivos que o app usa', async () => {
  const fonte = readFileSync('sw.js', 'utf8').split('self.addEventListener')[0];
  const lista = new Function(`${fonte}; return [...DO_APP, ...DA_BIBLIA];`)();
  for (const f of lista) if (f !== './') assert.ok(existsSync(f), `falta ${f}`);
  const pasta = (p, fim) => readdirSync(p).filter(f => f.endsWith(fim)).map(f => `${p}/${f}`);
  for (const f of [...pasta('js', '.js'), ...pasta('js/telas', '.js'), ...pasta('marca', '.svg'), ...pasta('fontes', '.woff2')]) assert.ok(lista.includes(f), `fora do sw.js: ${f}`);
});
