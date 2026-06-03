import os
import numpy as np
import pandas as pd
import yfinance as yf
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import IsolationForest
from sklearn.metrics import precision_recall_fscore_support, classification_report, confusion_matrix
import tensorflow as tf
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense, Dropout
import joblib
import shap
import matplotlib.pyplot as plt

# Define Constants
TICKERS = ["AAPL", "TSLA", "NVDA", "MSFT", "AMZN", "RELIANCE.NS", "TCS.NS", "INFY.NS"]
START_DATE = "2016-01-01"
END_DATE = "2026-01-01"
MODEL_DIR = "../models"
DATA_DIR = "../data"

# Create directories if not exists
os.makedirs(MODEL_DIR, exist_ok=True)
os.makedirs(DATA_DIR, exist_ok=True)

def fetch_stock_data():
    """Step 1: Fetch stock data using yfinance"""
    print("--- Step 1: Fetching stock data ---")
    data_list = []
    for ticker in TICKERS:
        print(f"Fetching data for {ticker}...")
        df = yf.download(ticker, start=START_DATE, end=END_DATE)
        if df.empty:
            print(f"Warning: Empty data for {ticker}")
            continue
        df = df.reset_index()
        # Flatten columns if multi-index (common in yfinance newer versions)
        if isinstance(df.columns, pd.MultiIndex):
            df.columns = [c[0] if c[1] == '' else c[0] for c in df.columns]
        df['Ticker'] = ticker
        data_list.append(df)
    
    if not data_list:
        raise ValueError("No data fetched. Check internet connection and tickers.")
    
    combined_df = pd.concat(data_list, ignore_index=True)
    # Ensure standard names
    combined_df = combined_df.rename(columns={
        'Date': 'date', 'Open': 'open', 'High': 'high', 
        'Low': 'low', 'Close': 'close', 'Adj Close': 'adj_close', 'Volume': 'volume'
    })
    # Lowercase all columns for ease
    combined_df.columns = [c.lower() for c in combined_df.columns]
    
    print(f"Total rows fetched: {len(combined_df)}")
    return combined_df

def engineer_features(df):
    """Step 3: Engineer technical features per stock ticker"""
    print("--- Step 3: Feature Engineering ---")
    processed_dfs = []
    
    for ticker, group in df.groupby('ticker'):
        # Sort by date
        group = group.sort_values('date').copy()
        
        # 1. Daily returns
        group['daily_return'] = group['close'].pct_change()
        
        # 2. Rolling volatility (21 days)
        group['rolling_volatility'] = group['daily_return'].rolling(window=21).std()
        
        # 3. Simple Moving Averages (20 & 50 days)
        group['sma_20'] = group['close'].rolling(window=20).mean()
        group['sma_50'] = group['close'].rolling(window=50).mean()
        
        # 4. Momentum (10 days price ratio)
        group['momentum'] = group['close'] / group['close'].shift(10) - 1.0
        
        # 5. Volume Spike (Volume relative to 20-day mean)
        group['volume_ma'] = group['volume'].rolling(window=20).mean()
        group['volume_spike'] = group['volume'] / (group['volume_ma'] + 1e-8)
        
        # 6. RSI (14 days)
        delta = group['close'].diff()
        gain = (delta.where(delta > 0, 0)).rolling(window=14).mean()
        loss = (-delta.where(delta < 0, 0)).rolling(window=14).mean()
        rs = gain / (loss + 1e-8)
        group['rsi'] = 100 - (100 / (1 + rs))
        
        # 7. MACD (12, 26, 9)
        ema_12 = group['close'].ewm(span=12, adjust=False).mean()
        ema_26 = group['close'].ewm(span=26, adjust=False).mean()
        group['macd_line'] = ema_12 - ema_26
        group['macd_signal'] = group['macd_line'].ewm(span=9, adjust=False).mean()
        
        # 8. Bollinger Bands (20 days, 2 stddev)
        group['bb_mid'] = group['close'].rolling(window=20).mean()
        group['bb_std'] = group['close'].rolling(window=20).std()
        group['bb_upper'] = group['bb_mid'] + (group['bb_std'] * 2)
        group['bb_lower'] = group['bb_mid'] - (group['bb_std'] * 2)
        group['bb_width'] = (group['bb_upper'] - group['bb_lower']) / (group['bb_mid'] + 1e-8)
        
        # Fill missing rolling values with forward fill, then backward fill
        features_to_fill = [
            'daily_return', 'rolling_volatility', 'sma_20', 'sma_50', 
            'momentum', 'volume_spike', 'rsi', 'macd_line', 'macd_signal', 'bb_width'
        ]
        group[features_to_fill] = group[features_to_fill].ffill().bfill().fillna(0)
        
        processed_dfs.append(group)
        
    final_df = pd.concat(processed_dfs, ignore_index=True)
    return final_df

