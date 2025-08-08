# Ping Architecture - Stage 1

## 🎯 Overview

Ping is a mobile-first application that connects people who need help with those willing to provide it through a gamified coin-staking system. This document outlines the architecture for Stage 1 (MVP).

## 🏛️ System Architecture

```mermaid
graph TB
    subgraph "Mobile App (Kivy)"
        MA[Mobile App]
        WV[WebView + Leaflet]
        SC[Screen Controller]
    end
    
    subgraph "Backend (FastAPI)"
        API[REST API]
        AUTH[Auth Service]
        DB[Database Layer]
    end
    
    subgraph "Data Layer"
        PG[(PostgreSQL)]
        JSON[JSON Storage]
    end
    
    MA --> API
    WV --> OSM[OpenStreetMap]
    API --> AUTH
    API --> DB
    DB --> PG
    MA --> JSON
    
    style MA fill:#e1f5fe
    style API fill:#f3e5f5
    style PG fill:#e8f5e8
```

## 📱 Mobile Application (Kivy)

### Screen Flow

```mermaid
graph LR
    AUTH[Auth Screen] --> MAP[Map Screen]
    MAP --> CREATE[Create Ping]
    MAP --> MYPINGS[My Pings]
    CREATE --> MAP
    MYPINGS --> MAP
    MAP --> AUTH
```

### Key Components

- **AuthScreen**: User registration and login
- **MapScreen**: Main interface with Leaflet map
- **CreatePingScreen**: Form for creating help requests
- **MyPingsScreen**: User's ping history (stub)
- **APIClient**: Backend communication layer

### Technology Stack

- **UI Framework**: Kivy (cross-platform)
- **Maps**: Leaflet.js + OpenStreetMap
- **HTTP Client**: Python requests
- **Storage**: Kivy JsonStore (for tokens)

## 🔧 Backend API (FastAPI)

### API Structure

```mermaid
graph TB
    subgraph "API Endpoints"
        HEALTH[GET /health]
        
        subgraph "Auth"
            REG[POST /auth/register]
            LOGIN[POST /auth/login]
        end
        
        subgraph "Wallet"
            WALLET[GET /wallet/me]
        end
        
        subgraph "Pings"
            CREATE_PING[POST /pings]
            NEARBY[GET /pings/near]
        end
    end
    
    subgraph "Middleware"
        CORS[CORS Middleware]
        JWT[JWT Auth]
    end
    
    subgraph "Services"
        AUTH_SVC[Auth Service]
        PING_SVC[Ping Service]
        WALLET_SVC[Wallet Service]
    end
```

### Technology Stack

- **Framework**: FastAPI
- **Database**: PostgreSQL + SQLAlchemy
- **Migrations**: Alembic
- **Authentication**: JWT (PyJWT)
- **Password Hashing**: Passlib with bcrypt
- **Validation**: Pydantic

## 🗃️ Data Models

### Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--|| WALLET : has
    USER ||--o{ PING : creates
    USER ||--o{ TRANSACTION : sends
    USER ||--o{ TRANSACTION : receives
    PING ||--o{ TRANSACTION : relates_to

    USER {
        int id PK
        string email UK
        string password_hash
        datetime created_at
    }
    
    WALLET {
        int id PK
        int user_id FK
        decimal balance
    }
    
    PING {
        int id PK
        int creator_id FK
        decimal lat
        decimal lon
        string note
        decimal stake
        enum status
        datetime created_at
    }
    
    TRANSACTION {
        int id PK
        int from_user_id FK
        int to_user_id FK
        int ping_id FK
        decimal amount
        enum status
        datetime created_at
    }
```

### Model Details

#### User
- Primary entity for authentication
- Stores email and hashed password
- One-to-one relationship with Wallet

#### Wallet
- Stores user's Ping Coin balance
- Initialized with 100 demo coins
- Future: Will handle escrow and transfers

#### Ping
- Represents a help request
- Contains location, description, and stake
- Status: OPEN, ACCEPTED, CANCELLED

#### Transaction (Placeholder)
- Future escrow and transfer system
- Links users, pings, and amounts
- Status: PENDING, SETTLED

## 🔐 Security Architecture

### Authentication Flow

```mermaid
sequenceDiagram
    participant M as Mobile App
    participant A as Auth API
    participant D as Database
    
    M->>A: POST /auth/register {email, password}
    A->>A: Hash password
    A->>D: Store user + create wallet
    A->>M: User created
    
    M->>A: POST /auth/login {email, password}
    A->>D: Verify credentials
    A->>A: Generate JWT tokens
    A->>M: {access_token, refresh_token}
    
    M->>A: API calls with Bearer token
    A->>A: Validate JWT
    A->>M: Protected resource
```

### Security Features

- **Password Hashing**: bcrypt with salt
- **JWT Authentication**: Access tokens (30 min) + Refresh tokens (7 days)
- **CORS Protection**: Configured origins
- **Input Validation**: Pydantic schemas
- **SQL Injection Prevention**: SQLAlchemy ORM

## 🗺️ Map Integration

### Leaflet Implementation

```mermaid
graph TB
    subgraph "Mobile WebView"
        HTML[map.html]
        LEAFLET[Leaflet.js]
        OSM[OpenStreetMap Tiles]
    end
    
    subgraph "Map Features"
        MARKERS[Ping Markers]
        LOCATION[Current Location]
        POPUP[Info Popups]
        CLICK[Click Handlers]
    end
    
    HTML --> LEAFLET
    LEAFLET --> OSM
    LEAFLET --> MARKERS
    LEAFLET --> LOCATION
    MARKERS --> POPUP
    LEAFLET --> CLICK
```

### Map Components

- **Base Layer**: OpenStreetMap tiles (no API key required)
- **Current Location**: Simulated NYC coordinates
- **Ping Markers**: Custom icons with popup info
- **Interactivity**: Click handlers for future features

## 📊 API Design Patterns

### RESTful Principles

- **Resource-based URLs**: `/pings`, `/wallet/me`
- **HTTP Methods**: GET (retrieve), POST (create)
- **Status Codes**: 200 (success), 401 (unauthorized), 400 (bad request)
- **JSON Communication**: Request/response bodies

### Error Handling

```python
{
    "detail": "Error message",
    "status_code": 400
}
```

### Authentication Pattern

```http
Authorization: Bearer <jwt_token>
```

## 🔄 Development Workflow

### Backend Development

1. **Database Changes**: Create Alembic migration
2. **API Changes**: Update routes, schemas, models
3. **Testing**: Add/update pytest tests
4. **Documentation**: Update OpenAPI docs (auto-generated)

### Mobile Development

1. **Screen Development**: Create/modify Kivy screens
2. **API Integration**: Update APIClient methods
3. **Testing**: Manual testing on desktop
4. **Future**: Buildozer for Android packaging

## 🚀 Deployment Strategy (Future)

### Backend Deployment

```mermaid
graph LR
    DEV[Development] --> STAGING[Staging]
    STAGING --> PROD[Production]
    
    subgraph "Production"
        LB[Load Balancer]
        API1[API Instance 1]
        API2[API Instance 2]
        DB[(PostgreSQL)]
        REDIS[(Redis Cache)]
    end
    
    LB --> API1
    LB --> API2
    API1 --> DB
    API2 --> DB
    API1 --> REDIS
    API2 --> REDIS
```

### Mobile Deployment

- **Android**: Buildozer → APK → Google Play Store
- **iOS**: Future BeeWare/Toga or Kivy iOS
- **Web**: Future PWA version

## 🔮 Future Architecture (Stages 2-5)

### Stage 2: Ping Lifecycle
- Add accept/reject endpoints
- Counter-offer negotiation system
- Ping state management

### Stage 3: Escrow System
- Transaction processing
- Arrival confirmation
- Dispute resolution

### Stage 4: Real-time Features
- WebSocket integration
- Live location updates
- Push notifications

### Stage 5: Production Ready
- Microservices architecture
- Message queues
- Monitoring and logging
- CI/CD pipelines

## 📈 Scalability Considerations

### Current Limitations

- **Single Instance**: Backend runs on one server
- **Polling**: Mobile app polls for updates
- **Simple Queries**: No geographic indexing
- **Memory Storage**: Tokens stored locally

### Future Improvements

- **Geographic Indexing**: PostGIS for efficient location queries
- **Caching**: Redis for session and frequently accessed data
- **Message Queues**: For async processing
- **CDN**: For map tiles and static assets
- **Monitoring**: Application performance monitoring

## 🧪 Testing Strategy

### Backend Testing

- **Unit Tests**: Individual function testing
- **Integration Tests**: API endpoint testing
- **Database Tests**: In-memory SQLite for speed
- **Authentication Tests**: JWT token validation

### Mobile Testing

- **Manual Testing**: Desktop Kivy app
- **Future**: Automated UI testing
- **Device Testing**: Various screen sizes

## 📚 Technology Decisions

### Why FastAPI?
- **Performance**: Async support, fast serialization
- **Developer Experience**: Auto-documentation, type hints
- **Standards**: OpenAPI, JSON Schema compliance

### Why Kivy?
- **Cross-platform**: Single codebase for mobile
- **Python**: Consistent language across stack
- **Flexibility**: Custom UI components possible

### Why PostgreSQL?
- **Reliability**: ACID compliance, mature
- **Geographic**: Future PostGIS support
- **Ecosystem**: Great Python integration

### Why Leaflet?
- **Open Source**: No API key restrictions
- **Lightweight**: Fast loading in WebView
- **Extensible**: Rich plugin ecosystem

This architecture provides a solid foundation for the Ping application while maintaining flexibility for future enhancements.
