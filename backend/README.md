# Yaatra Backend

NestJS-based backend API for the Yaatra shared mobility platform.

## Tech Stack

- **Framework:** NestJS (TypeScript)
- **Database:** PostgreSQL (via Prisma ORM)
- **Cache / Sessions:** Redis (Upstash)
- **Auth:** JWT + OTP (Twilio / Msg91)
- **Payments:** Razorpay
- **Storage:** MinIO (S3-compatible)
- **Push:** Firebase Cloud Messaging (FCM)
- **Maps:** Google Maps API

## Project Structure

```
backend/
├── prisma/
│   ├── schema.prisma        # Prisma data model
│   ├── migrations/          # DB migrations
│   └── seed.ts              # Seed script
├── src/
│   ├── app.module.ts        # Root module
│   ├── main.ts              # Bootstrap entry point
│   ├── prisma/              # PrismaService
│   ├── config/              # Configuration
│   ├── common/              # Guards, filters, pipes, middleware
│   ├── modules/             # Feature modules (users, wallet, ride, etc.)
│   └── auth/                # Authentication
├── .env                     # Local environment variables (gitignored)
├── .env.example             # Environment template
├── package.json
├── nest-cli.json
├── tsconfig.json
└── tsconfig.build.json
```

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

Copy the example file and fill in your values:

```bash
cp .env.example .env
```

Required variables:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret for signing JWT tokens |
| `REDIS_URL` | Redis connection string |
| `OTP_PROVIDER` | `twilio` or `msg91` |
| `TWILIO_ACCOUNT_SID` | Twilio account SID |
| `TWILIO_AUTH_TOKEN` | Twilio auth token |
| `TWILIO_FROM_NUMBER` | Twilio sender phone number |
| `RAZORPAY_KEY_ID` | Razorpay key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret |
| `FCM_SERVER_KEY` | Firebase Cloud Messaging server key |
| `MINIO_ENDPOINT` | MinIO / S3 endpoint |
| `MINIO_ACCESS_KEY` | MinIO access key |
| `MINIO_SECRET_KEY` | MinIO secret key |
| `MINIO_BUCKET` | MinIO bucket name |
| `GOOGLE_MAPS_API_KEY` | Google Maps API key |
| `CORS_ORIGIN` | Comma-separated allowed frontend origins |
| `PORT` | Server port (default: 5001) |

> ⚠️ Never commit `.env`. It is gitignored. Use `.env.example` as the template.

### 3. Generate Prisma Client

```bash
npx prisma generate
```

### 4. Run database migrations

```bash
npx prisma migrate dev
```

### 5. Seed the database (optional)

```bash
npm run seed
```

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run start` | Development mode |
| `npm run start:dev` | Watch mode |
| `npm run start:prod` | Production mode (requires build) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run lint` | Run ESLint with fix |
| `npm run test` | Run unit tests |
| `npm run test:e2e` | Run e2e tests |
| `npm run seed` | Seed the database |

### Running the Seed

Locally:

```bash
npm run seed
```

On Render, run the seed manually via the Render shell (or add it to your build command if you want it on every deploy):

```bash
npx tsx prisma/seed.ts
```

> ⚠️ Seeding inserts test data. Only run it on a fresh database or when you want to reset sample data. Do not add it to the automatic build command unless you want it to run on every deploy.


## Deployment on Render

### Build Command

```
npm install && npx prisma generate && npx prisma migrate deploy && npm run build
```

### Start Command

```
npm run start:prod
```

### Environment Variables

Set all variables from `.env.example` in the Render dashboard under **Environment Variables**. Use your production values (not the localhost placeholders).

### Health Check

A health check endpoint is available at:

```
GET /health
```

It is public (no auth required) and returns:

```json
{
  "status": "ok",
  "timestamp": "2026-11-25T...",
  "uptime": 123.45
}
```

Use `https://your-service.onrender.com/health` for Render health checks / uptime monitoring.

## Notes

- `.env` is gitignored and must not be committed.
- Prisma migrations are stored in `prisma/migrations/` and should be committed.
- No `Dockerfile` is used; Render builds via Nixpacks using the build/start commands above.
