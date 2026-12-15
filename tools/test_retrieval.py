import csv
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from openpyxl import Workbook


SCRIPT = Path(__file__).with_name("retrieval.py")


class RetrievalTests(unittest.TestCase):
    def run_script(self, path):
        return subprocess.run(
            [sys.executable, str(SCRIPT), str(path)],
            capture_output=True,
            text=True,
            encoding="utf-8",
        )

    def test_csv_and_roles_sheet_produce_same_output(self):
        with tempfile.TemporaryDirectory() as directory:
            directory = Path(directory)
            rows = [["Role ID", "Role title"], ["001", "Engineer, senior \u00e9"]]
            csv_path = directory / "roles.csv"
            with csv_path.open("w", encoding="utf-8", newline="") as output:
                csv.writer(output).writerows(rows)

            workbook = Workbook()
            workbook.active.title = "Other"
            sheet = workbook.create_sheet("Roles")
            for row in rows:
                sheet.append(row)
            xlsx_path = directory / "roles.xlsx"
            workbook.save(xlsx_path)
            workbook.close()

            csv_result = self.run_script(csv_path)
            xlsx_result = self.run_script(xlsx_path)
            self.assertEqual(csv_result.returncode, 0, csv_result.stderr)
            self.assertEqual(xlsx_result.returncode, 0, xlsx_result.stderr)
            self.assertEqual(csv_result.stdout, xlsx_result.stdout)
            self.assertEqual(list(csv.reader(csv_result.stdout.splitlines())), rows)

    def test_missing_roles_sheet_is_an_error(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "roles.xlsx"
            workbook = Workbook()
            workbook.save(path)
            workbook.close()
            result = self.run_script(path)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("Roles", result.stderr)
            self.assertEqual(result.stdout, "")

    def test_unsupported_and_missing_files_are_errors(self):
        with tempfile.TemporaryDirectory() as directory:
            for name in ("roles.xls", "missing.csv"):
                with self.subTest(name=name):
                    result = self.run_script(Path(directory) / name)
                    self.assertNotEqual(result.returncode, 0)
                    self.assertIn("error:", result.stderr)
                    self.assertEqual(result.stdout, "")


if __name__ == "__main__":
    unittest.main()
