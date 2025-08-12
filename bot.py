# bot.py
import os
import json
import asyncio
from aiogram import Bot, Dispatcher, types, F
from aiogram.webhook.aiohttp_server import SimpleRequestHandler
from aiogram.types import WebAppInfo, InlineKeyboardMarkup, InlineKeyboardButton
from aiohttp import web
import aiohttp

BOT_TOKEN = os.getenv("BOT_TOKEN", "YOUR_TELEGRAM_BOT_TOKEN")
WEBHOOK_URL = os.getenv("WEBHOOK_URL", "https://your-domain.com/telegram/webhook")
BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:8000")

bot = Bot(token=BOT_TOKEN)
dp = Dispatcher()

@dp.message(commands=["start"])
async def cmd_start(message: types.Message):
    kb = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(
            text="🚀 Создать пинг",
            web_app=WebAppInfo(url=f"{BACKEND_URL}/webapp/index.html")
        )],
        [InlineKeyboardButton(text="📌 Мои пинги", callback_data="my_pings")],
        [InlineKeyboardButton(text="💰 Кошелек", callback_data="wallet")]
    ])
    
    welcome_text = """
🎯 *Добро пожаловать в Ping!*

Ping — это система взаимопомощи, где вы можете:
• 📍 Создавать пинги для поиска попутчиков
• 🚗 Находить поездки по нужным маршрутам  
• 💰 Зарабатывать Ping Coins за помощь
• 🤝 Помогать другим и получать помощь

Выберите действие:
    """
    
    await message.answer(welcome_text, reply_markup=kb, parse_mode="Markdown")

@dp.callback_query(F.data == "my_pings")
async def show_my_pings(callback: types.CallbackQuery):
    try:
        # Получаем пинги пользователя из backend
        user_id = callback.from_user.id
        async with aiohttp.ClientSession() as session:
            async with session.get(f"{BACKEND_URL}/api/v1/pings/user/{user_id}") as resp:
                if resp.status == 200:
                    pings = await resp.json()
                    if pings:
                        text = "📌 *Ваши пинги:*\n\n"
                        for ping in pings[:5]:  # Показываем первые 5
                            text += f"🚩 {ping.get('from_address', 'Откуда')} → {ping.get('to_address', 'Куда')}\n"
                            text += f"💰 {ping.get('bid_amount', 0)} Ping Coins\n"
                            text += f"📅 {ping.get('created_at', '')}\n\n"
                    else:
                        text = "📌 У вас пока нет пингов.\nНажмите 'Создать пинг' чтобы добавить первый!"
                else:
                    text = "❌ Ошибка загрузки пингов"
    except Exception as e:
        text = f"❌ Ошибка подключения к серверу: {e}"
    
    await callback.message.answer(text, parse_mode="Markdown")
    await callback.answer()

@dp.callback_query(F.data == "wallet")
async def show_wallet(callback: types.CallbackQuery):
    try:
        # Получаем информацию о кошельке
        user_id = callback.from_user.id
        async with aiohttp.ClientSession() as session:
            async with session.get(f"{BACKEND_URL}/api/v1/wallet/{user_id}") as resp:
                if resp.status == 200:
                    wallet = await resp.json()
                    balance = wallet.get('balance', 0)
                    text = f"""
💰 *Ваш кошелек*

🪙 Баланс: {balance} Ping Coins

📈 Как заработать Ping Coins:
• Выполняйте поездки для других пользователей
• Помогайте с доставкой
• Активно участвуйте в системе

💡 Как тратить:
• Размещайте пинги с вознаграждением
• Чем выше ставка, тем больше шансов найти помощь
                    """
                else:
                    text = "❌ Ошибка загрузки кошелька"
    except Exception as e:
        text = f"❌ Ошибка подключения: {e}"
    
    await callback.message.answer(text, parse_mode="Markdown")
    await callback.answer()

@dp.message(F.web_app_data)
async def webapp_data(message: types.Message):
    try:
        data = json.loads(message.web_app_data.data)
        
        # Создаем пинг через backend API
        ping_data = {
            "from_address": data.get("from", ""),
            "to_address": data.get("to", ""),
            "from_lat": data.get("from_lat", 0),
            "from_lng": data.get("from_lng", 0),
            "to_lat": data.get("to_lat", 0),
            "to_lng": data.get("to_lng", 0),
            "bid_amount": data.get("bid_amount", 0),
            "message": data.get("message", ""),
            "telegram_user_id": message.from_user.id,
            "telegram_username": message.from_user.username or "",
            "telegram_first_name": message.from_user.first_name or ""
        }
        
        async with aiohttp.ClientSession() as session:
            async with session.post(f"{BACKEND_URL}/api/v1/pings/telegram", json=ping_data) as resp:
                if resp.status == 200:
                    result = await resp.json()
                    
                    response_text = f"""
✅ *Пинг успешно создан!*

📍 Маршрут: {data.get('from', '')} → {data.get('to', '')}
💰 Ставка: {data.get('bid_amount', 0)} Ping Coins
📝 Сообщение: {data.get('message', 'Без сообщения')}

🔔 Мы уведомим вас, когда появятся желающие помочь!
                    """
                    
                    # Добавляем кнопку для просмотра пингов
                    kb = InlineKeyboardMarkup(inline_keyboard=[
                        [InlineKeyboardButton(text="📌 Мои пинги", callback_data="my_pings")],
                        [InlineKeyboardButton(text="🚀 Создать еще", 
                                            web_app=WebAppInfo(url=f"{BACKEND_URL}/webapp/index.html"))]
                    ])
                    
                    await message.answer(response_text, reply_markup=kb, parse_mode="Markdown")
                else:
                    await message.answer("❌ Ошибка создания пинга. Попробуйте еще раз.")
                    
    except json.JSONDecodeError:
        await message.answer("❌ Ошибка обработки данных из WebApp")
    except Exception as e:
        await message.answer(f"❌ Ошибка: {e}")

async def on_startup():
    await bot.set_webhook(WEBHOOK_URL)
    print(f"Webhook установлен: {WEBHOOK_URL}")

async def main():
    app = web.Application()
    SimpleRequestHandler(dp, bot).register(app, path="/telegram/webhook")
    await on_startup()
    return app

if __name__ == "__main__":
    web.run_app(main(), host="0.0.0.0", port=8001)
