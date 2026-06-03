# Saved Models Directory

Place your serialized Kaggle model weights here to enable production-grade ML inference:

1. `scaler.pkl`
2. `isolation_forest.pkl`
3. `lstm_model.h5`
4. `shap_explainer.pkl`

When the system boots, the backend scanner loads these objects automatically. If they are absent, the application runs in a high-fidelity mathematical simulation mode to ensure immediately responsive operations.
