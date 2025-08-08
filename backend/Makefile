# Makefile for Ping Backend

.PHONY: help install db-up db-down db-migrate db-upgrade dev test lint format

help:
	@echo "Available commands:"
	@echo "  install     - Install dependencies"
	@echo "  db-up       - Start PostgreSQL container"
	@echo "  db-down     - Stop PostgreSQL container"
	@echo "  db-migrate  - Generate new migration"
	@echo "  db-upgrade  - Run database migrations"
	@echo "  dev         - Run development server"
	@echo "  test        - Run tests"
	@echo "  lint        - Run linter"
	@echo "  format      - Format code"

install:
	pip install -e ".[dev]"

db-up:
	docker-compose up -d postgres
	@echo "Waiting for PostgreSQL to be ready..."
	@while ! docker-compose exec postgres pg_isready -U ping_user -d ping_db -q; do sleep 1; done
	@echo "PostgreSQL is ready!"

db-down:
	docker-compose down

db-migrate:
	alembic revision --autogenerate -m "$(MSG)"

db-upgrade:
	alembic upgrade head

dev:
	uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

test:
	pytest -v

lint:
	ruff check .

format:
	black .
	ruff check --fix .
