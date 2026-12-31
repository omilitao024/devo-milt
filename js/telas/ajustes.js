// Ajustes: lembrete, leitura, aparência, cópia de segurança e créditos.
import { app } from '../app.js';
import { hoje, somarDias } from '../datas.js';
import { apagarRegistros, apagarTudo, noClaude, salvarArquivo } from '../guarda.js';
import { html } from '../html.js';
import { campoLetra } from '../leitura.js';
import { completar, dadosValidos, novosDados } from '../modelo.js';
import { comoInstalar, instalar, podeInstalar } from './entrada.js';

/** Primeiro aviso: hoje, se o horário ainda não passou; senão, amanhã. */
function horario(hora) {
  const agora = new Date().toTimeString().slice(0, 5);
  const dia = (hora > agora ? hoje() : somarDias(hoje(), 1)).replaceAll('-', '');
  const [h, m] = hora.split(':').map(Number), fim = Math.min(h * 60 + m + 15, 1439);
  const dois = n => String(n).padStart(2, '0');
  return { inicio: `${dia}T${dois(h)}${dois(m)}00`, fim: `${dia}T${dois(Math.floor(fim / 60))}${dois(fim % 60)}00` };
}
const linkGoogle = hora => {
  const { inicio, fim } = horario(hora);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: 'Devo Milt',
    details: 'Hora da leitura, da reflexão e da oração.', dates: `${inicio}/${fim}`, recur: 'RRULE:FREQ=DAILY' })}`;
};
const arquivoCalendario = hora => {
  const { inicio, fim } = horario(hora);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//milt//Devo Milt//PT', 'BEGIN:VEVENT', 'UID:lembrete-diario@devo-milt',
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${inicio}`, `DTEND:${fim}`, 'RRULE:FREQ=DAILY',
    'SUMMARY:Devo Milt', 'DESCRIPTION:Hora da leitura\\, da reflexão e da oração.', 'BEGIN:VALARM', 'ACTION:DISPLAY',
    'DESCRIPTION:Devo Milt', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
};

