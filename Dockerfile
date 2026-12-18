# Stage 1: Build React SPA
FROM node:20-alpine AS frontend-builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html tsconfig.json tailwind.config.js postcss.config.js vite.config.ts ./
COPY src ./src
RUN npm run build

# Stage 2: Python + Flask + Gunicorn Production Runtime
FROM python:3.12-slim
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    FLASK_CONFIG=production \
    PORT=5000

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
COPY --from=frontend-builder /app/dist ./dist

# Ensure model artifacts and runtime directories exist
RUN mkdir -p database uploads trained_models datasets && \
    python -c "from ai.predict import get_model_and_scaler; get_model_and_scaler()"

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:5000/api/health')" || exit 1

CMD ["sh", "-c", "gunicorn --bind 0.0.0.0:${PORT:-5000} --workers 2 --threads 4 --timeout 120 \"app:create_app('production')\""]
