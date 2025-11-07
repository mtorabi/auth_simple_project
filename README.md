# Deskbird Backend

A NestJS-based backend application with JWT authentication, Prisma ORM, and PostgreSQL database.

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Authentication Strategies](#authentication-strategies)
- [Development Setup](#development-setup)
- [Database Seeding](#database-seeding)
- [Running the Application](#running-the-application)
- [Testing](#testing)

## Tech Stack

- **Framework**: NestJS 11
- **Language**: TypeScript
- **Database**: PostgreSQL 16
- **ORM**: Prisma
- **Authentication**: Passport.js (Local & JWT strategies)
- **Containerization**: Docker & Docker Compose
- **Validation**: class-validator & class-transformer

## Project Structure

```text
backend/
├── prisma/                      # Prisma ORM configuration
│   ├── schema.prisma           # Database schema definition
│   ├── seed.ts                 # Database seeding script
│   ├── migrations/             # Database migrations
│   └── seeders/                # Seeder factory files
│       └── users.factory.ts    # User seeding logic
│
├── src/
│   ├── auth/                   # Authentication module
│   │   ├── auth.controller.ts  # Auth endpoints (login, refresh)
│   │   ├── auth.service.ts     # Auth business logic
│   │   ├── auth.module.ts      # Auth module configuration
│   │   ├── decorators/         # Custom decorators (CurrentUser, Roles)
│   │   ├── dto/                # Data transfer objects
│   │   ├── guards/             # Auth guards (JWT, Local, Roles)
│   │   └── strategies/         # Passport strategies
│   │       ├── jwt.strategy.ts     # JWT authentication
│   │       └── local.strategy.ts   # Email/password authentication
│   │
│   ├── user/                   # User module
│   │   ├── user.controller.ts  # User CRUD endpoints
│   │   ├── user.service.ts     # User business logic
│   │   ├── dto/                # User DTOs
│   │   └── entities/           # User entity
│   │
│   ├── prisma/                 # Prisma service module
│   │   ├── prisma.service.ts   # Prisma client wrapper
│   │   └── prisma.module.ts    # Prisma module configuration
│   │
│   ├── common/                 # Shared utilities
│   │   ├── filters/            # Exception filters
│   │   ├── interceptors/       # Response transformers
│   │   ├── interfaces/         # Common interfaces
│   │   └── utils/              # Helper functions
│   │
│   ├── app.module.ts           # Root application module
│   └── main.ts                 # Application entry point
│
├── test/                       # E2E tests
├── docker-compose.yml          # Docker services configuration
├── Dockerfile                  # Application container definition
└── package.json                # Dependencies and scripts
```

## Authentication Strategies

The application implements two Passport.js authentication strategies:

### 1. Local Strategy (Email/Password)

**Location**: `src/auth/strategies/local.strategy.ts`

**Purpose**: Handles initial user login with email and password credentials.

**How it works**:

- Accepts `email` and `password` from the request body
- Validates credentials against hashed passwords in the database
- Uses bcrypt for password verification
- Returns user object if credentials are valid
- Throws `UnauthorizedException` if credentials are invalid

**Usage**:

```typescript
// Protected by LocalAuthGuard
POST /auth/login
Body: { "email": "user@example.com", "password": "password123" }
```

### 2. JWT Strategy (Bearer Token)

**Location**: `src/auth/strategies/jwt.strategy.ts`

**Purpose**: Validates JWT tokens for protected routes.

**How it works**:

- Extracts JWT token from the `Authorization` header (Bearer token)
- Validates token signature using the secret key from environment variables
- Decodes token payload containing user information (userId, email, role)
- Attaches user data to the request object for use in route handlers
- Automatically rejects expired or invalid tokens

**Usage**:

```typescript
// Protected by JwtAuthGuard
GET /users/profile
Headers: { "Authorization": "Bearer <jwt_token>" }
```

**Token Payload Structure**:

```json
{
  "sub": 1,           // User ID
  "email": "user@example.com",
  "role": "USER",     // or "ADMIN"
  "iat": 1699999999,  // Issued at
  "exp": 1700086399   // Expiration time
}
```

## Development Setup

### Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose
- Git

### Option 1: Docker Setup (Recommended)

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd backend
   ```

2. **Create environment file**

   ```bash
   # Create .env file in the root directory
   cp .env.example .env  # or create manually
   ```

   Example `.env` configuration:

   ```env
   # Application
   NODE_ENV=development
   PORT=3000

   # Database
   DATABASE_URL=postgresql://deskbird:deskbird321@localhost:5433/deskbird?schema=public

   # JWT
   JWT_SECRET=your-secret-key-change-in-production
   JWT_EXPIRES_IN=1d

   # Seeding
   SEED_ADMIN_USER=true
   SEED_RANDOM_USERS=10
   ```

3. **Start the application with Docker**

   ```bash
   docker compose up -d
   ```

   This command will:
   - Start PostgreSQL database
   - Run Prisma migrations
   - Seed the database
   - Start the NestJS application in development mode

4. **Access the application**
   - API: <http://localhost:3000>
   - Swagger Documentation: <http://localhost:3000/api>

5. **View logs**

   ```bash
   docker compose logs -f app
   ```

6. **Stop the application**

   ```bash
   docker compose down
   ```

### Option 2: Local Setup (Without Docker)

1. **Clone and install dependencies**

   ```bash
   git clone <repository-url>
   cd backend
   npm install
   ```

2. **Setup PostgreSQL database**
   - Install PostgreSQL locally
   - Create a database named `deskbird`
   - Update `DATABASE_URL` in `.env`

3. **Run Prisma migrations**

   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```

4. **Seed the database** (see next section)

5. **Start the development server**

   ```bash
   npm run start:dev
   ```

## Database Seeding

The application uses Prisma for database seeding with configurable options.

### Seeding Configuration

Control seeding behavior via environment variables in `.env`:

```env
# Seed a default admin user (admin@deskbird.com)
SEED_ADMIN_USER=true

# Seed N random users (e.g., 10 users)
SEED_RANDOM_USERS=10
```

### Seed Script

The seed script is located at `prisma/seed.ts` and uses factories from `prisma/seeders/users.factory.ts`.

### Running Seeds

**With Docker** (automatic on startup):

```bash
docker compose up -d
# Seeds run automatically via docker-compose command
```

**Manual seeding** (with Docker running):

```bash
docker compose exec app npm run prisma:seed
```

**Local development**:

```bash
npm run prisma:seed
```

### Default Admin Credentials

When `SEED_ADMIN_USER=true`, a default admin account is created with credentials displayed in the application logs.

**Viewing admin credentials**:

- **Docker setup**: Check container logs
  
   ```bash
   ```bash
   # Linux/macOS
   docker compose logs app | grep "Admin user created"

   # Windows (PowerShell)
   docker compose logs app | Select-String "Admin user created"

   # Windows (Command Prompt)
   docker compose logs app | findstr "Admin user created"
   ```

- **Local setup**: Check terminal output during seed execution
  
   ```bash
   npm run prisma:seed
   ```

The admin credentials are randomly generated and logged once during the initial database seeding.

## Running the Application

### Available Scripts

```bash
npm run start          # Start application
npm run start:dev      # Start in watch mode
npm run start:debug    # Start in debug mode
npm run build          # Build for production
npm run format         # Format code with Prettier
npm run lint           # Lint code with ESLint
```

## Testing

```bash
# Unit tests
npm run test

# Watch mode
npm run test:watch

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## License

This project is licensed under UNLICENSED.
