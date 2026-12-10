import operations


def main():
    first_number = 10
    second_number = 5

    print(f"{first_number} + {second_number} = {operations.add(first_number, second_number)}")
    print(f"{first_number} - {second_number} = {operations.subtract(first_number, second_number)}")


if __name__ == "__main__":
    main()
