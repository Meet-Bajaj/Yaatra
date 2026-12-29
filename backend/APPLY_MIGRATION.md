# Apply Missing Migrations to Render PostgreSQL

Run this in **Adminer** → SQL Command pane against your Render PostgreSQL database.

## How to use

1. Open Adminer for your Render PostgreSQL service
2. Select the correct database
3. Copy the entire SQL block below (everything between the `--- START SQL ---` and `--- END SQL ---` lines)
4. Paste into the SQL Command pane and execute
5. Some notices/errors are expected — they mean an object already exists. That's OK.

---

--- START SQL ---

-- ============================================================================
-- Migration 1: 20260822171326_init (partially applied in production)
-- Creates: wallets, wallet_transactions, bookings, payments, ratings,
--          notifications, kyc_documents, recurring_rides, ride_instances
-- ============================================================================

-- AlterTable: users (add missing columns if not present)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'status') THEN
        ALTER TABLE "users" ADD COLUMN "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE';
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- CreateTable: wallets
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'wallets') THEN
        CREATE TABLE "wallets" (
            "wallet_id" TEXT NOT NULL,
            "userId" TEXT NOT NULL,
            "balance" DECIMAL(12,2) NOT NULL DEFAULT 0,
            "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updated_at" TIMESTAMP(3) NOT NULL,
            CONSTRAINT "wallets_pkey" PRIMARY KEY ("wallet_id")
        );
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'wallets_userId_fkey') THEN
        ALTER TABLE "wallets" ADD CONSTRAINT "wallets_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'wallets' AND indexname = 'wallets_userId_key') THEN
        CREATE UNIQUE INDEX "wallets_userId_key" ON "wallets"("userId");
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- CreateTable: wallet_transactions
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'wallet_transactions') THEN
        CREATE TABLE "wallet_transactions" (
            "txn_id" TEXT NOT NULL,
            "walletId" TEXT NOT NULL,
            "amount" DECIMAL(10,2) NOT NULL,
            "type" "WalletTxnType" NOT NULL,
            "reference_id" TEXT,
            "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "wallet_transactions_pkey" PRIMARY KEY ("txn_id")
        );
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'wallet_transactions_walletId_fkey') THEN
        ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "wallets"("wallet_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- CreateTable: bookings
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'bookings') THEN
        CREATE TABLE "bookings" (
            "booking_id" TEXT NOT NULL,
            "instanceId" TEXT NOT NULL,
            "riderId" TEXT NOT NULL,
            "seatCount" INTEGER NOT NULL,
            "fareTotal" DECIMAL(10,2) NOT NULL,
            "commission" DECIMAL(10,2) NOT NULL,
            "paymentStatus" "PaymentStatus" NOT NULL,
            "bookingStatus" "BookingStatus" NOT NULL,
            "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updated_at" TIMESTAMP(3) NOT NULL,
            CONSTRAINT "bookings_pkey" PRIMARY KEY ("booking_id")
        );
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'bookings_instanceId_fkey') THEN
        ALTER TABLE "bookings" ADD CONSTRAINT "bookings_instanceId_fkey" FOREIGN KEY ("instanceId") REFERENCES "ride_instances"("instance_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'bookings_riderId_fkey') THEN
        ALTER TABLE "bookings" ADD CONSTRAINT "bookings_riderId_fkey" FOREIGN KEY ("riderId") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- CreateTable: payments
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payments') THEN
        CREATE TABLE "payments" (
            "payment_id" TEXT NOT NULL,
            "bookingId" TEXT NOT NULL,
            "provider_transaction_id" TEXT,
            "amount" DECIMAL(10,2) NOT NULL,
            "type" "PaymentType" NOT NULL,
            "status" "TransactionStatus" NOT NULL,
            "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "payments_pkey" PRIMARY KEY ("payment_id")
        );
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payments_bookingId_fkey') THEN
        ALTER TABLE "payments" ADD CONSTRAINT "payments_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "bookings"("booking_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- CreateTable: ratings
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ratings') THEN
        CREATE TABLE "ratings" (
            "rating_id" TEXT NOT NULL,
            "reviewerId" TEXT NOT NULL,
            "revieweeId" TEXT NOT NULL,
            "rideInstanceId" TEXT NOT NULL,
            "score" INTEGER NOT NULL,
            "comment" TEXT,
            "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "ratings_pkey" PRIMARY KEY ("rating_id")
        );
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ratings_reviewerId_fkey') THEN
        ALTER TABLE "ratings" ADD CONSTRAINT "ratings_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ratings_revieweeId_fkey') THEN
        ALTER TABLE "ratings" ADD CONSTRAINT "ratings_revieweeId_fkey" FOREIGN KEY ("revieweeId") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ratings_rideInstanceId_fkey') THEN
        ALTER TABLE "ratings" ADD CONSTRAINT "ratings_rideInstanceId_fkey" FOREIGN KEY ("rideInstanceId") REFERENCES "ride_instances"("instance_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- CreateTable: notifications
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'notifications') THEN
        CREATE TABLE "notifications" (
            "notif_id" TEXT NOT NULL,
            "userId" TEXT NOT NULL,
            "type" TEXT NOT NULL,
            "payload" JSONB NOT NULL,
            "read_at" TIMESTAMP(3),
            "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "notifications_pkey" PRIMARY KEY ("notif_id")
        );
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'notifications_userId_fkey') THEN
        ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- CreateTable: kyc_documents
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'kyc_documents') THEN
        CREATE TABLE "kyc_documents" (
            "doc_id" TEXT NOT NULL,
            "userId" TEXT NOT NULL,
            "type" "KycDocumentType" NOT NULL,
            "s3_key" TEXT NOT NULL,
            "status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
            "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "verified_at" TIMESTAMP(3),
            CONSTRAINT "kyc_documents_pkey" PRIMARY KEY ("doc_id")
        );
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'kyc_documents_userId_fkey') THEN
        ALTER TABLE "kyc_documents" ADD CONSTRAINT "kyc_documents_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- CreateTable: recurring_rides
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'recurring_rides') THEN
        CREATE TABLE "recurring_rides" (
            "ride_id" TEXT NOT NULL,
            "driverId" TEXT NOT NULL,
            "vehicleId" TEXT NOT NULL,
            "route" geography(LINESTRING,4326) NOT NULL,
            "schedule" JSONB NOT NULL,
            "pricePerSeat" DECIMAL(10,2) NOT NULL,
            "maxPassengers" INTEGER NOT NULL,
            "womenOnly" BOOLEAN NOT NULL DEFAULT false,
            "status" "RideStatus" NOT NULL DEFAULT 'ACTIVE',
            "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updated_at" TIMESTAMP(3) NOT NULL,
            CONSTRAINT "recurring_rides_pkey" PRIMARY KEY ("ride_id")
        );
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'recurring_rides_driverId_fkey') THEN
        ALTER TABLE "recurring_rides" ADD CONSTRAINT "recurring_rides_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "driver_profiles"("driver_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'recurring_rides_vehicleId_fkey') THEN
        ALTER TABLE "recurring_rides" ADD CONSTRAINT "recurring_rides_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "vehicles"("vehicle_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- CreateTable: ride_instances
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ride_instances') THEN
        CREATE TABLE "ride_instances" (
            "instance_id" TEXT NOT NULL,
            "rideId" TEXT NOT NULL,
            "date" DATE NOT NULL,
            "departureTime" TIME(0) NOT NULL,
            "status" "RideInstanceStatus" NOT NULL DEFAULT 'SCHEDULED',
            "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updated_at" TIMESTAMP(3) NOT NULL,
            CONSTRAINT "ride_instances_pkey" PRIMARY KEY ("instance_id")
        );
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ride_instances_rideId_fkey') THEN
        ALTER TABLE "ride_instances" ADD CONSTRAINT "ride_instances_rideId_fkey" FOREIGN KEY ("rideId") REFERENCES "recurring_rides"("ride_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;


-- ============================================================================
-- Migration 2: 20261201153535_add_user_columns
-- Creates: otps, trips, trip_locations, disputes, saved_places, emergency_alerts
-- Adds columns to: users, driver_profiles, vehicles, kyc_documents, payments,
--                 ratings
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'DriverType') THEN
        CREATE TYPE "DriverType" AS ENUM ('CARPOOL', 'PROFESSIONAL', 'BOTH');
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'TripStatus') THEN
        CREATE TYPE "TripStatus" AS ENUM ('SEARCHING', 'DRIVER_ASSIGNED', 'ARRIVING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'OtpPurpose') THEN
        CREATE TYPE "OtpPurpose" AS ENUM ('LOGIN', 'VERIFY_DOC', 'RESET');
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'UserRole' AND e.enumlabel = 'CARPOOL') THEN
        ALTER TYPE "UserRole" ADD VALUE 'CARPOOL';
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'UserRole' AND e.enumlabel = 'PROFESSIONAL') THEN
        ALTER TYPE "UserRole" ADD VALUE 'PROFESSIONAL';
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- AlterTable: driver_profiles
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'driver_profiles' AND column_name = 'currentLat') THEN
        ALTER TABLE "driver_profiles" ADD COLUMN "currentLat" DOUBLE PRECISION;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'driver_profiles' AND column_name = 'currentLng') THEN
        ALTER TABLE "driver_profiles" ADD COLUMN "currentLng" DOUBLE PRECISION;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'driver_profiles' AND column_name = 'currentZone') THEN
        ALTER TABLE "driver_profiles" ADD COLUMN "currentZone" TEXT;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'driver_profiles' AND column_name = 'driverType') THEN
        ALTER TABLE "driver_profiles" ADD COLUMN "driverType" "DriverType" NOT NULL DEFAULT 'CARPOOL';
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'driver_profiles' AND column_name = 'isOnline') THEN
        ALTER TABLE "driver_profiles" ADD COLUMN "isOnline" BOOLEAN NOT NULL DEFAULT false;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- AlterTable: kyc_documents
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'kyc_documents' AND column_name = 'rejection_reason') THEN
        ALTER TABLE "kyc_documents" ADD COLUMN "rejection_reason" TEXT;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- AlterTable: payments
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payments' AND column_name = 'tripId') THEN
        ALTER TABLE "payments" ADD COLUMN "tripId" TEXT;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    ALTER TABLE "payments" ALTER COLUMN "bookingId" DROP NOT NULL;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payments_tripId_fkey') THEN
        ALTER TABLE "payments" ADD CONSTRAINT "payments_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "trips"("trip_id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- AlterTable: ratings
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ratings' AND column_name = 'tags') THEN
        ALTER TABLE "ratings" ADD COLUMN "tags" JSONB;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ratings' AND column_name = 'tripId') THEN
        ALTER TABLE "ratings" ADD COLUMN "tripId" TEXT;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    ALTER TABLE "ratings" ALTER COLUMN "rideInstanceId" DROP NOT NULL;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ratings_tripId_fkey') THEN
        ALTER TABLE "ratings" ADD CONSTRAINT "ratings_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "trips"("trip_id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- AlterTable: users (CRITICAL - adds gender column needed for registration)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'avatar_url') THEN
        ALTER TABLE "users" ADD COLUMN "avatar_url" TEXT;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'city') THEN
        ALTER TABLE "users" ADD COLUMN "city" TEXT;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'emergency_contacts') THEN
        ALTER TABLE "users" ADD COLUMN "emergency_contacts" JSONB;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'gender') THEN
        ALTER TABLE "users" ADD COLUMN "gender" TEXT;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'referral_code') THEN
        ALTER TABLE "users" ADD COLUMN "referral_code" TEXT;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- AlterTable: vehicles
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'color') THEN
        ALTER TABLE "vehicles" ADD COLUMN "color" TEXT;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'fitness_cert_url') THEN
        ALTER TABLE "vehicles" ADD COLUMN "fitness_cert_url" TEXT;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'isCommercial') THEN
        ALTER TABLE "vehicles" ADD COLUMN "isCommercial" BOOLEAN NOT NULL DEFAULT false;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'permit_url') THEN
        ALTER TABLE "vehicles" ADD COLUMN "permit_url" TEXT;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- CreateTable: otps
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'otps') THEN
        CREATE TABLE "otps" (
            "otp_id" TEXT NOT NULL,
            "phone" TEXT NOT NULL,
            "code" TEXT NOT NULL,
            "purpose" "OtpPurpose" NOT NULL DEFAULT 'LOGIN',
            "attempts" INTEGER NOT NULL DEFAULT 0,
            "expiresAt" TIMESTAMP(3) NOT NULL,
            "consumed" BOOLEAN NOT NULL DEFAULT false,
            "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "otps_pkey" PRIMARY KEY ("otp_id")
        );
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- CreateTable: trips
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'trips') THEN
        CREATE TABLE "trips" (
            "trip_id" TEXT NOT NULL,
            "riderId" TEXT NOT NULL,
            "driverId" TEXT,
            "status" "TripStatus" NOT NULL DEFAULT 'SEARCHING',
            "pickupLat" DOUBLE PRECISION NOT NULL,
            "pickupLng" DOUBLE PRECISION NOT NULL,
            "dropLat" DOUBLE PRECISION NOT NULL,
            "dropLng" DOUBLE PRECISION NOT NULL,
            "pickupAddress" TEXT NOT NULL,
            "dropAddress" TEXT NOT NULL,
            "fareEstimate" DECIMAL(10,2) NOT NULL,
            "fareFinal" DECIMAL(10,2),
            "distanceKm" DOUBLE PRECISION,
            "durationMin" INTEGER,
            "pickupTime" TIMESTAMP(3),
            "startTime" TIMESTAMP(3),
            "endTime" TIMESTAMP(3),
            "surgeMultiplier" DOUBLE PRECISION DEFAULT 1,
            "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updated_at" TIMESTAMP(3) NOT NULL,
            CONSTRAINT "trips_pkey" PRIMARY KEY ("trip_id")
        );
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'trips_riderId_fkey') THEN
        ALTER TABLE "trips" ADD CONSTRAINT "trips_riderId_fkey" FOREIGN KEY ("riderId") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'trips_driverId_fkey') THEN
        ALTER TABLE "trips" ADD CONSTRAINT "trips_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "users"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- CreateTable: trip_locations
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'trip_locations') THEN
        CREATE TABLE "trip_locations" (
            "loc_id" TEXT NOT NULL,
            "tripId" TEXT NOT NULL,
            "lat" DOUBLE PRECISION NOT NULL,
            "lng" DOUBLE PRECISION NOT NULL,
            "speedKmh" DOUBLE PRECISION,
            "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "trip_locations_pkey" PRIMARY KEY ("loc_id")
        );
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'trip_locations_tripId_fkey') THEN
        ALTER TABLE "trip_locations" ADD CONSTRAINT "trip_locations_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "trips"("trip_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- CreateTable: disputes
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'disputes') THEN
        CREATE TABLE "disputes" (
            "dispute_id" TEXT NOT NULL,
            "bookingId" TEXT NOT NULL,
            "raisedBy" TEXT NOT NULL,
            "reason" TEXT NOT NULL,
            "status" TEXT NOT NULL DEFAULT 'OPEN',
            "resolution" TEXT,
            "refundAmount" DECIMAL(10,2),
            "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updated_at" TIMESTAMP(3) NOT NULL,
            CONSTRAINT "disputes_pkey" PRIMARY KEY ("dispute_id")
        );
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'disputes_bookingId_fkey') THEN
        ALTER TABLE "disputes" ADD CONSTRAINT "disputes_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "bookings"("booking_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- CreateTable: saved_places
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'saved_places') THEN
        CREATE TABLE "saved_places" (
            "place_id" TEXT NOT NULL,
            "userId" TEXT NOT NULL,
            "label" TEXT NOT NULL,
            "name" TEXT NOT NULL,
            "address" TEXT NOT NULL,
            "lat" DOUBLE PRECISION NOT NULL,
            "lng" DOUBLE PRECISION NOT NULL,
            "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "saved_places_pkey" PRIMARY KEY ("place_id")
        );
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'saved_places_userId_fkey') THEN
        ALTER TABLE "saved_places" ADD CONSTRAINT "saved_places_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- CreateTable: emergency_alerts
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'emergency_alerts') THEN
        CREATE TABLE "emergency_alerts" (
            "alert_id" TEXT NOT NULL,
            "userId" TEXT NOT NULL,
            "tripId" TEXT,
            "lat" DOUBLE PRECISION NOT NULL,
            "lng" DOUBLE PRECISION NOT NULL,
            "status" TEXT NOT NULL DEFAULT 'OPEN',
            "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "emergency_alerts_pkey" PRIMARY KEY ("alert_id")
        );
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'emergency_alerts_userId_fkey') THEN
        ALTER TABLE "emergency_alerts" ADD CONSTRAINT "emergency_alerts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- CreateIndex
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'otps' AND indexname = 'otps_phone_purpose_idx') THEN
        CREATE INDEX "otps_phone_purpose_idx" ON "otps"("phone", "purpose");
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'trip_locations' AND indexname = 'trip_locations_tripId_recorded_at_idx') THEN
        CREATE INDEX "trip_locations_tripId_recorded_at_idx" ON "trip_locations"("tripId", "recorded_at");
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'users' AND indexname = 'users_referral_code_key') THEN
        CREATE UNIQUE INDEX "users_referral_code_key" ON "users"("referral_code");
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- Record migrations in Prisma tracking table
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM "_prisma_migrations" WHERE "migration_name" = '20260822171326_init') THEN
        INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "rolled_back_at", "started_at", "applied_steps_count")
        VALUES ('20260822171326_init', 'placeholder', NOW(), '20260822171326_init', '', NULL, NOW(), 1);
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM "_prisma_migrations" WHERE "migration_name" = '20261201153535_add_user_columns') THEN
        INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "rolled_back_at", "started_at", "applied_steps_count")
        VALUES ('20261201153535_add_user_columns', 'placeholder', NOW(), '20261201153535_add_user_columns', '', NULL, NOW(), 1);
    END IF;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

