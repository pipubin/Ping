# Ping - Stage 1 MVP

A mobile-first app where players can drop "Pings" on a map for help requests. Others can accept, reject, or propose higher stakes. When accepted, both parties see the route, and coins transfer upon physical arrival.

## 🏗️ Project Structure

```
ping/
├── backend/          # FastAPI backend
│   ├── app/
│   │   ├── api/      # API endpoints
│   │   ├── core/     # Security, config
│   │   ├── db/       # Database setup
│   │   ├── models/   # SQLAlchemy models
│   │   └── schemas/  # Pydantic schemas
│   ├── alembic/      # Database migrations
│   ├── tests/        # Backend tests
│   └── docker-compose.yml
├── mobile/           # Kivy mobile app
│   ├── app/
│   │   └── screens/  # App screens
│   ├── assets/       # Map HTML, images
│   └── main.py       # App entry point
└── docs/            # Documentation
```

## 🚀 Quick Start

### Prerequisites

- Python 3.10+
- Docker & Docker Compose
- Git

### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend/
   ```

2. **Install dependencies:**
   ```bash
   pip install -e ".[dev]"
   ```

3. **Start PostgreSQL:**
   ```bash
   make db-up
   # or manually: docker-compose up -d postgres
   ```

4. **Create environment file:**
   ```bash
   cp env.example .env
   # Edit .env with your settings if needed
   ```

5. **Run database migrations:**
   ```bash
   make db-upgrade
   # or manually: alembic upgrade head
   ```

6. **Start the backend server:**
   ```bash
   make dev
   # or manually: uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

The backend will be available at: http://localhost:8000

**Frontend will be available at: http://localhost:8000/ (HTML/CSS/JS interface)**

### Mobile App Setup

1. **Navigate to mobile directory:**
   ```bash
   cd mobile/
   ```

2. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Update API endpoint (if needed):**
   ```bash
   # Edit app/config.py and set API_BASE_URL to your backend URL
   # Default: http://localhost:8000
   ```

4. **Run the mobile app:**
   ```bash
   python main.py
   ```

## 🔧 Environment Variables

Backend environment variables (create `.env` from `env.example`):

```bash
# Database
DATABASE_URL=postgresql://ping_user:ping_password@localhost:5432/ping_db

# JWT Security
JWT_SECRET_KEY=your-super-secret-jwt-key-change-in-production
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=30
JWT_REFRESH_TOKEN_EXPIRE_DAYS=7

# App Settings
DEBUG=True
HOST=0.0.0.0
PORT=8000
```

## 🧪 Testing

### Backend Tests

```bash
cd backend/
make test
# or manually: pytest -v
```

### API Testing

You can test the API using curl or any HTTP client:

```bash
# Set base URL for convenience
BASE="http://localhost:8000/api/v1"

# Health check
curl $BASE/health

# Register user
curl -X POST $BASE/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "password123"}'

# Login
curl -X POST $BASE/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "password123"}'
```

## 🌐 Web Frontend Usage

**Open http://localhost:8000/ in your browser**

1. **Registration:** Enter email and password, click "Зарегистрироваться"
2. **Login:** Enter credentials, click "Войти"
3. **Profile:** View wallet balance and user info
4. **API Testing:** Use built-in API test buttons to verify backend functionality

## 📱 Mobile App Usage

1. **Authentication:** Start by registering a new account or logging in
2. **Map View:** See nearby pings and your current balance
3. **Create Ping:** Tap "Create Ping" to request help
4. **Navigation:** Use bottom buttons to navigate between screens

### Current Features (Stage 1)

- ✅ User registration and login
- ✅ JWT-based authentication
- ✅ Wallet with demo balance (100 Ping Coins)
- ✅ Create and view pings on map
- ✅ OpenStreetMap integration via Leaflet
- ✅ Basic mobile UI with Kivy
- ✅ **Web frontend with HTML/CSS/JS**

### Stub Features (Coming in Later Stages)

- 🚧 Ping acceptance/rejection
- 🚧 Counter-offers and negotiation
- 🚧 Escrow and coin transfers
- 🚧 Real-time updates (WebSockets)
- 🚧 GPS tracking and arrival confirmation
- 🚧 Turn-by-turn routing

## 🛠️ Development Commands

### Backend

```bash
cd backend/

# Database
make db-up          # Start PostgreSQL
make db-down        # Stop PostgreSQL
make db-migrate     # Generate migration (MSG="description")
make db-upgrade     # Apply migrations

# Development
make dev           # Start development server
make test          # Run tests
make lint          # Run linter
make format        # Format code
```

### Mobile (Future Android Build)

```bash
cd mobile/

# Install Buildozer (for Android packaging)
pip install buildozer

# Initialize buildozer
buildozer init

# Build APK (requires Android SDK)
buildozer android debug
```

## 🌐 API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login user

### Wallet
- `GET /api/v1/wallet/me` - Get current user's wallet

### Pings
- `POST /api/v1/pings` - Create new ping
- `GET /api/v1/pings/near` - Get nearby pings

### Health
- `GET /api/v1/health` - Health check

## 🗄️ Database Schema

- **users**: User accounts (id, email, password_hash, created_at)
- **wallets**: User coin balances (user_id, balance)
- **pings**: Help requests (id, creator_id, lat, lon, note, stake, status, created_at)
- **transactions**: Coin transfers - placeholder for future stages

## 📋 Smoke Test Checklist

### Backend
1. ✅ Start PostgreSQL container
2. ✅ Run backend migrations
3. ✅ Start backend server

### Web Frontend (Recommended)
4. ✅ Open http://localhost:8000/ in browser
5. ✅ Register new user via web interface
6. ✅ Login with credentials
7. ✅ View wallet balance (100 Ping Coins)
8. ✅ Test API endpoints using built-in test buttons

### Mobile App (Alternative)
9. ✅ Register new user via mobile app
10. ✅ Login with credentials
11. ✅ View wallet balance (100 Ping Coins)
12. ✅ Create a new ping
13. ✅ See ping appear on map
14. ✅ View nearby pings

## ⚠️ Known Limitations (Stage 1)

- Location is simulated (NYC coordinates)
- Map doesn't update in real-time
- No actual GPS integration
- WebView might not work in all environments
- SQLite used in tests instead of PostgreSQL
- No user profile management
- Basic error handling

## 🔄 Next Stages

- **Stage 2**: Ping lifecycle (accept/reject/counter-offer)
- **Stage 3**: Escrow system and arrival confirmation
- **Stage 4**: Real-time updates with WebSockets
- **Stage 5**: Android packaging with Buildozer

## 🐛 Troubleshooting

### Backend Issues

- **PostgreSQL connection failed**: Ensure Docker is running and PostgreSQL container is started
- **Migration errors**: Check database URL and permissions
- **Import errors**: Ensure all dependencies are installed with `pip install -e ".[dev]"`

### Mobile Issues

- **Kivy installation**: May require additional system dependencies
- **WebView not loading**: Check that `assets/map.html` exists
- **API connection failed**: Verify backend is running and URL is correct

### Platform-Specific Notes

- **Linux**: Kivy should work out of the box
- **macOS**: May need additional Xcode tools
- **Windows**: WebView might have limitations

For more details, see `docs/ARCHITECTURE.md`.
