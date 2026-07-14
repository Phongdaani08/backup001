# PostgreSQL Database Setup Automation Script
#
# This script terminates active connections, recreates the 'ai_genbi' database
# on port 5433, applies SQL migrations, and runs 'cargo run' to compile and seed users.

$PG_USER = "postgres"
$PG_PASSWORD = "admin1234"
$PG_HOST = "localhost"
$PG_PORT = "5433"
$DB_NAME = "genbi"

$env:PGPASSWORD = $PG_PASSWORD

# Locate psql.exe
$PSQL_PATH = "psql"
if (-not (Get-Command "psql" -ErrorAction SilentlyContinue)) {
    $defaultPaths = @(
        "C:\Program Files\PostgreSQL\18\bin\psql.exe",
        "C:\Program Files\PostgreSQL\16\bin\psql.exe",
        "C:\Program Files\PostgreSQL\15\bin\psql.exe",
        "C:\Program Files\PostgreSQL\17\bin\psql.exe",
        "C:\Program Files\PostgreSQL\14\bin\psql.exe"
    )
    foreach ($path in $defaultPaths) {
        if (Test-Path $path) {
            $PSQL_PATH = $path
            break
        }
    }
}

Write-Host "===============================================" -ForegroundColor Yellow
Write-Host "Setting up PostgreSQL Database: $DB_NAME" -ForegroundColor Yellow
Write-Host "Using psql path: $PSQL_PATH" -ForegroundColor Gray
Write-Host "===============================================" -ForegroundColor Yellow

# 1. Terminate other connections so we can drop the DB safely
Write-Host "1. Terminating active connections to $DB_NAME..." -ForegroundColor Cyan
& $PSQL_PATH -U $PG_USER -h $PG_HOST -p $PG_PORT -d postgres -c "SELECT pg_terminate_backend(pg_stat_activity.pid) FROM pg_stat_activity WHERE pg_stat_activity.datname = '$DB_NAME' AND pid <> pg_backend_pid();" 2>$null

# 2. Recreate Database
Write-Host "2. Recreating database: $DB_NAME..." -ForegroundColor Cyan
& $PSQL_PATH -U $PG_USER -h $PG_HOST -p $PG_PORT -d postgres -c "DROP DATABASE IF EXISTS $DB_NAME;"
& $PSQL_PATH -U $PG_USER -h $PG_HOST -p $PG_PORT -d postgres -c "CREATE DATABASE $DB_NAME;"

if ($LASTEXITCODE -eq 0) {
    Write-Host "Success: Database $DB_NAME recreated successfully!" -ForegroundColor Green
} else {
    Write-Host "Error: Failed to create database. Please check connection credentials." -ForegroundColor Red
    exit 1
}

# 3. Apply schema scripts directly to enable SQLx macro checks during compile
Write-Host "3. Applying SQL migrations to structure the database..." -ForegroundColor Cyan
& $PSQL_PATH -U $PG_USER -h $PG_HOST -p $PG_PORT -d $DB_NAME -f migrations/0001_init.sql
& $PSQL_PATH -U $PG_USER -h $PG_HOST -p $PG_PORT -d $DB_NAME -f migrations/0002_auth_schema.sql

if ($LASTEXITCODE -eq 0) {
    Write-Host "Success: Database schemas applied successfully!" -ForegroundColor Green
} else {
    Write-Host "Error: Failed to apply database schemas." -ForegroundColor Red
    exit 1
}

# 4. Boot backend (compilation will succeed because schemas are present, and seeding will run)
Write-Host "4. Booting Rust backend..." -ForegroundColor Cyan
& cargo run
