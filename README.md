# FastFeet API

![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20.10.0-green)
![License](https://img.shields.io/badge/License-MIT-blue)

An API for managing packets for **FastFeet**, a fictional delivery company. This project was the **5th Challenge** developed as part of Rocketseat's **Ignite** program in 2023.

## Overview

The **FastFeet API** is a REST API for managing last-mile packet deliveries. It is built with **Node.js**, **NestJS**, and **TypeScript**, and uses **PostgreSQL** with **Prisma** for persistence. The API includes JWT authentication, role-based access, delivery-proof photo storage, and recipient notifications.

## Current API capabilities

| Area | Routes | Access |
| --- | --- | --- |
| Accounts and authentication | `POST /accounts`, `POST /auth` | Public. Public registration always creates a `DELIVERER`. |
| Profile | `GET /profile`, `PUT /profile`, `PATCH /profile/password`, `DELETE /profile` | Authenticated user; operations apply to the caller's own account. |
| Users | `POST /users`, `GET /users`, `GET /users/:id`, `PUT /users/:id`, `PATCH /users/:id/password`, `DELETE /users/:id` | `ADMIN`. |
| Destinations | `POST /destinations`, `GET /destinations`, `GET /destinations/:id`, `PUT /destinations/:id`, `DELETE /destinations/:id` | `ADMIN`. |
| Packets | `POST /packets`, `GET /packets/:id`, `DELETE /packets/:id` | Create/delete require `ADMIN`; reads also enforce packet ownership and assignment. |
| Packet lists | `GET /packets`, `GET /packets/awaiting`, `GET /packets/returned`, `GET /admin/packets`, `GET /deliverer/packets`, `GET /deliverer/packets/nearby` | Role and ownership rules vary by route; see Swagger. |
| Packet status and proof | `POST /packets/:id/withdrawal`, `POST /packets/:id/delivered`, `POST /packets/:id/returned`, `POST /packets/:id/awaiting-withdrawal`, `GET /packets/:id/delivery-photo` | Role and assignment rules apply; delivery requires a photo. |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read` | `RECIPIENT`; notifications are associated with the authenticated recipient. |

List routes support pagination and their documented filters. The OpenAPI documentation is available at [http://localhost:3333/api](http://localhost:3333/api).

## API documentation and examples

- **Swagger UI:** [http://localhost:3333/api](http://localhost:3333/api)
- **OpenAPI document:** [http://localhost:3333/api-json](http://localhost:3333/api-json)
- **HTTP requests:** use [`client.http`](./client.http) with the REST Client extension in VS Code. Replace its token and resource ID placeholders with values from your local API.

## Authorization and business rules

- Protected routes require a JWT bearer token obtained from `POST /auth`. Tokens use RS256, expire, and are checked against the current user account and role.
- Roles are `ADMIN`, `DELIVERER`, and `RECIPIENT`. Each route documents its allowed roles; packet access is also restricted by recipient or deliverer ownership where applicable.
- Only administrators can manage users and destinations, create/delete packets, mark packets as returned, or reopen them for withdrawal.
- A deliverer can withdraw an available packet and deliver only a packet assigned to them.
- Marking a packet as delivered requires a JPEG, PNG, or WebP proof photo up to 5 MB. Photos are stored privately; authorized reads return temporary URLs.
- Packet status changes create recipient notifications. Recipients can list only their notifications and mark them as read.
- Public account registration creates a `DELIVERER`; only an administrator can create users with other roles.

## Architecture and project structure

The HTTP layer validates requests and delegates work to application use cases. Domain entities and repository contracts stay separate from the infrastructure adapters, which provide PostgreSQL persistence, authentication, and object storage.

```text
.
├── prisma/                  # Prisma schema, migrations, and administrator seed
├── scripts/                 # LocalStack and E2E database initialization
├── src/
│   ├── core/                # Shared entities, errors, and repository utilities
│   ├── domain/
│   │   ├── notification/    # Notification rules and use cases
│   │   ├── order/           # Packet and destination rules and use cases
│   │   └── user/            # User, authentication, and profile rules
│   └── infra/
│       ├── auth/            # JWT strategy, guards, and role enforcement
│       ├── cryptography/    # Password hashing and cryptographic adapters
│       ├── database/        # Prisma adapters and transaction management
│       ├── env/             # Environment configuration and validation
│       ├── http/            # Controllers, schemas, DTOs, and presenters
│       ├── storage/         # Private S3-compatible photo storage
│       ├── main.ts          # Application bootstrap
│       └── swagger.ts       # OpenAPI and Swagger setup
├── test/                    # Factories, test doubles, and E2E setup
├── client.http              # Ready-to-run API requests
└── docker-compose.yml       # PostgreSQL and LocalStack for local development
```

Unit tests live alongside the source files. End-to-end tests use the disposable PostgreSQL database configured in `.env.test.local`.

## Configuration and secrets

Copy `.env.example` to `.env` and set the values required for your environment. The main settings are:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. |
| `JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY` | Base64-encoded PEM keys used to sign and verify RS256 tokens. |
| `JWT_ACCESS_TOKEN_TTL_SECONDS` | Access-token lifetime; defaults to 900 seconds and accepts 60 seconds to 24 hours. |
| `APP_ADMIN_CPF`, `APP_ADMIN_PASSWORD` | Initial administrator credentials used by the seed. |
| `AWS_BUCKET_NAME`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `CLOUDFLARE_ACCOUNT_ID` | S3-compatible storage configuration. |
| `AWS_ENDPOINT` | Optional endpoint override, such as LocalStack for local development. |

Keep private keys and administrator credentials out of version control. For deployed environments, provide secrets through the platform's secret manager rather than committed files.

See [BACKLOG.md](./BACKLOG.md) for the audited project status and tracked work.

## Application context

The API is designed for web and mobile applications. See the proposed application layout on Figma:
[FastFeet Layout](https://www.figma.com/file/hn0qGhnSHDVst7oaY3PF72/FastFeet?type=design&node-id=0-1&mode=design)

## Technologies

- **Node.js** (>= 20.10.0)
- **NestJS**
- **TypeScript**
- **Prisma**
- **PostgreSQL**
- **Zod**
- **JWT authentication**
- **S3-compatible object storage**
- **Vitest testing**

## Local development

### Prerequisites

- **Node.js** (>= 20.10.0)
- **Docker** and **Docker Compose**
- **npm**

### Setup

1. Clone the repository and install dependencies:

```bash
git clone https://github.com/Robson16/fast-feet-api.git
cd fast-feet-api
npm install
```

2. Copy the example environment file:

```bash
cp .env.example .env
```

3. Generate an RSA key pair and base64-encode each PEM file without line breaks. Put the resulting values in `.env` as `JWT_PRIVATE_KEY` and `JWT_PUBLIC_KEY`:

```bash
openssl genrsa -out private.pem 2048
openssl rsa -in private.pem -pubout -out public.pem
base64 -w 0 private.pem
base64 -w 0 public.pem
```

Set a valid `APP_ADMIN_CPF` and a strong temporary `APP_ADMIN_PASSWORD` in `.env`. These are personal credentials; keep them local and never commit or share them. The generated private key must also remain private. Example storage credentials are for local development only.

4. Start PostgreSQL and LocalStack:

```bash
docker-compose up -d
```

5. Apply database migrations and provision the initial administrator:

```bash
npm run prisma:migrate
npm run prisma:seed
```

The seed validates the CPF, hashes the password, and creates an administrator only if one does not already exist. It will not change an existing administrator's password. To change it, sign in and use `PATCH /profile/password`.

6. Start the development server:

```bash
npm run dev
```

The API listens on port `3333`. Sign in with `POST /auth`, then call `GET /profile` using the returned bearer token to verify the initial administrator account. After verification, remove the temporary `APP_ADMIN_PASSWORD` value from your local `.env`; keep the CPF private while it is used for login.

## Tests and quality checks

Run unit tests, type checking, and the production build:

```bash
npm run test
npm run typecheck
npm run build
```

Run the end-to-end suite sequentially:

```bash
npm run test:e2e -- --maxWorkers=1
```

E2E tests require a separate disposable PostgreSQL database configured in `.env.test.local`; its database name must end in `-test`. The setup runs migrations and clears application tables between tests. Never point this file at a development or production database.

Generate a coverage report when needed:

```bash
npm run test:cov
```

## 📄 License

This project is licensed under the MIT License. See the LICENSE file for details.

## 🤝 Contributions

Feel free to contribute! Share suggestions, report issues, or open pull requests.

Developed with ❤️ by Robson Henrique Rodrigues.
