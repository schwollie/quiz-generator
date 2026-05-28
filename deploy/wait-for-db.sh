#!/bin/sh
set -e

if [ -n "$DATABASE_URL" ]; then
  host="${DATABASE_URL#*@}"
  host="${host%%/*}"
  dbhost="${host%%:*}"
  dbport="${host#*:}"
  dbport="${dbport%%\?*}"
  dbport="${dbport:-5432}"
  user="${POSTGRES_USER:-postgres}"

  echo "Waiting for Postgres at ${dbhost}:${dbport}..."
  until pg_isready -h "$dbhost" -p "$dbport" -U "$user" >/dev/null 2>&1; do
    sleep 1
  done

  dbname="${POSTGRES_DB:-quiz_generator}"
  echo "Verifying database credentials..."
  until PGPASSWORD="${POSTGRES_PASSWORD}" psql -h "$dbhost" -p "$dbport" -U "$user" -d "$dbname" -c "SELECT 1" >/dev/null 2>&1; do
    sleep 1
  done
  echo "Postgres is ready (${dbname})."

  if [ -d "/app/prisma/migrations" ]; then
    echo "Applying SQL migrations (if needed)..."
    has_quiz_table="$(PGPASSWORD="${POSTGRES_PASSWORD}" psql -h "$dbhost" -p "$dbport" -U "$user" -d "$dbname" -tAc "SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='Quiz';")"
    if [ "$has_quiz_table" != "1" ]; then
      for migration in /app/prisma/migrations/*/migration.sql; do
        [ -f "$migration" ] || continue
        echo "Running migration: $migration"
        PGPASSWORD="${POSTGRES_PASSWORD}" psql -h "$dbhost" -p "$dbport" -U "$user" -d "$dbname" -v ON_ERROR_STOP=1 -f "$migration"
      done
    else
      has_job_table="$(PGPASSWORD="${POSTGRES_PASSWORD}" psql -h "$dbhost" -p "$dbport" -U "$user" -d "$dbname" -tAc "SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='QuizGenerationJob';")"
      if [ "$has_job_table" != "1" ]; then
        job_migration="/app/prisma/migrations/20260528200000_quiz_generation_job/migration.sql"
        if [ -f "$job_migration" ]; then
          echo "Running migration: $job_migration"
          PGPASSWORD="${POSTGRES_PASSWORD}" psql -h "$dbhost" -p "$dbport" -U "$user" -d "$dbname" -v ON_ERROR_STOP=1 -f "$job_migration"
        fi
      fi
    fi
  fi
fi

exec "$@"