export default {
  desenhar({ dados: { geral } }) {
    const hora = geral.lembrete ?? '07:00', tema = window.tema.ler();
    return html`<h1>Ajustes</h1>
    <section><h2>Leitura</h2>${campoLetra(geral.letra)}
      <p class="palavra amostra">Tua palavra é lâmpada para meus pés e luz para meu caminho.</p>
      <label class="marcar"><input type="checkbox" id="simples" data-muda="simples" ${geral.simples ? html`checked` : ''}>
        <span>Novo Testamento em linguagem simples</span></label>
      <label class="marcar"><input type="checkbox" id="silencio" data-muda="silencio" ${geral.silencio ? html`checked` : ''}>
        <span>Momento de silêncio antes da leitura</span></label></section>

    <section><h2>Aparência</h2><div class="escolha">${[['auto', 'Automática'], ['claro', 'Clara'], ['escuro', 'Escura']].map(([v, t]) => html`
      <button data-acao="tema" data-tema="${v}" aria-pressed="${v === tema}">${t}</button>`)}</div>
      <p class="nota">Automática acompanha o modo claro ou escuro do aparelho.</p></section>

    <section><h2>Lembrete diário</h2>
      <p>O aviso vem do calendário do seu celular, todo dia na hora que você escolher. O app sozinho não envia notificações.</p>
      <label>Horário<input type="time" id="hora" value="${hora}" data-muda="hora" required></label>
      <div class="botoes"><a class="principal" href="${linkGoogle(hora)}" target="_blank" rel="noopener" data-acao="lembrou">Adicionar ao Google Agenda</a>
        <button data-acao="calendario">Usar outro calendário</button></div>
      <p class="nota">Outro calendário serve para iPhone e Outlook. Se mudar o horário, apague o lembrete antigo.</p></section>

    ${podeInstalar() && html`<section><h2>Instalar no celular</h2>${comoInstalar()}</section>`}

    <section><h2>Seus dados</h2>
      ${noClaude ? html`<p>O que você escreve fica na área particular da sua conta do Claude e aparece em todo aparelho em que você entrar nela.</p>`
        : html`<p>O que você escreve fica só neste aparelho. Não há cadastro, e nada do seu diário é enviado pela internet.</p>
          <p>Desinstalar o app ou limpar os dados do navegador apaga tudo, então guarde uma cópia de vez em quando.</p>`}
      <div class="botoes"><button data-acao="exportar">Salvar cópia</button>
        <label class="botao arquivo">Restaurar uma cópia<input type="file" id="copia" accept=".json,application/json" data-muda="restaurar"></label>
        <button class="perigo" data-acao="apagar">Apagar tudo</button></div>
      <p class="nota">A cópia não tem senha. Guarde em um lugar seu.</p></section>

    <section><h2>Sobre os textos</h2>
      <p class="nota">Bíblia Livre, © 2018 Diego Santos, Mario Sérgio e Marco Teles, licença
        <a class="link" href="https://creativecommons.org/licenses/by/3.0/br/" target="_blank" rel="noopener">CC BY 3.0 BR</a>.</p>
      <p class="nota">Linguagem simples: Bíblia Livre Para Todos, © 2022 Free Bible Ministry, licença
        <a class="link" href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>.
        Alguns versículos que faltam nos manuscritos mais antigos não aparecem nela.</p>
      <p class="nota">As reflexões dos primeiros 30 dias foram escritas com inteligência artificial. Leia com a Bíblia aberta e converse com a sua igreja.</p></section>`;
  },
  acoes: {
    instalar,
    // O link abre sozinho; aqui só guardamos que o lembrete foi criado.
    async lembrou() { app.dados.geral.lembrete = document.getElementById('hora').value || '07:00'; await app.salvar('geral'); },
    async calendario() {
      const hora = document.getElementById('hora').value || '07:00';
      if (!await salvarArquivo('devo-milt-lembrete.ics', arquivoCalendario(hora), 'text/calendar')) return;
      app.dados.geral.lembrete = hora;
      await app.salvar('geral');
      app.avisar('Abra o arquivo para adicionar o lembrete.');
    },
    tema({ tema }) { window.tema.aplicar(tema); return app.desenhar(); },
    async exportar() {
      if (await salvarArquivo(`devo-milt-${hoje()}.json`, JSON.stringify(app.dados), 'application/json')) app.avisar('Cópia pronta');
    },
    apagar: () => app.confirmar('Apagar tudo?', 'Anotações, orações, versículos marcados e andamento dos planos serão apagados. Não dá para desfazer.',
      'Apagar tudo', async () => {
        await apagarTudo(app.dados);
        app.fecharFolha();
        app.dados = novosDados();
        app.pendentes.clear();
        await app.ir('entrada');
      }),
  },
  mudancas: {
    async hora(campo) {
      if (!campo.value) return;
      document.querySelector('a.principal').href = linkGoogle(campo.value);
    },
    async simples(campo) { app.dados.geral.simples = campo.checked; await app.salvar('geral'); },
    async silencio(campo) { app.dados.geral.silencio = campo.checked; await app.salvar('geral'); },
    async restaurar(campo) {
      let lido = null;
      try { lido = JSON.parse(await campo.files[0].text()); } catch { /* tratado abaixo */ }
      campo.value = '';
      if (!dadosValidos(lido)) throw new Error('Este arquivo não é uma cópia do Devo Milt.');
      app.confirmar('Restaurar esta cópia?', 'Ela substitui o que está no app agora.', 'Restaurar', async () => {
        const antes = app.dados, novos = completar(lido);
        app.dados = novos;
        await app.salvar();
        await apagarRegistros(Object.keys(antes.registros).filter(c => !novos.registros[c]));
        app.dados = novos;
        app.fecharFolha();
        await app.ir('hoje');
        app.avisar('Cópia restaurada');
      });
    },
  },
};
