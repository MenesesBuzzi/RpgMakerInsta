# Grimório

Bot no Telegram para escrever a lore + site em estilo de RPG antigo.

Telegram → `/api/telegram` → Gemini → MongoDB → site

## Instalar

1. No Telegram, fale com **@BotFather**, use `/newbot` e copie o token.
2. Crie a chave em **aistudio.google.com**.
3. Crie um banco gratuito no **MongoDB Atlas** e copie a URI. Em *Network Access*, a Vercel precisa de acesso (`0.0.0.0/0`), então use uma senha forte.
4. Copie `.env.example` para `.env.local` e preencha (deixe `OWNER_ID` vazio).
5. `npm install` e `npm test`.
6. Suba para o GitHub, importe na Vercel e cadastre as mesmas variáveis.
7. `npm run webhook -- https://seu-projeto.vercel.app`
8. Mande qualquer mensagem ao bot, copie o ID que ele responder para `OWNER_ID` na Vercel e faça um novo deploy.

## Quem pode mexer na lore

- **Você** (`OWNER_ID`): tudo, inclusive `/usuarios`, `/remover número` e `/liberar número`.
- **Quem tem a senha:** manda `/entrar senha` ao bot e pode criar, mudar, publicar e ocultar fichas, além de ver os segredos.
- **Os outros:** não conseguem nada.

Defina `BOT_SENHA` na Vercel (longa) e faça um novo deploy. Trocar a senha derruba todos os acessos. Cinco erros bloqueiam a pessoa.

## Senha do site (opcional)

Com `SITE_SENHA` preenchida o site pede senha para ler. Vazia, o site fica aberto.

## Usar

`/ajuda` lista os comandos. Fluxo: `/npc ideia` → ajuste conversando → `/publicar`.
Os campos marcados com *(sugestão)* foram inventados pela IA: confirme ou troque antes de publicar.

## Personalizar

- Campos e tipos de ficha: `lib/tipos.ts`
- Cores e fontes: `app/globals.css`

## Organização da lore

1. Comece pela ficha `/mundo` com o conflito central.
2. Depois uma vila e as regiões vizinhas.
3. Então facções, personagens e criaturas, sempre citando onde vivem.
4. Por último as regras de exploração e turno.

## Cuidados

- Os segredos não aparecem no site, mas são enviados ao Gemini. No plano gratuito o Google pode usar o conteúdo.
- Revise resumos e campos antes de publicar: um segredo pode ter sido repetido ali.
