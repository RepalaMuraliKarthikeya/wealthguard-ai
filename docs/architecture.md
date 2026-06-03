# System Architecture & Diagrams - WealthGuard AI

This document details the system design, database schemas, web request routers, and model training pipelines.

---

## 1. High-Level System Architecture

```mermaid
graph TD
    User([User Browser]) -->|Next.js 15 Frontend| FE[React SPA Container]
    FE -->|HTTP API Requests| BE[FastAPI Backend Engine]
    BE -->|SQLAlchemy ORM| DB[(PostgreSQL Database)]
    BE -->|Live Quotes & Technicals| YF[yfinance API Client]
    BE -->|Model Loader / Inference| ML[ML Inference Engine]
    ML -->|Serializations| MDir[models/ directory]
    
    subgraph Kaggle Pipeline
        KN[Kaggle T4 Kernel] -->|Fetch & Train| KT[train_pipeline.py]
        KT -->|Export Serialized Weights| MDir
    end
```

---

## 2. Database Architecture (ER Diagram)

```mermaid
erDiagram
    USERS {
        int id PK
        string email UK
        string hashed_password
        string full_name
        datetime created_at
    }
    PORTFOLIOS {
        int id PK
        int user_id FK
        string name
        datetime created_at
    }
    HOLDINGS {
        int id PK
        int portfolio_id FK
        string ticker
        float quantity
        float buy_price
        datetime purchase_date
        string sector
    }
    RISK_METRICS {
        int id PK
        int portfolio_id FK
        float var_95
        float var_99
        float volatility
        float sharpe_ratio
        float max_drawdown
        float diversification_score
        datetime date
    }
    ANOMALIES {
        int id PK
        string ticker INDEX
        datetime date
        string anomaly_type
        float score
        string description
        string features_json
        string status
    }
    ALERTS {
        int id PK
        int user_id FK
        string type
        string severity
        string message
        boolean is_read
        datetime created_at
    }

    USERS ||--o{ PORTFOLIOS : owns
    USERS ||--o{ ALERTS : receives
    PORTFOLIOS ||--o{ HOLDINGS : contains
    PORTFOLIOS ||--o{ RISK_METRICS : records
```

---

## 3. FastAPI Request Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    actor User as Client Browser
    participant API as FastAPI Router
    participant Auth as JWT Guard
    participant Service as Risk/ML Service
    participant DB as SQLite/Postgres DB
    
    User->>API: GET /api/v1/dashboard/summary
    activate API
    API->>Auth: Verify OAuth2 Token
    activate Auth
    Auth-->>API: User Context Validated
    deactivate Auth
    
    API->>DB: Fetch Active Assets & Holdings
    DB-->>API: Return Holdings list
    
    API->>Service: Calculate Portfolio Risk & Scan Anomalies
    activate Service
    Service->>Service: Compute Co-variance & VaR 95/99%
    Service->>Service: ML Anomaly Inference & SHAP explanation
    Service-->>API: Combined Metrics & Flags
    deactivate Service
    
    API->>DB: Log RiskMetric & Alert records
    API-->>User: Return Dashboard JSON Payload (<250ms)
    deactivate API
```

---

## 4. Machine Learning & Anomaly Detection Pipeline

```mermaid
flowchart TD
    A[Fetch Stock OHLCV yfinance] --> B[Feature Engineering Indicators]
    B --> C{Training Regime?}
    C -->|Kaggle Pipeline| D[Inject Synthetic Anomalies 3%]
    D --> E[Scaler Fitting]
    E --> F[Train Isolation Forest]
    E --> G[Train LSTM Sequence Windows]
    F --> H[Generate SHAP Tree Explainer]
    G --> I[Serialise Weights models/]
    F --> I
    H --> I
    
    C -->|FastAPI Inference| J{Model Files Present?}
    J -->|Yes| K[Load weights & Scale Inputs]
    K --> L[Evaluate Outlier Metrics]
    L --> M[Yield SHAP explanation charts]
    J -->|No| N[Trigger High-Fidelity Math Simulator]
    N --> M
```
