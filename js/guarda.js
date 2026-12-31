// Guarda os dados. No app instalado, ficam só no aparelho. Quando o app roda como página do
// Claude, ficam na área particular da sua conta, e aparecem em todo aparelho em que você entrar.
import { completar, novosDados } from './modelo.js';

const CHAVE = 'devo-milt';
export const noClaude = typeof window !== 'undefined' && !!window.claude?.use;
/** Onde o que a pessoa escreve fica, em palavras. */
export const LUGAR = noClaude ? 'na sua conta do Claude' : 'neste aparelho';
let colecao = null; // só existe na versão do Claude
const fila = new Map(); // documento -> gravação em andamento

const esperar = (promessa, ms) => Promise.race([promessa,
  new Promise((_, falhar) => setTimeout(() => falhar(new Error('demorou')), ms))]);
const copia = v => JSON.parse(JSON.stringify(v));

/** Abre os dados. `aoMudar` é chamado quando outro aparelho grava algo. */
export async function abrir(aoMudar) {
  if (!noClaude) {
    // O app aberto em duas abas: a que ficou parada recebe o que a outra gravou, em vez de gravar por cima.
    addEventListener('storage', e => {
      if (e.key === CHAVE && e.newValue) aoMudar(completar(JSON.parse(e.newValue)));
    });
    const texto = localStorage.getItem(CHAVE);
    return texto ? completar(JSON.parse(texto)) : novosDados();
  }
  const [db, usuario] = await esperar(Promise.all([window.claude.use('db'), window.claude.use('user')]), 20000);
  const id = await usuario?.id();
  if (!db || !id) throw new Error('sem acesso');
  colecao = db.collection(`data/users/${id}`);
  return esperar(new Promise((resolver, falhar) => {
    let aberto = false;
    colecao.onSnapshot(foto => {
      // Uma cópia antiga ou incompleta não serve para abrir: gravar por cima dela apagaria coisas.
      if (foto.metadata.fromCache || foto.metadata.hasPendingWrites || fila.size) return;
      const dados = novosDados();
      for (const doc of foto.docs) {
        if (doc.id === 'geral') dados.geral = { ...dados.geral, ...copia(doc.data()) };
        else if (doc.id.startsWith('r-')) dados.registros[doc.id.slice(2)] = copia(doc.data());
      }
      if (aberto) aoMudar(dados); else { aberto = true; resolver(dados); }
    }, falhar);
  }), 20000);
}

/** Grava. `parte` é 'geral' ou a chave de um registro; sem ela, grava tudo. */
export async function salvar(dados, parte) {
  if (!noClaude) {
    try { localStorage.setItem(CHAVE, JSON.stringify(dados)); }
    catch { throw new Error('Não foi possível guardar. Veja se há espaço livre no celular.'); }
    return;
  }
  const partes = parte ? [parte] : ['geral', ...Object.keys(dados.registros)];
  for (const p of partes) await gravarDoc(p === 'geral' ? 'geral' : `r-${p}`,
    () => p === 'geral' ? dados.geral : dados.registros[p]);
}

// Uma gravação por vez em cada documento; se algo mudar no meio, grava de novo a versão final.
function gravarDoc(id, ler) {
  const atual = fila.get(id);
  if (atual) { atual.denovo = true; return atual.promessa; }
  const item = { denovo: false };
  item.promessa = (async () => {
    try {
      do {
        item.denovo = false;
        const corpo = copia(ler());
        try { await colecao.doc(id).set(corpo); }
        catch (erro) {
          if (erro?.code !== 'unavailable') throw erro;
          await new Promise(r => setTimeout(r, 800 + Math.random() * 800));
          await colecao.doc(id).set(copia(ler()));
        }
      } while (item.denovo);
    } catch { throw new Error('Não foi possível guardar agora. Confira a internet.'); }
    finally { fila.delete(id); }
  })();
  fila.set(id, item);
  return item.promessa;
}

/** Tira registros que não existem mais. No aparelho, tudo é um arquivo só e isso já aconteceu ao gravar. */
export async function apagarRegistros(chaves) {
  if (noClaude) for (const c of chaves) await colecao.doc(`r-${c}`).delete();
}
export async function apagarTudo(dados) {
  if (!noClaude) return localStorage.removeItem(CHAVE);
  await apagarRegistros(Object.keys(dados.registros));
  await colecao.doc('geral').delete();
}

/** Oferece um arquivo para salvar. Devolve false se a pessoa desistir. */
export async function salvarArquivo(nome, texto, tipo) {
  if (noClaude) {
    const baixar = await window.claude.use('downloads');
    if (!baixar) throw new Error('Este aparelho não permite salvar arquivos por aqui.');
    try { await baixar.save({ filename: nome, data: new Blob([texto], { type: tipo }) }); return true; }
    catch { return false; }
  }
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  const link = Object.assign(document.createElement('a'), { href: url, download: nome });
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}