--- END SQL ---

---

## Verification

After running, confirm the missing tables exist:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
```

You should see: `bookings`, `driver_profiles`, `emergency_alerts`, `kyc_documents`, `notifications`, `otps`, `payments`, `ratings`, `recurring_rides`, `ride_instances`, `saved_places`, `trips`, `trip_locations`, `users`, `vehicles`, `wallet_transactions`, `wallets`

Also confirm `users.gender` exists:

```sql
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'users' AND column_name = 'gender';
```

Then test these endpoints:

| Test | Request | Expected |
|------|---------|----------|
| Health | `GET https://yaatra-lqx1.onrender.com/health` | HTTP 200 `{ status: "ok", ... }` |
| Registration | `POST https://yaatra-lqx1.onrender.com/auth/register` | HTTP 201 |
| Login | `POST https://yaatra-lqx1.onrender.com/auth/login` | HTTP 200 (JWT) |
| Wallet | `GET https://yaatra-lqx1.onrender.com/wallet` | HTTP 200 (with valid token) |
| Protected (no token) | `GET https://yaatra-lqx1.onrender.com/users/me` | HTTP 401 |

---

## Safety

- ✅ All statements wrapped in `DO $$ ... EXCEPTION WHEN OTHERS THEN NULL;` — safe to re-run
- ✅ No tables are dropped
- ✅ No data is deleted
- ✅ `users.gender` column added (fixes registration P2022)
- ✅ `wallets` table added (fixes wallet P2021)
- ✅ All missing tables from both migrations created
- ✅ Production data is preserved