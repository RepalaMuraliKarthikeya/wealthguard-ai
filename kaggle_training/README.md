# Kaggle Model Training Guide - WealthGuard AI

To achieve production-grade performance and train the hybrid **Isolation Forest + LSTM** models on historical market data (over the last 5-10 years), we offload the training compute to **Kaggle** using a GPU/T4-accelerated kernel. 

This folder contains the interactive Jupyter notebook and standalone training pipeline scripts.

## Step-by-Step Training Guide

### 1. Upload to Kaggle
1. Log in to your [Kaggle Account](https://www.kaggle.com).
2. Click **Create** > **New Notebook**.
3. Go to **File** > **Import Notebook** and select the local file [wealthguard-training.ipynb](./wealthguard-training.ipynb).

### 2. Configure Accelerator
1. In the right panel of the Kaggle editor, locate **Notebook settings**.
2. Click on **Accelerator** and select **GPU T4 x2** or **GPU P100** (this speeds up LSTM training epochs).
3. Toggle **Internet on** to allow `yfinance` to pull live stock ticker history from the Yahoo Finance API.

### 3. Run Pipeline Cells
Execute all cells in the notebook. This will perform the following pipeline phases:
* **Feature Engineering**: Calculates Daily Returns, 21-day Rolling Volatility, 10-day Momentum, Volume Spikes, RSI, MACD, and Bollinger Bands.
* **Synthetic Anomaly Injection**: Injects extreme crashes, volume explosions, and market spikes into 3% of the historical logs.
* **Isolation Forest**: Fits an outlier model targeting structural price deviations.
* **LSTM Neural Network**: Trains an sequential LSTM network with early stopping.
* **Explainable AI (SHAP)**: Constructs a SHAP tree explainer to score how each technical feature shifts the anomaly risk score.

### 4. Download and Deploy Weights
Once training concludes, download the serialized weights from the Kaggle working folder `/kaggle/working/models/`:
* `isolation_forest.pkl`
* `lstm_model.h5`
* `scaler.pkl`
* `shap_explainer.pkl`

Place these files in the local project's `models/` directory:
```bash
wealthguard-ai/
└── models/
    ├── isolation_forest.pkl
    ├── lstm_model.h5
    ├── scaler.pkl
    └── shap_explainer.pkl
```

If these files are missing, the FastAPI backend will run in a **High-Fidelity Model Simulation Mode** out-of-the-box, ensuring immediate system functionality during local development.