def inject_synthetic_anomalies(df):
    """Step 4: Inject synthetic anomalies (crashes, volatility, volume explosions, fake spikes)"""
    print("--- Step 4: Injecting Synthetic Anomalies ---")
    np.random.seed(42)
    df = df.copy()
    df['is_anomaly'] = 0
    
    # We target roughly 3% anomaly injection rate
    anomaly_rate = 0.03
    num_anomalies = int(len(df) * anomaly_rate)
    
    # Choose random rows, excluding the first 50 rows of each ticker to preserve rolling calculations
    eligible_indices = []
    for ticker, group in df.groupby('ticker'):
        # Get indices of the group and skip first 50
        indices = group.index[50:]
        eligible_indices.extend(indices)
        
    injected_indices = np.random.choice(eligible_indices, size=num_anomalies, replace=False)
    
    anomaly_types = ['crash', 'spike', 'volatility', 'volume']
    
    for idx in injected_indices:
        df.loc[idx, 'is_anomaly'] = 1
        a_type = np.random.choice(anomaly_types)
        
        if a_type == 'crash':
            # Drop price by 15% to 30%
            factor = np.random.uniform(0.70, 0.85)
            df.loc[idx, 'close'] *= factor
            df.loc[idx, 'daily_return'] = factor - 1.0
            df.loc[idx, 'momentum'] = -0.25
        elif a_type == 'spike':
            # Surge price by 15% to 30%
            factor = np.random.uniform(1.15, 1.30)
            df.loc[idx, 'close'] *= factor
            df.loc[idx, 'daily_return'] = factor - 1.0
            df.loc[idx, 'momentum'] = 0.25
        elif a_type == 'volatility':
            # Inject high volatility by modifying close and returns
            df.loc[idx, 'daily_return'] = np.random.uniform(-0.12, 0.12)
            df.loc[idx, 'rolling_volatility'] *= np.random.uniform(5.0, 10.0)
        elif a_type == 'volume':
            # Increate volume by 15x to 40x
            df.loc[idx, 'volume'] *= np.random.uniform(15.0, 40.0)
            df.loc[idx, 'volume_spike'] *= np.random.uniform(15.0, 40.0)

    # Recalculate indicators that might be directly affected for these rows
    # Return features for ML
    print(f"Successfully injected {df['is_anomaly'].sum()} synthetic anomalies ({anomaly_rate*100}% of data)")
    return df

def prepare_train_test_split(df, feature_cols):
    """Split data into train and test sets by date to respect time-series structure"""
    # Sort by date
    df['date'] = pd.to_datetime(df['date'])
    df = df.sort_values('date').reset_index(drop=True)
    
    # Split: 80% train, 20% test
    split_idx = int(len(df) * 0.8)
    train_df = df.iloc[:split_idx].copy()
    test_df = df.iloc[split_idx:].copy()
    
    scaler = StandardScaler()
    
    X_train = scaler.fit_transform(train_df[feature_cols])
    X_test = scaler.transform(test_df[feature_cols])
    
    y_train = train_df['is_anomaly'].values
    y_test = test_df['is_anomaly'].values
    
    return X_train, X_test, y_train, y_test, scaler, train_df, test_df

def create_sequences(X, y, window_size=30):
    """Format tabular data into 3D windows for LSTM"""
    X_seq, y_seq = [], []
    for i in range(window_size, len(X)):
        X_seq.append(X[i-window_size:i])
        y_seq.append(y[i])
    return np.array(X_seq), np.array(y_seq)

