# PostgreSQL Database Setup Automation Script
#
# This script terminates active connections, recreates the 'ai_genbi' database
# on port 5433, and runs 'cargo run' to apply all migrations and default user seeds.

$PG_USER = "postgres"
$PG_PASSWORD = "admin1234"
$PG_HOST = "localhost"
$PG_PORT = "5433"
$DB_NAME = "ai_genbi"

$env:PGPASSWORD = $PG_PASSWORD

Write-Host "===============================================" -ForegroundColor Yellow
Write-Host "Setting up PostgreSQL Database: $DB_NAME" -ForegroundColor Yellow
Write-Host "===============================================" -ForegroundColor Yellow

# 1. Terminate other connections so we can drop the DB safely
Write-Host "1. Terminating active connections to $DB_NAME..." -ForegroundColor Cyan
& psql -U $PG_USER -h $PG_HOST -p $PG_PORT -d postgres -c "SELECT pg_terminate_backend(pg_stat_activity.pid) FROM pg_stat_activity WHERE pg_stat_activity.datname = '$DB_NAME' AND pid <> pg_backend_pid();" 2>$null

# 2. Recreate Database
Write-Host "2. Recreating database: $DB_NAME..." -ForegroundColor Cyan
& psql -U $PG_USER -h $PG_HOST -p $PG_PORT -d postgres -c "DROP DATABASE IF EXISTS $DB_NAME;"
& psql -U $PG_USER -h $PG_HOST -p $PG_PORT -d postgres -c "CREATE DATABASE $DB_NAME;"

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Database $DB_NAME recreated successfully!" -ForegroundColor Green
} else {
    Write-Host "✗ Failed to create database. Please check connection credentials." -ForegroundColor Red
    exit 1
}

# 3. Boot backend to run migrations & seed default users
Write-Host "3. Booting Rust backend to apply migrations and seed users..." -ForegroundColor Cyan
& cargo run
