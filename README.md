# Devo Milt

**Um encontro diário com a Palavra.** Dez minutos por dia para ler uma passagem, refletir, escrever e orar. Instala na tela inicial, funciona sem internet e não tem mensalidade.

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
- **Momento de silêncio:** uma pausa opcional antes da leitura, uma vez por dia. Dá para pular ou desligar em Ajustes.
- **Seu caminho:** calendário dos dias lidos, planos e versículos marcados. Mostra o que foi feito, nunca o que faltou.
- **Lembrete:** um site não consegue tocar um alarme sozinho, então o app cria um evento diário no calendário do celular.
- **Planos:** Primeiros 30 dias, Evangelhos (45), Salmos e Provérbios (60), Novo Testamento (90) e Bíblia em um ano (365).

## Pastas

```
index.html, estilo.css      página e aparência
manifest.webmanifest, sw.js instalação e uso sem internet
marca/, fontes/             símbolo, ícones (Phosphor, licença MIT) e fontes (Outfit e Literata, licença OFL)
biblia/livre, biblia/simples   um arquivo por livro
js/devocionais.js           os 30 devocionais, fáceis de editar
js/planos.js                os planos de leitura e o andamento
js/guarda.js                gravação dos dados
js/leitura.js               escolher, marcar, copiar e compartilhar versículos
js/telas/                   uma tela por arquivo
testes/                     testes automáticos (npm test, precisa do Node 22)
```

Para mexer: `python3 -m http.server 8000` e abra http://localhost:8000. Depois de publicar uma mudança, abra o app
duas vezes: a primeira baixa a versão nova, a segunda usa. Arquivo novo entra na lista do `sw.js` (o teste avisa se faltar). A chave `devo-milt`
em `js/guarda.js` guarda os dados de quem já usa: não mude.

## Identidade visual

A marca é um D com uma página aberta e uma estrela. Dela vêm as regras do app: o **D azul royal** guarda a leitura do dia;
a **estrela champanhe** mostra onde a pessoa está ou o que ela guardou, e não enfeita mais nada; as **páginas abertas**
aparecem no pé das telas de pausa. O resto é branco, espaço e linhas finas.

O sistema inteiro fica em variáveis no começo de `estilo.css`: paleta, papéis de cor (claro e escuro), letras, espaços,
cantos, sombra e tempo. Para trocar uma cor, comece por lá.

## Textos bíblicos

- **Bíblia Livre**, © 2018 Diego Santos, Mario Sérgio e Marco Teles, CC BY 3.0 BR. Adaptações: os títulos dos Salmos
  foram separados do versículo 1, e faltas de espaço depois da pontuação foram corrigidas.
- **Bíblia Livre Para Todos** (Novo Testamento em linguagem simples), © 2022 Free Bible Ministry, CC BY-SA 4.0.
  Atos 19:41 e 2 Coríntios 13:14 faltavam na fonte usada e vêm da Bíblia Livre. Dezesseis versículos ausentes dos
  manuscritos mais antigos não aparecem nesta tradução.

As reflexões dos primeiros 30 dias foram escritas com inteligência artificial.
