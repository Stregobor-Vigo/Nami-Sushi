# Nami Sushi · frontend

Витрина, личный кабинет и управление заказами работают с существующим Spring Boot API. Исходники приложения расположены в [`nami-sushi/`](nami-sushi/).

## Запуск через Docker

В `backend/.env` задайте `DB_PASSWORD` и Base64-ключ `JWT_SECRET` длиной не менее 32 байт после декодирования. Остальные параметры имеют значения по умолчанию. Существующие параметры базы можно сохранить. Запускайте из корня репозитория:

```bash
cd backend
docker compose up -d --build
docker compose ps
```

Frontend по умолчанию доступен на `http://localhost:3000`. Nginx обслуживает SPA и передаёт `/api/*` в сервис `backend:8080` через внутреннюю сеть Compose. `FRONTEND_PORT` меняет только порт хоста frontend. Первый запуск базы создаёт начальные категории. Товары добавляет администратор с уже назначенной через операционный процесс ролью.

## Локальная разработка

Нужен Node.js 24. Запустите Spring Boot в доступном окружении, затем выполните:

```bash
cd frontend/nami-sushi
npm ci
npm run dev
```

Vite по умолчанию использует локальный порт 5173 и проксирует `/api` в `http://127.0.0.1:8080`. Если backend находится на другом порту, задайте `BACKEND_ORIGIN` в локальном `.env` по [примеру](nami-sushi/.env.example). Для React используйте относительный `VITE_API_BASE_URL=/api/v1`, чтобы браузер сохранял общий origin. Значения `VITE_*` доступны клиенту. Валюта и единица веса в UI настраиваются через `VITE_CURRENCY` и `VITE_WEIGHT_UNIT`.

## Проверки

```bash
npm run lint
npm run format:check
npm run typecheck
npm run test:coverage
npm run build
npx playwright install chromium
npm run test:e2e:real
```

Для реального E2E нужны Java 21, Maven, Docker и Chromium. Скрипт создаёт свою PostgreSQL на временном хранилище и останавливает её после запуска. Для уже собранного приложения можно передать `NAMI_E2E_JAR` с путём к JAR этой же версии backend. Подробнее в [руководстве по тестированию](../docs/frontend/TESTING.md) и [развёртыванию](../docs/frontend/DEPLOYMENT.md).
