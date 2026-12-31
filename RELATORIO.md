# Relatório da reformulação

31 de dezembro de 2026. A versão anterior está guardada no ramo `backup-devo-milt`.

## O que mudou

**Marca.** Novo símbolo (um D com uma página aberta e uma estrela), desenhado em vetor a partir da imagem de referência, sem
relevo nem degradê. Paleta oficial, Outfit e Literata. Saira e Onest saíram: nada mais dependia delas.

**Telas**

| Tela | Mudança |
| --- | --- |
| Entrada | Marca grande, assinatura, explicação curta e um botão. A instalação virou um segundo passo, só quando é necessária. |
| Hoje | Saudação, data, dia do plano, passagem, tempo, três passos e botão em um só lugar. Frase de acolhida conforme o momento. |
| Silêncio | Nova pausa opcional antes da leitura, uma vez por dia. O botão de começar já nasce ativo; dá para pular ou desligar. |
| Devocional | Barra de leitura, painel "Aa" (letra e tradução), aviso de texto salvo e uma tela final discreta. |
| Bíblia | Livros em grupos, escolha de vários versículos para marcar, copiar ou compartilhar, e leitura em tela cheia. |
| Planos | Objetivo, duração, tempo por dia, progresso e onde a pessoa parou, em todos os planos. |
| Diário | Reflexões, orações e versículos em uma linha do tempo só, com busca (ignora acentos) e filtros. |
| Seu caminho | Nova: calendário dos dias lidos, planos iniciados e concluídos, capítulos e versículos. |
| Ajustes | Reorganizados, com explicação de onde os dados ficam. |

**Preservado:** textos bíblicos e licenças, os 30 devocionais, os cinco planos, a regra de avanço pela leitura, a chave dos
dados (`devo-milt`), o formato das cópias, o lembrete pelo calendário e os dois modos de gravação (aparelho e conta do Claude).

## Problemas encontrados e corrigidos

1. **Texto que podia se perder.** Se a gravação falhasse, o trecho saía da fila e não era tentado de novo. Agora volta para a
   fila, o app tenta sozinho e a tela diz que ainda não salvou.
2. **Duas anotações editadas em seguida.** Na versão do Claude, só a última entrava na fila. Agora entram todas.
3. **Duas abas abertas.** Uma podia gravar por cima da outra. Agora a aba parada recebe o que a outra gravou.
4. **Passagem que não carrega.** O app ficava com a tela antiga e os botões sem resposta. Agora há uma tela com "Tentar de novo".
5. **Diário desatualizado** depois de fechar a edição pelo X ou tocando fora. Agora a lista se atualiza.
6. **Atualização pesada.** Cada versão nova baixava a Bíblia inteira de novo e deixava arquivos velhos no aparelho.

## Testes

- `npm test`: 12 testes, todos passando. Cinco são novos, entre eles o que confere se dados antigos continuam abrindo e o que
  avisa se algum arquivo ficar fora do uso sem internet.
- Cinco roteiros em Chromium, simulando celular: uso completo (início, leitura, reflexão, oração, Bíblia, planos, diário,
  ajustes, cópia, restauração, duas abas, sem internet); modo escuro com histórico; atualização a partir da versão anterior, com
  os dados idênticos antes e depois; versão do Claude com banco simulado; e larguras de 320 a 1280 px com os títulos mais longos.
- Contraste medido: textos a partir de 5,2 para 1 nos dois modos.

## Pendências reais

- **Aparelhos de verdade.** Falta conferir em um iPhone e em um Android: instalação, área do relógio e compartilhamento.
- **Notificações.** Dependem de um servidor. O lembrete continua pelo calendário do celular.
- **Mesmos dados em vários aparelhos.** Só existe na versão do Claude. No app instalado, use Salvar e Restaurar cópia.
- **Cópia de segurança sem senha.** Quem tiver o arquivo consegue ler.
- **Reflexões.** Foram escritas com inteligência artificial. Vale a leitura de alguém de confiança da sua igreja.
- **Da imagem de referência, ficaram de fora** a nota musical, os botões de tocar e "Conquistas": o app não tem áudio, e o
  pedido é não transformar a leitura em jogo.
