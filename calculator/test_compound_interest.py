import subprocess
import sys
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("compound_interest.py")


class CompoundInterestCliTests(unittest.TestCase):
    def run_script(self, *args):
        return subprocess.run(
            [sys.executable, str(SCRIPT), *args],
            capture_output=True,
            text=True,
        )

    def test_custom_values(self):
        result = self.run_script(
            "--principal", "1000", "--annual-rate", "12",
            "--years", "1", "--months", "0",
        )
        self.assertEqual(result.returncode, 0)
        self.assertEqual(
            result.stdout,
            "Compound interest: $126.83\nFinal balance: $1126.83\n",
        )

    def test_invalid_values_fail(self):
        for option, value in (("--principal", "-1"), ("--annual-rate", "NaN"),
                              ("--years", "-1"), ("--months", "1.5")):
            with self.subTest(option=option, value=value):
                result = self.run_script(option, value)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn("error:", result.stderr)


if __name__ == "__main__":
    unittest.main()
