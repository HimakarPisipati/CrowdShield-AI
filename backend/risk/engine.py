from backend.core.config import settings

class RiskEngine:
    def __init__(self, w_d: float = 0.55, w_s: float = 0.35, w_f: float = 0.05, w_c: float = 0.05):
        """
        Initializes weights for the risk calculation elements.
        Weights must sum to 1.0.
        """
        self.w_d = w_d
        self.w_s = w_s
        self.w_f = w_f
        self.w_c = w_c

    def calculate_risk(self, metrics: dict) -> dict:
        """
        Calculates a unified Risk Score (0-100) based on metric inputs.
        """
        density = metrics.get("density", 0.0)
        avg_speed = metrics.get("avg_speed", 0.0)
        congestion_score = metrics.get("congestion_score", 0.0)
        opposing_flow_ratio = metrics.get("opposing_flow_ratio", 0.0)

        # 1. Density Risk (RD)
        # Critical density defaults to 4.0 people/m2
        density_risk = min((density / settings.CRITICAL_DENSITY) * 100.0, 100.0)

        # 2. Speed Risk (RS)
        # Check for panic (rushing) or crowd deadlock (zero velocity with high density)
        speed_risk = 0.0
        if avg_speed > settings.PANIC_SPEED:
            speed_risk = 100.0  # Rushing stampede threat
        elif avg_speed < settings.NORMAL_SPEED and density > (settings.CRITICAL_DENSITY * 0.75):
            # Deadlock/compression hazard
            speed_ratio = avg_speed / settings.NORMAL_SPEED
            speed_risk = 100.0 * (1.0 - speed_ratio)

        # 3. Flow Risk (RF)
        # High opposing flow creates turbulence in dense crowds
        flow_risk = opposing_flow_ratio * 100.0

        # 4. Congestion Risk (RC)
        # Bounding box overlapping overlap ratio
        congestion_risk = congestion_score

        # Consolidated Score
        total_risk = (
            self.w_d * density_risk +
            self.w_s * speed_risk +
            self.w_f * flow_risk +
            self.w_c * congestion_risk
        )
        
        # Clip between 0 and 100
        total_risk = min(max(total_risk, 0.0), 100.0)
        total_risk = round(total_risk, 2)

        # Set Threat Level
        if total_risk < 40.0:
            level = "Safe"
        elif total_risk < 65.0:
            level = "Moderate"
        elif total_risk < 85.0:
            level = "High"
        else:
            level = "Critical"

        return {
            "risk_score": total_risk,
            "risk_level": level,
            "components": {
                "density_risk": round(density_risk, 2),
                "speed_risk": round(speed_risk, 2),
                "flow_risk": round(flow_risk, 2),
                "congestion_risk": round(congestion_risk, 2)
            }
        }
    
    def get_risk_reason(self, risk_report: dict) -> str:
        """Determines the primary driver behind high risk levels."""
        if risk_report["risk_level"] in ["Safe", "Moderate"]:
            return "Crowd dynamics are stable."
            
        comps = risk_report["components"]
        max_comp = max(comps, key=comps.get)
        
        reasons = {
            "density_risk": "Critical crowd density threshold exceeded.",
            "speed_risk": "Erratic velocity patterns (stampede rushing or crowd compression) detected.",
            "flow_risk": "Turbulent counter-directional crowd flows detected.",
            "congestion_risk": "Pedestrian crowding levels causing spatial bottlenecks."
        }
        
        return reasons.get(max_comp, "Unstable crowd dynamics detected.")