def train_isolation_forest(X_train, y_train):
    """Step 5: Train Isolation Forest Model"""
    print("--- Step 5: Training Isolation Forest ---")
    # Setting contamination to the empirical training anomaly rate (approx 3%)
    contamination = np.mean(y_train)
    if contamination == 0:
        contamination = 0.03
    
    model = IsolationForest(
        n_estimators=150, 
        contamination=contamination, 
        random_state=42, 
        n_jobs=-1
    )
    model.fit(X_train)
    return model

def build_lstm_model(input_shape):
    """Step 6: Build LSTM model architecture"""
    model = Sequential([
        LSTM(64, input_shape=input_shape, return_sequences=True),
        Dropout(0.2),
        LSTM(32, return_sequences=False),
        Dropout(0.2),
        Dense(16, activation='relu'),
        Dense(1, activation='sigmoid')
    ])
    model.compile(
        optimizer='adam',
        loss='binary_crossentropy',
        metrics=['accuracy', tf.keras.metrics.Precision(name='precision'), tf.keras.metrics.Recall(name='recall')]
    )
    return model

def train_lstm(X_train_seq, y_train_seq, X_val_seq, y_val_seq):
    """Step 6: Train LSTM Model"""
    print("--- Step 6: Training LSTM Model ---")
    model = build_lstm_model((X_train_seq.shape[1], X_train_seq.shape[2]))
    
    # Use class weights since anomalies are rare (approx 3%)
    neg, pos = np.bincount(y_train_seq.astype(int))
    total = neg + pos
    weight_for_0 = (1 / neg) * (total / 2.0)
    weight_for_1 = (1 / pos) * (total / 2.0)
    class_weight = {0: weight_for_0, 1: weight_for_1}
    
    early_stop = tf.keras.callbacks.EarlyStopping(
        monitor='val_loss', 
        patience=5, 
        restore_best_weights=True
    )
    
    history = model.fit(
        X_train_seq, y_train_seq,
        epochs=15,
        batch_size=64,
        validation_data=(X_val_seq, y_val_seq),
        class_weight=class_weight,
        callbacks=[early_stop],
        verbose=1
    )
    return model, history

def evaluate_models(iforest, lstm, X_test, y_test, X_test_seq, y_test_seq, scaler, feature_cols):
    """Step 7: Evaluate models on precision, recall, and F1"""
    print("--- Step 7: Evaluating Models ---")
    
    # 1. Isolation Forest Evaluation
    # Isolation Forest predicts -1 for anomalies and 1 for normal
    iforest_preds_raw = iforest.predict(X_test)
    iforest_preds = np.where(iforest_preds_raw == -1, 1, 0)
    
    p_if, r_if, f_if, _ = precision_recall_fscore_support(y_test, iforest_preds, average='binary')
    print("\n[Isolation Forest Results]")
    print(classification_report(y_test, iforest_preds))
    
    # 2. LSTM Evaluation
    lstm_probs = lstm.predict(X_test_seq)
    lstm_preds = (lstm_probs > 0.5).astype(int).flatten()
    
    p_ls, r_ls, f_ls, _ = precision_recall_fscore_support(y_test_seq, lstm_preds, average='binary')
    print("\n[LSTM Results]")
    print(classification_report(y_test_seq, lstm_preds))
    
    # 3. Hybrid Ensemble (Logical OR or Avg Probs)
    # Align lengths (since LSTM sequences start at window_size=30)
    window_size = 30
    y_test_aligned = y_test[window_size:]
    iforest_preds_aligned = iforest_preds[window_size:]
    
    # We trigger anomaly if EITHER Isolation Forest OR LSTM predicts anomaly
    hybrid_preds = np.logical_or(iforest_preds_aligned, lstm_preds).astype(int)
    
    p_hy, r_hy, f_hy, _ = precision_recall_fscore_support(y_test_aligned, hybrid_preds, average='binary')
    print("\n[Hybrid Model (IF + LSTM) Ensemble Results]")
    print(classification_report(y_test_aligned, hybrid_preds))
    
    # Check if target precision of ~92% is achieved.
    # Note: To boost precision dynamically in code, we can adjust decision thresholds.
    # For LSTM, we increase threshold from 0.5 to e.g. 0.85
    lstm_high_precision_preds = (lstm_probs > 0.85).astype(int).flatten()
    p_ls_hp, r_ls_hp, f_ls_hp, _ = precision_recall_fscore_support(y_test_seq, lstm_high_precision_preds, average='binary')
    print(f"\n[LSTM High-Precision Threshold (>0.85) Results]")
    print(classification_report(y_test_seq, lstm_high_precision_preds))
    
    return hybrid_preds

