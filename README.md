# WEALTHGUARD AI — Real-Time Portfolio Risk & Market Anomaly Detection

WealthGuard AI is an industry-grade, full-stack AI fintech SaaS platform designed to monitor stock portfolios, perform real-time risk analytics (VaR 95/99%, Sharpe, Drawdowns), and detect market anomalies. The platform utilizes a hybrid **Isolation Forest** (statistical outliers) and **LSTM** (sequential temporal patterns) machine learning ensemble, complete with **SHAP explanations** to audit the flagged features.

---

## 🚀 Key Features

* **Real-Time Portfolio Manager**: Perform CRUD operations on active stock holdings (`AAPL`, `TSLA`, `NVDA`, `MSFT`, `AMZN`, `RELIANCE.NS`, `TCS.NS`, `INFY.NS`), with automatic sector classifications.
* **Risk Analytics Engine**: Calculates parametric Value-at-Risk (VaR 95% & 99%), annualized portfolio volatility, Sharpe ratio, and Maximum Drawdown. Includes a covariance-based diversification score.
* **Macro Stress Tester**: Simulate how your portfolio holds up during historical shocks (e.g. 2008 Financial Crisis, COVID Liquidity Crash, Tech Sector Bubble Pop).
* **Explainable AI (SHAP)**: Inspect black-box predictions. Click on flagged anomalies to generate horizontal charts explaining which features (volume spikes, RSI drops, momentum shifts) triggered the AI alert.
* **AI Market summary**: Receive automated risk assessment briefs analyzing your portfolio’s sector allocations, volatility indices, and active warnings.
* **Docker Compose Ready**: One-command orchestration for frontend, backend, PostgreSQL, and Redis containers.
* **High-Fidelity Model Simulator**: Out-of-the-box local execution. If trained weights are not loaded, the server automatically runs mathematical models (GBM price paths, technical indicator thresholds) to guarantee full platform interactivity.

---

## 📂 Project Structure

```
wealthguard-ai/
├── backend/
│   ├── app/
│   │   ├── core/          # App configurations & security parameters
│   │   ├── models/        # SQLAlchemy tables (User, Holding, RiskMetric, etc.)
│   │   ├── routes/        # API routers (auth, portfolio, market, risk, etc.)
│   │   ├── services/      # Business logic (yfinance cache, risk math)
│   │   ├── ml/            # ML loader, inference engine, SHAP explainer
│   │   └── main.py        # FastAPI app entry point
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/           # Next.js 15 pages and app router
│   │   ├── components/    # Navigation template, charts, grids
│   │   ├── lib/           # Fetch clients and endpoints mapping
│   │   └── globals.css    # Premium CSS styling
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   └── Dockerfile
├── kaggle_training/
│   ├── train_pipeline.py  # Python training script
│   ├── wealthguard-training.ipynb  # Interactive Kaggle Notebook
│   └── README.md          # Kaggle operations guide
├── docs/
│   └── architecture.md    # System architecture and Mermaid flowcharts
├── models/                # Target folder for trained Kaggle serializations
├── data/                  # Temp storage for market data indicators cache
├── docker-compose.yml     # Container builder configurations
└── README.md              # Master guide
```

---

## 🛠️ Setup & Local Running Guide

### Option 1: Docker Compose (Recommended)

To spin up all services (Next.js, FastAPI, PostgreSQL, Redis) simultaneously, run:
```bash
docker-compose up --build
```
* **Frontend UI**: [http://localhost:3000](http://localhost:3000)
* **Backend Docs (Swagger)**: [http://localhost:8000/docs](http://localhost:8000/docs)

---

### Option 2: Local Manual Setup (No Docker required)

#### 1. Setup Backend API
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # On Windows
   .\venv\Scripts\activate
   # On macOS/Linux
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the FastAPI development server:
   ```bash
   uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```
   *Note: On startup, the API will automatically initialize a local SQLite file (`wealthguard.db`) if PostgreSQL is not active, allowing zero-configuration boot.*

#### 2. Setup Frontend UI
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Start the Next.js development server:
   ```bash
   npm run dev
   ```
4. Open your browser to [http://localhost:3000](http://localhost:3000).

---

## 🧠 Machine Learning Workflow

1. Open the [Kaggle Model Training Guide](./kaggle_training/README.md).
2. Upload the [wealthguard-training.ipynb](./kaggle_training/wealthguard-training.ipynb) to Kaggle.
3. Train the model using a GPU accelerator and download the output models:
   * `scaler.pkl`
   * `isolation_forest.pkl`
   * `lstm_model.h5`
   * `shap_explainer.pkl`
4. Copy these 4 files into the local [models/](./models/) directory. The backend will automatically transition from simulation mode to loading your custom-trained Kaggle models on the next request!

---

## 📊 Core API Endpoints

| Endpoint | Method | Description |
|---|---|---|
| `/api/v1/auth/register` | `POST` | Create a new user account |
| `/api/v1/auth/login` | `POST` | Authenticate credentials and return JWT token |
| `/api/v1/portfolio` | `GET` | Get user portfolio and holdings |
| `/api/v1/portfolio/holdings` | `POST` | Add a stock position (AAPL, NVDA, TSLA, etc.) |
| `/api/v1/market/live` | `GET` | Fetch current quotes & changes for supported tickers |
| `/api/v1/risk/metrics` | `GET` | Calculate portfolio Volatility, Sharpe, Drawdown, VaR 95/99% |
| `/api/v1/anomaly/detect` | `GET` | Scan ticker timeline for price/volume sequential anomalies |
| `/api/v1/explain/shap` | `POST` | Explain model prediction using SHAP contributions |
| `/api/v1/dashboard/summary` | `GET` | Unified payload endpoint compiled for high-speed dashboard loading |

---

## 🛡️ License

This project is open-source and ready for showcase in hackathons, portfolios, and research reviews.
