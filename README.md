# Barber Booking

Aplicação web para encontrar barbearias e agendar serviços. O usuário busca barbearias por nome ou serviço, vê os detalhes e os serviços de cada uma, faz login com o Google e agenda um horário. Os agendamentos confirmados e finalizados ficam numa página própria, de onde também é possível cancelá-los.

## Funcionalidades

- Listagem de barbearias recomendadas e populares
- Busca por nome da barbearia ou por serviço (cabelo, barba, sobrancelha...)
- Página da barbearia com descrição, serviços, preços e telefones
- Login com Google
- Agendamento de serviço com escolha de data e horário disponível
- Lista de agendamentos confirmados e finalizados, com cancelamento

## Tecnologias

- [Next.js 14](https://nextjs.org/) (App Router, Server Components e Server Actions)
- [TypeScript](https://www.typescriptlang.org/)
- [Prisma](https://www.prisma.io/) com [PostgreSQL](https://www.postgresql.org/)
- [NextAuth.js](https://next-auth.js.org/) (login com Google)
- [Tailwind CSS](https://tailwindcss.com/) e [shadcn/ui](https://ui.shadcn.com/)
- React Hook Form e Zod
- ESLint, Prettier, Husky e lint-staged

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

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run start` | Roda o build de produção |
| `npm run lint` | Verifica o código com ESLint |
| `npx prisma studio` | Interface visual do banco de dados |
| `npx prisma migrate reset` | Apaga o banco local, recria as tabelas e roda o seed de novo |

## Estrutura

```
app/
├── _actions/      # Server Actions (criar, cancelar e consultar agendamentos)
├── _components/   # Componentes da interface (ui/ = shadcn)
├── _data/         # Funções de leitura de dados no servidor
├── _lib/          # Prisma, NextAuth e utilitários
├── api/auth/      # Rotas do NextAuth
├── barbershops/   # Busca e página de cada barbearia
└── bookings/      # Agendamentos do usuário
prisma/
├── schema.prisma  # Modelo de dados
├── migrations/
└── seed.ts        # Dados de exemplo
```

## Créditos

Projeto desenvolvido a partir das aulas da **Full Stack Week**, de Felipe Rocha. A partir dessa base, sigo evoluindo o projeto com correções e novas funcionalidades.
