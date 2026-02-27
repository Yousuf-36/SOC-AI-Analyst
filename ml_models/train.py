"""
ML Model Training Script.
Trains:
  1. RandomForestClassifier for alert severity classification
  2. IsolationForest for anomaly detection

Generates synthetic training data representative of real SOC events.
Run this script once before starting the backend to produce .pkl models.

Usage:
    python train.py [--samples 5000] [--output ./]
"""

import argparse
import pickle
import random
import re
from pathlib import Path

import numpy as np
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
from sklearn.preprocessing import LabelEncoder

# ─── Synthetic Data Generation ───────────────────────────────────────────────

EVENT_TYPES = [
    "SSH Brute Force", "SQL Injection Attempt", "Port Scan", "DNS Enumeration",
    "HTTP Flood", "XSS Attempt", "RCE Attempt", "Malware Download", "Data Exfiltration",
    "Failed Login", "Unauthorized Access", "Policy Violation", "Suspicious Process",
    "Lateral Movement", "Privilege Escalation", "Normal Traffic", "Routine Backup",
    "Scheduled Task", "System Update", "Health Check",
]

SEVERITY_MAP = {
    "SSH Brute Force": "High",
    "SQL Injection Attempt": "High",
    "Port Scan": "Medium",
    "DNS Enumeration": "Medium",
    "HTTP Flood": "Medium",
    "XSS Attempt": "High",
    "RCE Attempt": "Critical",
    "Malware Download": "Critical",
    "Data Exfiltration": "Critical",
    "Failed Login": "Low",
    "Unauthorized Access": "High",
    "Policy Violation": "Low",
    "Suspicious Process": "Medium",
    "Lateral Movement": "High",
    "Privilege Escalation": "High",
    "Normal Traffic": "Low",
    "Routine Backup": "Low",
    "Scheduled Task": "Low",
    "System Update": "Low",
    "Health Check": "Low",
}

LABEL_NAMES = ["Low", "Medium", "High", "Critical"]
LABEL_TO_IDX = {label: idx for idx, label in enumerate(LABEL_NAMES)}

CRITICAL_PORTS = [22, 3389, 445, 1433, 3306, 5432, 6379, 27017, 4444]
SUSPICIOUS_LOG_WORDS = ["exploit", "payload", "shell", "admin", "root", "shadow"]


def _random_ip(internal: bool = False) -> str:
    if internal:
        prefix = random.choice(["10.0", "192.168.1", "172.16.0"])
        return f"{prefix}.{random.randint(1,254)}"
    return f"{random.randint(1,254)}.{random.randint(0,255)}.{random.randint(0,255)}.{random.randint(1,254)}"


def _random_log(event_type: str, severity: str) -> str:
    base = f"[{event_type.upper()}] src={_random_ip()} ts=2026-01-{random.randint(1,28):02d}"
    if severity in ("High", "Critical"):
        word = random.choice(SUSPICIOUS_LOG_WORDS)
        return base + f" {word} detected connection_attempts={random.randint(50, 999)}"
    return base + f" connection_attempts={random.randint(1, 10)} status=normal"


