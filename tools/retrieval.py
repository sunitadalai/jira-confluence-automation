"""Read a CSV file or the Roles worksheet of an XLSX file as CSV."""

import argparse
import csv
import sys
from pathlib import Path
from zipfile import BadZipFile


def read_rows(path):
    extension = path.suffix.lower()
    if extension == ".csv":
        with path.open(encoding="utf-8-sig", newline="") as source:
            return list(csv.reader(source, strict=True))
    if extension != ".xlsx":
        raise ValueError("input file must have a .csv or .xlsx extension")

    try:
        from openpyxl import load_workbook
    except ModuleNotFoundError as exc:
        if exc.name != "openpyxl":
            raise
        raise RuntimeError(
            "XLSX support requires openpyxl; install tools/requirements.txt"
        ) from exc

    workbook = load_workbook(path, read_only=True)
    try:
        if "Roles" not in workbook.sheetnames:
            raise ValueError("XLSX file must contain a 'Roles' worksheet")
        return list(workbook["Roles"].iter_rows(values_only=True))
    finally:
        workbook.close()


def main():
    parser = argparse.ArgumentParser(
        description="Read a CSV file or an XLSX Roles worksheet and print CSV."
    )
    parser.add_argument("path", type=Path, help="path to a .csv or .xlsx file")
    args = parser.parse_args()

    try:
        rows = read_rows(args.path)
    except (OSError, UnicodeError, csv.Error, BadZipFile, ValueError, RuntimeError) as exc:
        parser.exit(1, f"error: {exc}\n")

    sys.stdout.reconfigure(encoding="utf-8", newline="")
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerows(rows)


if __name__ == "__main__":
    main()
