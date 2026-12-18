# Barber Booking

[![CI](https://github.com/oliveiraalucaas/barber-booking/actions/workflows/ci.yml/badge.svg)](https://github.com/oliveiraalucaas/barber-booking/actions/workflows/ci.yml)

Aplicação web para encontrar barbearias e agendar serviços. O usuário busca barbearias por nome ou serviço, vê os serviços, o horário de funcionamento e as avaliações de cada uma, faz login com o Google e agenda um horário livre.

**Acesse:** https://barber-booking-black.vercel.app

## Telas

| Início | Barbearia | Horários e avaliações |
| :---: | :---: | :---: |
| <img src="docs/screenshots/home.png" width="240" alt="Página inicial com agendamento confirmado e barbearias recomendadas"> | <img src="docs/screenshots/barbershop.png" width="240" alt="Página da barbearia com nota média e serviços"> | <img src="docs/screenshots/hours-reviews.png" width="240" alt="Horário de funcionamento e avaliações da barbearia"> |
| **Agendamento** | **Meus agendamentos** | **Minha conta** |
| <img src="docs/screenshots/booking.png" width="240" alt="Escolha de data e horário com resumo da reserva"> | <img src="docs/screenshots/bookings.png" width="240" alt="Lista de agendamentos confirmados e finalizados"> | <img src="docs/screenshots/account.png" width="240" alt="Página Minha conta com resumo e exclusão da conta"> |

## Funcionalidades

- Listagem de barbearias recomendadas e populares, com a nota média de cada uma
- Busca por nome da barbearia ou por serviço (cabelo, barba, sobrancelha...)
- Página da barbearia com descrição, serviços, preços, telefones, horário de funcionamento e avaliações
- Login com Google
- Agendamento com escolha de data e horário livre, seguindo o expediente de cada barbearia (dias fechados ficam bloqueados no calendário)
- Avaliações de 1 a 5 estrelas, liberadas só para quem já foi atendido na barbearia
- Lista de agendamentos confirmados e finalizados, com cancelamento até 2 horas antes do horário
- Página "Minha conta", com resumo e exclusão da conta e de todos os dados

### Regras garantidas no servidor

Toda regra é validada nas Server Actions e, quando possível, também no banco. A interface não é a única barreira.

- Um horário só pode ser reservado uma vez por barbearia (restrição única no Postgres, segura mesmo com dois cliques simultâneos)
- Não é possível agendar no passado, fora do expediente ou num dia em que a barbearia não abre (validado no fuso de São Paulo, mesmo com o servidor em UTC)
- Só o dono cancela a própria reserva, e só até 2 horas antes
- Notas fora de 1 a 5 são recusadas pela aplicação e por um `CHECK` no banco

## Segurança

| Camada | Medida |
| --- | --- |
| Navegador | CSP com nonce (só scripts do próprio app executam), `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS |
| Aplicação | Validação no servidor com Zod; dono da reserva conferido; limite de chamadas por usuário em toda ação que altera dados; até 3 reservas futuras por cliente |
| Banco | Restrições únicas e `CHECK`s; o app conecta com um usuário que só lê e grava dados (`app_user`); migrações rodam com o dono do banco |
| Dados pessoais | Exclusão da conta pelo próprio usuário; previews com dados anonimizados; registros de auditoria só com ids, apagados em 180 dias |
| Repositório | `main` protegida (PR com CI verde, sem force-push); CodeQL; Dependabot; secret scanning com bloqueio de push; Actions fixadas por SHA; token do CI só com leitura |



- [Next.js 15](https://nextjs.org/) (App Router, Server Components e Server Actions) e React 19
- [TypeScript](https://www.typescriptlang.org/)
- [Prisma](https://www.prisma.io/) com [PostgreSQL](https://www.postgresql.org/)
- [NextAuth.js](https://next-auth.js.org/) (login com Google)
- [Tailwind CSS](https://tailwindcss.com/) e [shadcn/ui](https://ui.shadcn.com/)
- React Hook Form e Zod
- [Vitest](https://vitest.dev/) para os testes
- ESLint, Prettier, Husky e lint-staged
- GitHub Actions (CI) e Vercel (deploy)

## Como rodar localmente

### Pré-requisitos

- Node.js 20 ou superior
- Docker (para o PostgreSQL)
- Credenciais OAuth do Google ([Google Cloud Console](https://console.cloud.google.com/apis/credentials)), com a URI de redirecionamento `http://localhost:3000/api/auth/callback/google`

### Passo a passo

```bash
# 1. Instale as dependências
npm install

# 2. Configure as variáveis de ambiente
cp .env.example .env
# Preencha GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET e NEXT_AUTH_SECRET no .env

# 3. Suba o banco de dados
docker compose up -d

# 4. Crie as tabelas (o seed com dados de exemplo roda automaticamente)
npx prisma migrate dev

# 5. Inicie o servidor de desenvolvimento
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

## Scripts

| Comando                    | Descrição                                                    |
| -------------------------- | ------------------------------------------------------------ |
| `npm run dev`              | Servidor de desenvolvimento                                  |
| `npm run build`            | Build de produção                                            |
| `npm run start`            | Roda o build de produção                                     |
| `npm run lint`             | Verifica o código com ESLint                                 |
| `npm run typecheck`        | Verifica os tipos com o TypeScript                           |
| `npm test`                 | Roda os testes                                               |
| `npm run test:watch`       | Roda os testes a cada alteração                              |
| `npx prisma studio`        | Interface visual do banco de dados                           |
| `npx prisma migrate reset` | Apaga o banco local, recria as tabelas e roda o seed de novo |

## Testes

```bash
docker compose up -d   # o banco precisa estar rodando
npm test
```

Os testes usam um banco **separado**, o `barber_booking_test`, que é criado e apagado a cada execução. Os dados do banco de desenvolvimento não são afetados. Para usar outro banco, defina `TEST_DATABASE_URL`; por segurança, o nome do banco precisa conter "test".

- `tests/booking-time.test.ts`: grade de horários e fuso (com o servidor em UTC, como na Vercel).
- `tests/booking-actions.test.ts`: regras de agendamento contra o banco real. Cobre login obrigatório, horário duplicado (inclusive com pedidos simultâneos), data no passado, horário fora do expediente, disponibilidade por barbearia e cancelamento só pelo dono.

O [CI](.github/workflows/ci.yml) roda lint, checagem de tipos, testes e build a cada push na `main` e em cada pull request.

## Deploy (Vercel + Neon)

O banco de produção fica na [Neon](https://neon.tech). O projeto já está ligado a ela pelo `neon.ts`; o arquivo `.neon`, que guarda os ids do projeto, fica fora do Git.

1. **Banco**: na Neon, copie as duas connection strings do branch `production`:
   - `DATABASE_URL`: com pooler (host com `-pooler`), usada pelo app;
   - `DATABASE_URL_UNPOOLED`: direta, usada pelas migrations (o `prisma migrate deploy` não funciona pelo pooler).
2. **Vercel**: importe o repositório em [vercel.com/new](https://vercel.com/new). O `vercel.json` aplica as migrations pela conexão direta antes do `next build`.
3. **Variáveis de ambiente** (Settings → Environment Variables):
   | Variável | Valor |
   | --- | --- |
   | `DATABASE_URL` | connection string da Neon com pooler, com o usuário `app_user` (veja abaixo) |
   | `DATABASE_URL_UNPOOLED` | connection string direta da Neon |
   | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | as mesmas do ambiente local |
   | `NEXT_AUTH_SECRET` | um segredo novo (`openssl rand -base64 32`) |
   | `NEXTAUTH_URL` | o domínio do deploy, por exemplo `https://barber-booking.vercel.app` |

   Cadastre `DATABASE_URL` e `DATABASE_URL_UNPOOLED` **só no ambiente Production**. Os previews recebem um banco próprio (veja abaixo).
4. **Google**: no Google Cloud Console, adicione `https://SEU-DOMINIO/api/auth/callback/google` às URIs de redirecionamento autorizadas e publique o app na tela de consentimento, para que qualquer conta Google consiga entrar.

Para rodar comandos do Prisma contra a Neon a partir da sua máquina, guarde as variáveis da Neon em `.env.neon.local`, que fica fora do Git e não é carregado automaticamente pelo Next:

```bash
set -a && . ./.env.neon.local && set +a
DATABASE_URL="$DATABASE_URL_UNPOOLED" npx prisma migrate deploy
DATABASE_URL="$DATABASE_URL_UNPOOLED" npx prisma db seed   # dados de exemplo, uma vez só
```

### Usuário do banco com privilégio mínimo

O app conecta com o usuário `app_user`, que só lê e grava dados: não cria, altera nem apaga tabelas. As migrations rodam com o dono do banco, pelo `DATABASE_URL_UNPOOLED`. Para criar o usuário num banco novo, rode como dono:

```sql
CREATE ROLE app_user WITH LOGIN PASSWORD '<senha forte>';
GRANT CONNECT ON DATABASE neondb TO app_user;
GRANT USAGE ON SCHEMA public TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user;
REVOKE ALL ON "_prisma_migrations" FROM app_user;
-- Tabelas criadas pelas próximas migrations já nascem liberadas
ALTER DEFAULT PRIVILEGES FOR ROLE neondb_owner IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_user;
ALTER DEFAULT PRIVILEGES FOR ROLE neondb_owner IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO app_user;
```

### Previews com banco isolado

A Vercel só faz o build da branch `main` (`ignoreCommand` no `vercel.json`, que confere o `VERCEL_GIT_COMMIT_REF`; o `VERCEL_ENV` não chega como `production` nesse passo). O preview de cada PR é feito pelo workflow [`preview.yml`](.github/workflows/preview.yml):

1. cria a branch `preview/pr-<número>` no Neon, uma cópia do banco de produção;
2. anonimiza os dados pessoais da cópia (nomes, e-mails, sessões e vínculos com o Google);
3. roda o build com as migrations do PR **nessa cópia**, nunca na produção;
4. publica o preview na Vercel e comenta o link no PR;
5. apaga a branch do banco quando o PR é fechado ou mergeado.

O login com Google não funciona nos previews, porque cada um tem uma URL diferente e o Google só aceita as URLs cadastradas.

Configuração no GitHub (Settings → Secrets and variables → Actions):

| Tipo | Nome | Valor |
| --- | --- | --- |
| Secret | `NEON_API_KEY` | chave da API do Neon (`neon api-keys create --project-id ...`) |
| Secret | `VERCEL_TOKEN` | token criado em vercel.com/account/tokens |
| Variable | `NEON_PROJECT_ID` | id do projeto no Neon |
| Variable | `VERCEL_ORG_ID` / `VERCEL_PROJECT_ID` | valores de `.vercel/project.json` (`vercel link`) |

## Estrutura

```
app/
├── _actions/      # Server Actions (agendar, cancelar, avaliar, excluir conta)
├── _constants/    # Fuso, prazos e opções de busca
├── _components/   # Componentes da interface (ui/ = shadcn)
├── _data/         # Consultas ao banco, exclusivas do servidor
├── _lib/          # Prisma, NextAuth, expediente, cancelamento, notas e utilitários
├── account/       # Minha conta
├── api/auth/      # Rotas do NextAuth
├── barbershops/   # Busca e página de cada barbearia
├── bookings/      # Agendamentos do usuário
├── privacidade/   # Política de privacidade
└── termos/        # Termos de uso
docs/screenshots/  # Prints usados neste README
prisma/
├── schema.prisma  # Modelo de dados
├── migrations/
└── seed.ts        # Dados de exemplo
tests/             # Testes (Vitest)
middleware.ts      # Content-Security-Policy com nonce
```

## Créditos

Projeto desenvolvido a partir das aulas da **Full Stack Week**, de Felipe Rocha. A partir dessa base, acrescentei:

- correções de segurança nos agendamentos (dono da reserva, horário duplicado, validação no servidor)
- avaliações, horário de funcionamento por barbearia, prazo de cancelamento e a página Minha conta
- testes automatizados contra um Postgres real, CI no GitHub Actions e deploy na Vercel + Neon, com um banco isolado para o preview de cada PR
