// Datas no horário do aparelho, sempre no formato 'AAAA-MM-DD'.
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
  'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const dois = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
const data = dia => { const [a, m, d] = dia.split('-').map(Number); return new Date(a, m - 1, d, 12); };

export const hoje = () => iso(new Date());
export function somarDias(dia, n) { const d = data(dia); d.setDate(d.getDate() + n); return iso(d); }
export const diaSemana = dia => SEMANA[data(dia).getDay()];
export const diaDoMes = dia => Number(dia.slice(8));
/** '2026-12-29' -> 'terça, 29 de dezembro' */
export const porExtenso = dia => `${diaSemana(dia)}, ${diaDoMes(dia)} de ${MESES[dia.slice(5, 7) - 1]}`;
/** '2026-12-29' -> 'dezembro de 2026' */
export const mesAno = dia => `${MESES[dia.slice(5, 7) - 1]} de ${dia.slice(0, 4)}`;

/** Dias seguidos de leitura. Se hoje ainda não foi lido, conta até ontem: o dia não acabou. */
export function sequencia(lidos, ate = hoje()) {
  let dia = lidos[ate] ? ate : somarDias(ate, -1), n = 0;
  while (lidos[dia]) { n++; dia = somarDias(dia, -1); }
  return n;
}
