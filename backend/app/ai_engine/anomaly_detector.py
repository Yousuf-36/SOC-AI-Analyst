"""
Anomaly Detector using scikit-learn IsolationForest.
Detects abnormal alerts that deviate from normal traffic patterns.

IsolationForest isolates observations using random splits.
Anomalies require fewer splits → lower score → flagged as anomalous.
"""

import os
import pickle
from pathlib import Path
from typing import Tuple

import numpy as np

from app.ai_engine.severity_classifier import extract_features
from app.core.logging import get_logger

logger = get_logger(__name__)

ANOMALY_MODEL_PATH = Path(
    os.getenv("ANOMALY_MODEL_PATH", "ml_models/anomaly_model.pkl")
)

# Threshold: scores below this are classified as anomalies
# IsolationForest returns scores in (-1, 0]; more negative = more anomalous
ANOMALY_THRESHOLD = float(os.getenv("ANOMALY_THRESHOLD", "-0.1"))


class AnomalyDetector:
    """
    Wrapper around IsolationForest for real-time anomaly detection.
    Falls back to a heuristic scorer when no model file exists.
    """

    def __init__(self) -> None:
        self._model = None
        self._load_model()

    def _load_model(self) -> None:
        if ANOMALY_MODEL_PATH.exists():
            try:
                with open(ANOMALY_MODEL_PATH, "rb") as f:
                    self._model = pickle.load(f)
                logger.info(f"Anomaly model loaded from {ANOMALY_MODEL_PATH}")
            except Exception as exc:
                logger.warning(
                    f"Failed to load anomaly model: {exc}. Using heuristic fallback."
                )
                self._model = None
        else:
            logger.info("No trained anomaly model found. Using heuristic fallback.")

    def score(
        self,
        source_ip: str,
        destination_ip: str,
        event_type: str,
        port: int | None,
        raw_log: str,
    ) -> Tuple[float, bool]:
        """
        Compute an anomaly score and decision for an alert.

        Returns:
            (anomaly_score: float, is_anomaly: bool)
            - anomaly_score: lower (more negative) = more anomalous
            - is_anomaly: True if score <= ANOMALY_THRESHOLD
        """
        features = extract_features(source_ip, destination_ip, event_type, port, raw_log)

        if self._model is not None:
            try:
                raw_score = float(self._model.score_samples(features)[0])
                is_anomaly = raw_score <= ANOMALY_THRESHOLD
                return round(raw_score, 4), is_anomaly
            except Exception as exc:
                logger.warning(f"Anomaly model inference failed: {exc}. Using heuristic.")

        return self._heuristic_score(source_ip, destination_ip, port, raw_log, event_type)

    def _heuristic_score(
        self,
        source_ip: str,
        destination_ip: str,
        port: int | None,
        raw_log: str,
        event_type: str,
    ) -> Tuple[float, bool]:
        """
        Heuristic fallback anomaly score based on:
        - Unusual ports
        - High-risk event types
        - Log characteristics
        """
        score = -0.05  # baseline (normal)
        text = raw_log.lower()

        # Unusual / high-risk ports
        suspicious_ports = {22, 23, 25, 3389, 445, 1433, 3306, 5432, 6379, 27017, 4444, 1337}
        if port in suspicious_ports:
            score -= 0.08

        # High-risk event type keywords
        risky_events = ["exploit", "scan", "brute", "injection", "overflow", "exfil", "c2"]
        if any(ev in event_type.lower() for ev in risky_events):
            score -= 0.12

        # Log content signals
        if any(kw in text for kw in ["root", "admin", "shadow", "passwd", "sudo"]):
            score -= 0.07
        if len(raw_log) > 1500:
            score -= 0.03

        # Internal RFC1918 source mapping to external dest is suspicious
        is_internal_src = source_ip.startswith(("10.", "192.168.", "172."))
        is_internal_dst = destination_ip.startswith(("10.", "192.168.", "172."))
        if is_internal_src:
            score += 0.03  # internal traffic slightly less suspicious

        is_anomaly = score <= ANOMALY_THRESHOLD
        return round(score, 4), is_anomaly


# Module-level singleton
_detector: AnomalyDetector | None = None


def get_detector() -> AnomalyDetector:
    global _detector
    if _detector is None:
        _detector = AnomalyDetector()
    return _detector
