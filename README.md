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

## Authorization and business rules

- Protected routes require a JWT bearer token obtained from `POST /auth`. Tokens use RS256, expire, and are checked against the current user account and role.
- Roles are `ADMIN`, `DELIVERER`, and `RECIPIENT`. Each route documents its allowed roles; packet access is also restricted by recipient or deliverer ownership where applicable.
- Only administrators can manage users and destinations, create/delete packets, mark packets as returned, or reopen them for withdrawal.
- A deliverer can withdraw an available packet and deliver only a packet assigned to them.
- Marking a packet as delivered requires a JPEG, PNG, or WebP proof photo up to 5 MB. Photos are stored privately; authorized reads return temporary URLs.
- Packet status changes create recipient notifications. Recipients can list only their notifications and mark them as read.
- Public account registration creates a `DELIVERER`; only an administrator can create users with other roles.

See [BACKLOG.md](./BACKLOG.md) for audited follow-up work.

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

## 📦 Installation and Usage

### Prerequisites

- **Node.js** (>= 20.10.0)
- **Docker** and **Docker Compose**

### Step by Step

1. **Clone the repository**:

```bash
  git clone https://github.com/Robson16/fast-feet-api.git
  cd fast-feet-api
```

2. **Install the dependencies**:

```bash
  npm install
```

3. **Configure the local environment**:

Copy `.env.example` to `.env`. The example is configured for the local PostgreSQL and LocalStack services in Docker Compose. Generate an RSA key pair and base64-encode each PEM file without line breaks for `JWT_PRIVATE_KEY` and `JWT_PUBLIC_KEY`:

```bash
openssl genrsa -out private.pem 2048
openssl rsa -in private.pem -pubout -out public.pem
base64 -w 0 private.pem
base64 -w 0 public.pem
```

Set the encoded private and public keys in `.env`, along with a valid `APP_ADMIN_CPF` and a strong temporary `APP_ADMIN_PASSWORD`. These administrator values are personal credentials; keep them local and never commit or share them. `JWT_ACCESS_TOKEN_TTL_SECONDS` defaults to `900` seconds (15 minutes) and accepts values from 60 seconds to 24 hours. Keep the generated private key local as well. The example storage credentials are for local development only.

4. **Start PostgreSQL and LocalStack**:

```bash
  docker-compose up -d
```

5. **Apply the database migrations**:

```bash
  npm run prisma:migrate
```

6. **Create the initial administrator**:

```bash
  npm run prisma:seed
```

The seed reads `APP_ADMIN_CPF` and `APP_ADMIN_PASSWORD` from `.env`, validates the CPF, hashes the password before saving, and creates the initial administrator only when no administrator exists. If an administrator already exists, the seed does not change its password. To rotate the password, sign in and use `PATCH /profile/password`.

After starting the API, verify the account by signing in at `POST /auth` with the configured `APP_ADMIN_CPF` and temporary password, then request `GET /profile` with the returned bearer token and confirm the role is `ADMIN`.

After verifying the initial account, remove the value of `APP_ADMIN_PASSWORD` from your local `.env`. Keep `APP_ADMIN_CPF` private while it is needed for login. For deployed environments, provide the initial secret through the deployment's secret manager rather than a file.

7. **Start the development server**:

```bash
  npm run dev
```

8. **Open the API** at [http://localhost:3333](http://localhost:3333) or the Swagger UI at [http://localhost:3333/api](http://localhost:3333/api).

## 🧪 Tests

Run the unit and application tests:

```bash
npm run test
```

Run the end-to-end suite:

```bash
npm run test:e2e
```

E2E tests require a separate disposable PostgreSQL database configured in `.env.test.local`; its database name must end in `-test`. The setup runs migrations and clears application tables between tests. Never point this file at a development or production database.

Other useful checks:

```bash
npm run typecheck
npm run build
```

To generate a coverage report:

```bash
npm run test:cov
```

## 📄 License

This project is licensed under the MIT License. See the LICENSE file for details.

## 🤝 Contributions

Feel free to contribute! Share suggestions, report issues, or open pull requests.

Developed with ❤️ by Robson Henrique Rodrigues.
