// O formato dos dados guardados.
//   geral:     escolhas, plano em uso, versículos marcados, capítulos e dias lidos
//   registros: um por dia de plano, com o que você escreveu
export const novosDados = () => ({
  geral: { versao: 1, comecou: null, plano: 'trinta', voltas: {}, marcados: {}, capitulos: {}, dias: {},
    ultimo: { livro: 'JHN', cap: 1 }, letra: 19, simples: false, lembrete: null, silencio: true },
  registros: {},
});

const objeto = v => !!v && typeof v === 'object' && !Array.isArray(v);

/** Completa o que faltar, para dados de versões antigas continuarem abrindo. */
export function completar(dados) {
  const novo = novosDados();
  return { geral: { ...novo.geral, ...dados?.geral }, registros: { ...dados?.registros } };
}

export const dadosValidos = d => objeto(d) && objeto(d.geral) && objeto(d.registros)
  && ['voltas', 'marcados', 'capitulos', 'dias'].every(c => objeto(d.geral[c] ?? {}))
  && Object.values(d.registros).every(r => objeto(r) && /^\d{4}-\d\d-\d\d$/.test(r.data));
