"""
Severity Classifier using scikit-learn RandomForestClassifier.
Classifies alerts into Low / Medium / High / Critical severity.

The classifier uses feature engineering on:
  - source/destination IP octets
  - port number
  - event_type hash encoding
  - raw_log length and keyword signals
"""

import os
import hashlib
import pickle
import re
from pathlib import Path
from typing import Tuple

import numpy as np

from app.core.logging import get_logger

logger = get_logger(__name__)

MODEL_PATH = Path(os.getenv("MODEL_PATH", "ml_models/severity_model.pkl"))

# Severity label mapping
SEVERITY_LABELS = ["Low", "Medium", "High", "Critical"]

# High-signal keywords in raw logs
_HIGH_KEYWORDS = [
    "sql injection", "xss", "rce", "remote code", "exploit", "malware",
    "ransomware", "exfiltration", "privilege escalation", "lateral movement",
    "brute force", "unauthorized", "shell", "payload", "rootkit",
]
_MEDIUM_KEYWORDS = [
    "failed login", "scan", "port scan", "probe", "suspicious", "anomaly",
    "policy violation", "denied", "blocked", "flood",
]


def _ip_to_features(ip: str) -> list[float]:
    """Convert dotted-decimal IP to 4 float features (octets / 255)."""
    try:
        parts = [int(x) for x in ip.strip().split(".")[:4]]
        while len(parts) < 4:
            parts.append(0)
        return [p / 255.0 for p in parts]
    except (ValueError, AttributeError):
        return [0.0, 0.0, 0.0, 0.0]


def _event_type_hash(event_type: str) -> float:
    """Deterministically hash event_type to a [0,1] float."""
    h = int(hashlib.md5(event_type.lower().encode()).hexdigest(), 16)
    return (h % 10000) / 10000.0


def _keyword_signal(raw_log: str) -> Tuple[float, float]:
    """Return (high_signal, medium_signal) based on keyword presence."""
    text = raw_log.lower()
    high = float(any(kw in text for kw in _HIGH_KEYWORDS))
    medium = float(any(kw in text for kw in _MEDIUM_KEYWORDS))
    return high, medium


def extract_features(
    source_ip: str,
    destination_ip: str,
    event_type: str,
    port: int | None,
    raw_log: str,
) -> np.ndarray:
    """
    Build a feature vector from a raw alert.
    Returns a 1D numpy array of shape (12,).
    """
    src_feats = _ip_to_features(source_ip)
    dst_feats = _ip_to_features(destination_ip)
    evt_feat = _event_type_hash(event_type)
    port_feat = (port or 0) / 65535.0
    log_len_feat = min(len(raw_log) / 2000.0, 1.0)
    high_sig, med_sig = _keyword_signal(raw_log)

    features = src_feats + dst_feats + [
        evt_feat,
        port_feat,
        log_len_feat,
        high_sig,
        med_sig,
    ]
    return np.array(features, dtype=np.float32).reshape(1, -1)


class SeverityClassifier:
    """
    Wrapper around a trained RandomForestClassifier model.
    Falls back to a rule-based heuristic if no model is available.
    """

    def __init__(self) -> None:
        self._model = None
        self._load_model()

    def _load_model(self) -> None:
        if MODEL_PATH.exists():
            try:
                with open(MODEL_PATH, "rb") as f:
                    self._model = pickle.load(f)
                logger.info(f"Severity model loaded from {MODEL_PATH}")
            except Exception as exc:
                logger.warning(f"Failed to load severity model: {exc}. Using heuristic fallback.")
                self._model = None
        else:
            logger.info("No trained severity model found. Using heuristic fallback.")

    def predict(
        self,
        source_ip: str,
        destination_ip: str,
        event_type: str,
        port: int | None,
        raw_log: str,
    ) -> Tuple[str, float]:
        """
        Predict severity label and confidence score.

        Returns:
            (severity: str, confidence: float)
        """
        features = extract_features(source_ip, destination_ip, event_type, port, raw_log)

        if self._model is not None:
            try:
                label_idx = self._model.predict(features)[0]
                proba = self._model.predict_proba(features)[0]
                severity = SEVERITY_LABELS[label_idx] if isinstance(label_idx, int) else str(label_idx)
                confidence = float(np.max(proba))
                return severity, confidence
            except Exception as exc:
                logger.warning(f"Model inference failed: {exc}. Falling back to heuristic.")

        return self._heuristic_predict(raw_log, port, event_type)

    def _heuristic_predict(
        self, raw_log: str, port: int | None, event_type: str
    ) -> Tuple[str, float]:
        """Rule-based fallback when no model is trained."""
        text = raw_log.lower()
        high_sig, med_sig = _keyword_signal(raw_log)

        # Critical ports
        critical_ports = {22, 3389, 445, 1433, 3306, 5432, 6379, 27017}
        is_critical_port = port in critical_ports if port else False

        if high_sig or (is_critical_port and "failed" in text):
            return "High", 0.82
        elif med_sig or is_critical_port:
            return "Medium", 0.70
        elif "error" in text or "warn" in text:
            return "Low", 0.65
        else:
            return "Low", 0.55


# Module-level singleton — loaded once at startup
_classifier: SeverityClassifier | None = None


def get_classifier() -> SeverityClassifier:
    global _classifier
    if _classifier is None:
        _classifier = SeverityClassifier()
    return _classifier
