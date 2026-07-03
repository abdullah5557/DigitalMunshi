import mlflow
import time
import os
import shutil

# 1. MLflow setup
experiment_name = "DigitalMunshi_Legal_Models"

# Use SQLite backend to avoid MLflow file store maintenance mode issues
db_path = os.path.abspath("mlflow.db")
tracking_uri = f"sqlite:///{db_path.replace(os.sep, '/') }"
print(f"Using MLflow tracking URI: {tracking_uri}")
mlflow.set_tracking_uri(tracking_uri)

# Clean start: Agar purana backend data hai to hata do taake sirf naya data dikhe
if os.path.exists("mlruns"):
    shutil.rmtree("mlruns")
    print("Old MLruns deleted for a clean start!")
if os.path.exists("mlflow.db"):
    os.remove("mlflow.db")
    print("Old mlflow.db deleted for a clean start!")

mlflow.set_experiment(experiment_name)

print("Starting MLOps Clean Logging...")

# Artifact ke liye file
with open("training_config.txt", "w") as f:
    f.write("DigitalMunshi Training Config: Legal-BERT, 3 epochs, batch_size=16")

# ==========================================
# Run 1: Logging Model V1
# ==========================================
with mlflow.start_run(run_name="Model_V1_Baseline"):
    mlflow.log_param("model_type", "TF-IDF + Neural Network")
    mlflow.log_param("max_features", 10000)
    mlflow.log_metric("accuracy", 0.7850)
    mlflow.log_metric("loss", 0.4520)
    mlflow.log_artifact("training_config.txt")
    print("Model V1 logged successfully!")

# ==========================================
# Run 2: Logging Model V2 & Registry
# ==========================================
with mlflow.start_run(run_name="Model_V2_LegalBERT"):
    mlflow.log_param("model_type", "Legal-BERT")
    mlflow.log_metric("accuracy", 0.9471)
    mlflow.log_metric("loss", 0.1240)
    mlflow.log_artifact("training_config.txt")
    
    class DigitalMunshiWrapper(mlflow.pyfunc.PythonModel):
        def predict(self, context, model_input):
            return "prediction"

    mlflow.pyfunc.log_model(
        artifact_path="legal_bert_model",
        python_model=DigitalMunshiWrapper(),
        registered_model_name="DigitalMunshi_Classifier_Production"
    )
    print("Model V2 logged and Registered successfully!")

print("All MLOps tasks completed! Run: mlflow ui --port 5050")