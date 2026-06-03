# Docker Orchestration - WealthGuard AI

This directory contains container assets for deployment. The primary configuration file `docker-compose.yml` is located in the root of the project to allow quick bootstrapping.

## How to Spin Up the Platform

1. Make sure **Docker** and **Docker Compose** are installed on your machine.
2. From the root directory of the project, run:
   ```bash
   docker-compose up --build
   ```
3. Once running, you can access the platform components:
   * **Frontend**: [http://localhost:3000](http://localhost:3000)
   * **Backend Documentation**: [http://localhost:8000/docs](http://localhost:8000/docs)
   * **PostgreSQL Engine**: `localhost:5432`
   * **Redis Cache Node**: `localhost:6379`
