# Devo Milt

Devocional diário para o celular, irmão do milt Finance: uma passagem para ler, uma pergunta para refletir
e uma oração. Instala na tela inicial, funciona sem internet e não tem mensalidade.

## Colocar no celular

1. Crie no GitHub um repositório **público** chamado `devo-milt` e envie todo o conteúdo desta pasta.
2. Em **Settings > Pages**, escolha **Deploy from a branch**, a branch `main`, pasta `/ (root)`, e salve.
3. Depois de alguns minutos, abra `https://SEU-USUARIO.github.io/devo-milt/` no celular e instale:
   - **iPhone (Safari):** Compartilhar > Adicionar à Tela de Início.
   - **Android (Chrome):** menu ⋮ > Instalar app.

O repositório tem só o código. O que você escreve fica no seu aparelho, sem criptografia, e não vai para lá.
Guarde uma cópia em **Ajustes > Salvar cópia**: desinstalar o app apaga tudo.

## Como funciona

- **O plano espera por você.** Ele anda quando você lê, e não pelo calendário. Quem falta um dia continua de onde parou.
- **Dias seguidos** contam qualquer leitura: a do plano ou um capítulo marcado como lido na aba Bíblia.
- **Lembrete:** um site não consegue tocar um alarme sozinho, então o app cria um evento diário no calendário do celular.
- **Planos:** Primeiros 30 dias, Evangelhos (45), Salmos e Provérbios (60), Novo Testamento (90) e Bíblia em um ano (365).

## Pastas

```
index.html, estilo.css      página e aparência
manifest.webmanifest, sw.js instalação e uso sem internet
marca/, fontes/             símbolo, ícones (Phosphor, licença MIT) e fontes (Onest e Literata, licença OFL)
biblia/livre, biblia/simples   um arquivo por livro
js/devocionais.js           os 30 devocionais, fáceis de editar
js/planos.js                os planos de leitura e o andamento
js/guarda.js                gravação dos dados
js/telas/                   uma tela por arquivo
testes/                     testes automáticos (npm test, precisa do Node 22)
```

Para mexer: `python3 -m http.server 8000` e abra http://localhost:8000. Depois de publicar uma mudança, abra o app
duas vezes: a primeira baixa a versão nova, a segunda usa. Arquivo novo entra na lista do `sw.js`.

## Identidade visual

O símbolo é um "m" que também é uma Bíblia aberta, com uma fita marcando a página. Dele vêm as formas do app: o arco dos
três passos, a curva das páginas onde o azul termina e a fita dourada, que só aparece onde a pessoa parou ou no que guardou.
As cores ficam em variáveis no começo de `estilo.css`: `--azul-royal`, `--azul-profundo`, `--azul-suave`, `--branco`,
`--off-white` e `--dourado`.

## Textos bíblicos

- **Bíblia Livre**, © 2018 Diego Santos, Mario Sérgio e Marco Teles, CC BY 3.0 BR. Adaptações: os títulos dos Salmos
  foram separados do versículo 1, e faltas de espaço depois da pontuação foram corrigidas.
- **Bíblia Livre Para Todos** (Novo Testamento em linguagem simples), © 2022 Free Bible Ministry, CC BY-SA 4.0.
  Atos 19:41 e 2 Coríntios 13:14 faltavam na fonte usada e vêm da Bíblia Livre. Dezesseis versículos ausentes dos
  manuscritos mais antigos não aparecem nesta tradução.

As reflexões dos primeiros 30 dias foram escritas com inteligência artificial.