def generate_dataset(n_samples: int) -> tuple[np.ndarray, np.ndarray]:
    """Generate synthetic feature matrix X and label vector y."""
    import hashlib

    def ip_to_feats(ip: str) -> list[float]:
        try:
            parts = [int(x) for x in ip.split(".")[:4]]
            while len(parts) < 4:
                parts.append(0)
            return [p / 255.0 for p in parts]
        except Exception:
            return [0.0] * 4

    def event_hash(et: str) -> float:
        h = int(hashlib.md5(et.lower().encode()).hexdigest(), 16)
        return (h % 10000) / 10000.0

    def keyword_signal(log: str) -> tuple[float, float]:
        text = log.lower()
        high = float(any(kw in text for kw in SUSPICIOUS_LOG_WORDS))
        medium = float("scan" in text or "probe" in text or "flood" in text)
        return high, medium

    X, y = [], []
    for _ in range(n_samples):
        event_type = random.choice(EVENT_TYPES)
        severity = SEVERITY_MAP[event_type]

        # Add some noise: 5% mislabeled for realism
        if random.random() < 0.05:
            severity = random.choice(LABEL_NAMES)

        src_ip = _random_ip(internal=random.random() > 0.4)
        dst_ip = _random_ip(internal=random.random() > 0.6)
        port = random.choice(CRITICAL_PORTS + [80, 443, 8080, 8443, 53, 25]) if random.random() > 0.3 else None
        raw_log = _random_log(event_type, severity)

        src_feats = ip_to_feats(src_ip)
        dst_feats = ip_to_feats(dst_ip)
        evt_feat = event_hash(event_type)
        port_feat = (port or 0) / 65535.0
        log_len_feat = min(len(raw_log) / 2000.0, 1.0)
        high_sig, med_sig = keyword_signal(raw_log)

        features = src_feats + dst_feats + [evt_feat, port_feat, log_len_feat, high_sig, med_sig]
        X.append(features)
        y.append(LABEL_TO_IDX[severity])

    return np.array(X, dtype=np.float32), np.array(y, dtype=np.int32)


# ─── Training ────────────────────────────────────────────────────────────────

def train_severity_model(X: np.ndarray, y: np.ndarray, output_dir: Path) -> None:
    print("\n── Training Severity Classifier (RandomForest) ──")
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    clf = RandomForestClassifier(
        n_estimators=200,
        max_depth=12,
        min_samples_split=5,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1,
    )
    clf.fit(X_train, y_train)

    y_pred = clf.predict(X_test)
    print(classification_report(y_test, y_pred, target_names=LABEL_NAMES))

    model_path = output_dir / "severity_model.pkl"
    with open(model_path, "wb") as f:
        pickle.dump(clf, f, protocol=pickle.HIGHEST_PROTOCOL)
    print(f"✅ Severity model saved → {model_path}")


def train_anomaly_model(X: np.ndarray, output_dir: Path) -> None:
    print("\n── Training Anomaly Detector (IsolationForest) ──")

    # Train on a balanced subset — IsolationForest works best on mostly-normal data
    normal_mask = np.random.rand(len(X)) > 0.15
    X_normal = X[normal_mask]

    detector = IsolationForest(
        n_estimators=200,
        contamination=0.1,
        max_features=0.8,
        random_state=42,
        n_jobs=-1,
    )
    detector.fit(X_normal)

    scores = detector.score_samples(X)
    n_flagged = (scores <= -0.1).sum()
    print(f"Anomaly detection: flagged {n_flagged}/{len(X)} samples as anomalous ({n_flagged/len(X)*100:.1f}%)")

    model_path = output_dir / "anomaly_model.pkl"
    with open(model_path, "wb") as f:
        pickle.dump(detector, f, protocol=pickle.HIGHEST_PROTOCOL)
    print(f"✅ Anomaly model saved → {model_path}")


# ─── CLI Entry Point ─────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="Train SOC ML models.")
    parser.add_argument("--samples", type=int, default=5000, help="Number of synthetic training samples.")
    parser.add_argument("--output", type=str, default="./", help="Output directory for .pkl models.")
    args = parser.parse_args()

    output_dir = Path(args.output)
    output_dir.mkdir(parents=True, exist_ok=True)

    print(f"Generating {args.samples} synthetic SOC alert samples...")
    X, y = generate_dataset(args.samples)
    print(f"Dataset shape: X={X.shape}, y={y.shape}")

    train_severity_model(X, y, output_dir)
    train_anomaly_model(X, output_dir)

    print("\n🎉 All models trained and saved successfully!")
    print(f"   Output directory: {output_dir.resolve()}")
    print("\nNext steps:")
    print("  1. Copy *.pkl files to backend/ml_models/")
    print("  2. Set MODEL_PATH and ANOMALY_MODEL_PATH env vars if needed.")
    print("  3. Start the backend: uvicorn app.main:app --reload")


if __name__ == "__main__":
    main()