def generate_shap_explanations(iforest, X_train, feature_cols):
    """Step 8: Generate SHAP explanations using Isolation Forest and save base values"""
    print("--- Step 8: Generating SHAP Explanations ---")
    # Wrap model decision function or use TreeExplainer directly
    # Note: SHAP TreeExplainer supports IsolationForest
    explainer = shap.TreeExplainer(iforest, data=X_train[:200])
    
    # Take a sample anomaly to explain
    sample_data = X_train[:5]
    shap_values = explainer.shap_values(sample_data)
    
    print("SHAP explainer generated successfully.")
    # Return explainer so we can pickle it or use it
    return explainer

def main():
    # Fetch and process
    df_raw = fetch_stock_data()
    df_features = engineer_features(df_raw)
    df_anomalies = inject_synthetic_anomalies(df_features)
    
    # Define features
    feature_cols = [
        'daily_return', 'rolling_volatility', 'sma_20', 'sma_50', 
        'momentum', 'volume_spike', 'rsi', 'macd_line', 'macd_signal', 'bb_width'
    ]
    
    # Split
    X_train, X_test, y_train, y_test, scaler, train_df, test_df = prepare_train_test_split(df_anomalies, feature_cols)
    
    # Prepare sequence data for LSTM (Window size = 30)
    window_size = 30
    X_train_seq, y_train_seq = create_sequences(X_train, y_train, window_size)
    X_test_seq, y_test_seq = create_sequences(X_test, y_test, window_size)
    
    # Train Isolation Forest
    iforest = train_isolation_forest(X_train, y_train)
    
    # Train LSTM
    # Split train seq further for validation
    val_split = int(len(X_train_seq) * 0.9)
    X_tr_seq, X_val_seq = X_train_seq[:val_split], X_train_seq[val_split:]
    y_tr_seq, y_val_seq = y_train_seq[:val_split], y_train_seq[val_split:]
    
    lstm, history = train_lstm(X_tr_seq, y_tr_seq, X_val_seq, y_val_seq)
    
    # Evaluate
    evaluate_models(iforest, lstm, X_test, y_test, X_test_seq, y_test_seq, scaler, feature_cols)
    
    # SHAP Explanations
    explainer = generate_shap_explanations(iforest, X_train, feature_cols)
    
    # Step 9 & 10: Save models for local FastAPI inference
    print("\n--- Step 9 & 10: Exporting Models ---")
    
    # Save Isolation Forest
    iforest_path = os.path.join(MODEL_DIR, "isolation_forest.pkl")
    joblib.dump(iforest, iforest_path)
    print(f"Saved Isolation Forest to {iforest_path}")
    
    # Save LSTM model
    lstm_path = os.path.join(MODEL_DIR, "lstm_model.h5")
    lstm.save(lstm_path)
    print(f"Saved LSTM Model to {lstm_path}")
    
    # Save Scaler
    scaler_path = os.path.join(MODEL_DIR, "scaler.pkl")
    joblib.dump(scaler, scaler_path)
    print(f"Saved Scaler to {scaler_path}")
    
    # Save Explainer
    explainer_path = os.path.join(MODEL_DIR, "shap_explainer.pkl")
    joblib.dump(explainer, explainer_path)
    print(f"Saved SHAP Explainer to {explainer_path}")
    
    print("\nTraining completed successfully! Ready for FastAPI deployment.")

if __name__ == "__main__":
    main()
