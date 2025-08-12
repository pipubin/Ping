# Telegram Bot Setup для Ping

## 🚀 Быстрый старт

### 1. Установка зависимостей
```bash
# В виртуальном окружении проекта
pip install aiogram==3.1.1 aiohttp
```

### 2. Получение токена бота
1. Напишите @BotFather в Telegram
2. Создайте нового бота командой `/newbot`
3. Укажите имя и username бота
4. Скопируйте полученный токен

### 3. Настройка переменных окружения
Создайте файл `.env.telegram` или добавьте в существующий `.env`:
```ini
BOT_TOKEN=ваш_токен_от_botfather
WEBHOOK_URL=https://your-domain.com/telegram/webhook
BACKEND_URL=http://localhost:8000
DATABASE_URL=sqlite:///./test.db
```

### 4. Запуск

#### Локальное тестирование (polling mode)
```bash
# В первом терминале - FastAPI backend
cd backend
source ../.venv/bin/activate
python -m uvicorn app.main:app --reload --port 8000

# Во втором терминале - Telegram bot
python bot.py
```

#### Продакшн (webhook mode)
1. Разместите проект на сервере с HTTPS
2. Обновите WEBHOOK_URL в .env
3. Запустите:
```bash
# Backend на порту 8000
uvicorn app.main:app --host 0.0.0.0 --port 8000

# Bot на порту 8001  
python bot.py
```

## 📱 Функции Telegram бота

### ✅ Реализовано:
- 🎯 Команда `/start` с приветствием
- 🚀 WebApp для создания пингов
- 📌 Просмотр созданных пингов
- 💰 Информация о кошельке
- 🗺️ Интерактивная карта в WebApp
- 📍 Автоматическое геокодирование адресов
- 🛣️ Построение маршрутов

### 🔧 Технические особенности:
- Автоматическое создание пользователей из Telegram
- Интеграция с существующим FastAPI backend
- Поддержка SQLite и PostgreSQL
- Красивый UI с новым логотипом
- Responsive дизайн для мобильных устройств

## 🌐 WebApp интерфейс

WebApp доступен по адресу: `http://localhost:8000/webapp/index.html`

### Возможности:
- 🗺️ Leaflet карта с маршрутизацией
- 📍 Поиск адресов через Nominatim
- 🎯 Визуальное построение маршрутов
- 💰 Настройка ставки в Ping Coins
- 📝 Добавление сообщений к пингу
- 🏙️ Выбор города

## 🧪 Тестирование

### Тестовый сценарий:
1. Отправьте `/start` боту
2. Нажмите "🚀 Создать пинг"
3. Заполните адреса "Откуда" и "Куда"
4. Дождитесь построения маршрута на карте
5. Укажите ставку и сообщение
6. Нажмите "Создать пинг"
7. Проверьте "📌 Мои пинги"

### API эндпоинты для тестирования:
```bash
# Получить пинги пользователя Telegram
curl "http://localhost:8000/api/v1/pings/user/TELEGRAM_USER_ID"

# Получить кошелек пользователя Telegram  
curl "http://localhost:8000/api/v1/wallet/TELEGRAM_USER_ID"

# Создать пинг (используется ботом)
curl -X POST "http://localhost:8000/api/v1/pings/telegram" \
  -H "Content-Type: application/json" \
  -d '{
    "from_address": "Центр",
    "to_address": "Вокзал", 
    "bid_amount": 50,
    "message": "Тестовый пинг",
    "telegram_user_id": 123456789,
    "telegram_username": "testuser",
    "telegram_first_name": "Test"
  }'
```

## 🔒 Безопасность

⚠️ **Для продакшна:**
- Смените JWT_SECRET_KEY
- Используйте HTTPS для webhook
- Ограничьте CORS origins
- Настройте правильную БД (PostgreSQL)
- Добавьте rate limiting

## 📋 TODO для доработки

- [ ] Уведомления о новых пингах в радиусе
- [ ] Система принятия пингов
- [ ] Чат между пользователями  
- [ ] Геолокация пользователя
- [ ] Административная панель
- [ ] Аналитика и статистика

## 🆘 Troubleshooting

### Проблема: "Error 409: Conflict"
Webhook уже установлен. Сбросьте:
```bash
curl -X POST "https://api.telegram.org/bot{BOT_TOKEN}/deleteWebhook"
```

### Проблема: Конфликты зависимостей
Создайте отдельное окружение для бота или обновите FastAPI:
```bash
pip install --upgrade fastapi pydantic
```

### Проблема: WebApp не открывается
Проверьте что FastAPI запущен и доступен по указанному BACKEND_URL.
