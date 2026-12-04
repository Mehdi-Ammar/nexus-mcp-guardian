
from pathlib import Path
import sys
import tempfile
import gc

sys.path.insert(
    0, str(Path(__file__).resolve().parents[1])
)

from ueba import event_logger, feature_engineering
from security import monitor
from ueba.risk_engine import analyze_behavior


def run_test():

    with tempfile.TemporaryDirectory() as folder:

        test_db = Path(folder) / "test_guardian.db"

        event_logger.DB_PATH = test_db
        feature_engineering.DB_PATH = test_db
        monitor.DB_PATH = test_db

        event_logger.init_db()

        @monitor.monitor_tool(action_type="read")
        def test_request():
            return {"status": "success"}

        print("Starting behavioral detection test...")

        for i in range(21):
            test_request()

        result = analyze_behavior(window_seconds=60)

        print("\n--- FINAL ANALYSIS ---")
        print("Risk score:", result["risk_score"])
        print("Risk level:", result["risk_level"])
        print("Reasons:", result["reasons"])

        assert result["risk_score"] == 30
        assert result["risk_level"] == "MEDIUM"
        assert result["features"]["total_requests"] == 21

        gc.collect()

    print("\nTEST PASSED")
    print("Temporary database cleaned successfully.")


if __name__ == "__main__":
    run_test()
