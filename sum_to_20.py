#!/usr/bin/env python3
"""Sum the integers from 1 to 20 and write the result to /app/answer.txt."""

from pathlib import Path

OUTPUT = Path("/app/answer.txt")


def main() -> None:
    total = sum(range(1, 21))  # range's end is exclusive, so this covers 1..20
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(f"{total}\n")


if __name__ == "__main__":
    main()
