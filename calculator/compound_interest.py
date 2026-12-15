import argparse
from decimal import Decimal, InvalidOperation


def nonnegative_decimal(value):
    try:
        number = Decimal(value)
    except InvalidOperation as exc:
        raise argparse.ArgumentTypeError("must be a number") from exc
    if not number.is_finite() or number < 0:
        raise argparse.ArgumentTypeError("must be a finite, non-negative number")
    return number


def nonnegative_integer(value):
    try:
        number = int(value)
    except ValueError as exc:
        raise argparse.ArgumentTypeError("must be an integer") from exc
    if number < 0:
        raise argparse.ArgumentTypeError("must be non-negative")
    return number


def main():
    parser = argparse.ArgumentParser(description="Calculate monthly compound interest.")
    parser.add_argument("--principal", type=nonnegative_decimal, default=Decimal("15847"))
    parser.add_argument("--annual-rate", type=nonnegative_decimal, default=Decimal("7.34"),
                        help="annual interest rate as a percentage")
    parser.add_argument("--years", type=nonnegative_integer, default=8)
    parser.add_argument("--months", type=nonnegative_integer, default=7,
                        help="additional months")
    args = parser.parse_args()

    months = args.years * 12 + args.months
    amount = args.principal * (1 + args.annual_rate / 100 / 12) ** months
    interest = amount - args.principal

    print(f"Compound interest: ${interest:.2f}")
    print(f"Final balance: ${amount:.2f}")


if __name__ == "__main__":
    main()
