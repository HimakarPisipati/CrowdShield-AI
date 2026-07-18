import pytest
from backend.analytics.metrics import AnalyticsEngine
from backend.risk.engine import RiskEngine
from backend.alerts.manager import AlertManager

def test_analytics_centroid_calculation():
    engine = AnalyticsEngine()
    bbox = [10, 20, 30, 60]  # x1, y1, x2, y2
    cx, cy = engine.get_centroid(bbox)
    assert cx == 20.0
    assert cy == 40.0

def test_analytics_overlap_detection():
    engine = AnalyticsEngine()
    boxA = [0, 0, 100, 100]
    boxB = [40, 40, 140, 140]  # Overlapping (IoU ~ 0.22 > 0.15)
    boxC = [200, 200, 300, 300]  # Disjoint
    
    assert engine.check_overlap(boxA, boxB) is True
    assert engine.check_overlap(boxA, boxC) is False

def test_risk_calculation_boundaries():
    engine = RiskEngine()
    
    # 1. Safe Scenario (low density, normal speed, no congestion)
    safe_metrics = {
        "density": 0.5,
        "avg_speed": 30.0,
        "congestion_score": 0.0,
        "opposing_flow_ratio": 0.0
    }
    safe_report = engine.calculate_risk(safe_metrics)
    assert safe_report["risk_level"] == "Safe"
    assert safe_report["risk_score"] < 35.0

    # 2. Critical Scenario (critical density, high congestion, opposing flows)
    critical_metrics = {
        "density": 5.0,
        "avg_speed": 130.0,  # Panic speed
        "congestion_score": 80.0,
        "opposing_flow_ratio": 0.6
    }
    crit_report = engine.calculate_risk(critical_metrics)
    assert crit_report["risk_level"] == "Critical"
    assert crit_report["risk_score"] >= 85.0

def test_risk_reasoning():
    engine = RiskEngine()
    
    # High risk driven by speed panic
    report = {
        "risk_level": "High",
        "components": {
            "density_risk": 20.0,
            "speed_risk": 90.0,
            "flow_risk": 10.0,
            "congestion_risk": 5.0
        }
    }
    reason = engine.get_risk_reason(report)
    assert "velocity" in reason.lower()

def test_alert_manager_threshold():
    # Set high alert threshold at 60
    manager = AlertManager(risk_threshold=60.0)
    
    # Case 1: Exceeds threshold with high level
    high_risk = {"risk_score": 75.0, "risk_level": "High"}
    res = manager.check_and_trigger(high_risk, "Testing alert trigger")
    assert res["triggered"] is True
    assert res["level"] == "High"
    
    # Case 2: Below threshold
    low_risk = {"risk_score": 30.0, "risk_level": "Safe"}
    res_low = manager.check_and_trigger(low_risk, "Testing safe state")
    assert res_low["triggered"] is False
