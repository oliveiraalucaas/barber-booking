# Barber Booking

[![CI](https://github.com/oliveiraalucaas/barber-booking/actions/workflows/ci.yml/badge.svg)](https://github.com/oliveiraalucaas/barber-booking/actions/workflows/ci.yml)

Aplicação web para encontrar barbearias e agendar serviços. O usuário busca barbearias por nome ou serviço, vê os detalhes e os serviços de cada uma, faz login com o Google e agenda um horário. Os agendamentos confirmados e finalizados ficam numa página própria, de onde também é possível cancelá-los.

## Funcionalidades

- Listagem de barbearias recomendadas e populares
- Busca por nome da barbearia ou por serviço (cabelo, barba, sobrancelha...)
- Página da barbearia com descrição, serviços, preços e telefones
- Login com Google
- Agendamento de serviço com escolha de data e horário disponível
- Lista de agendamentos confirmados e finalizados, com cancelamento

## Tecnologias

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
   | `DATABASE_URL` | connection string da Neon com pooler |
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

### Previews com banco isolado

A Vercel só faz o build da branch `main` (`ignoreCommand` no `vercel.json`). O preview de cada PR é feito pelo workflow [`preview.yml`](.github/workflows/preview.yml):

1. cria a branch `preview/pr-<número>` no Neon, uma cópia do banco de produção;
2. roda o build com as migrations do PR **nessa cópia**, nunca na produção;
3. publica o preview na Vercel e comenta o link no PR;
4. apaga a branch do banco quando o PR é fechado ou mergeado.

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
├── _actions/      # Server Actions (criar, cancelar e consultar disponibilidade)
├── _constants/    # Grade de horários e opções de busca
├── _components/   # Componentes da interface (ui/ = shadcn)
├── _data/         # Consultas ao banco, exclusivas do servidor
├── _lib/          # Prisma, NextAuth, serialização e utilitários
├── api/auth/      # Rotas do NextAuth
├── barbershops/   # Busca e página de cada barbearia
└── bookings/      # Agendamentos do usuário
prisma/
├── schema.prisma  # Modelo de dados
├── migrations/
└── seed.ts        # Dados de exemplo
tests/             # Testes (Vitest)
```

## Créditos

Projeto desenvolvido a partir das aulas da **Full Stack Week**, de Felipe Rocha. A partir dessa base, sigo evoluindo o projeto com correções e novas funcionalidades.
