
from ueba.feature_engineering import extract_features


def calculate_risk(features: dict) -> dict:

    score = 0
    reasons = []

    if features["total_requests"] > 20:
        score += 30
        reasons.append("High request frequency")

    if features["failed_requests"] >= 3:
        score += 20
        reasons.append("Repeated failed operations")

    if features["blocked_requests"] >= 1:
        score += 40
        reasons.append("Blocked operations detected")

    if features["write_requests"] > 5:
        score += 25
        reasons.append("High write operation frequency")

    if features["failure_rate"] > 0.5:
        score += 15
        reasons.append("High failure rate")

    score = min(score, 100)

    if score >= 60:
        level = "HIGH"
    elif score >= 30:
        level = "MEDIUM"
    else:
        level = "LOW"

    return {
        "risk_score": score,
        "risk_level": level,
        "reasons": reasons,
        "features": features
    }


def analyze_behavior(window_seconds: int = 60):

    features = extract_features(window_seconds)

    return calculate_risk(features)


if __name__ == "__main__":
    print(analyze_behavior(window_seconds=3600))
