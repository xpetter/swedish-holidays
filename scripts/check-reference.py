"""Compare a Gregorian cycle with Python's independent ISO calendar."""
from datetime import date, timedelta
from pathlib import Path
from subprocess import check_output

source = """
const calendar = require('swedish-holidays');
for (let year = 2000; year < 2400; year++) {
    for (const day of calendar.getSwedishCalendar(year)) {
        console.log(day.date, day.isoWeekYear, day.isoWeek, day.isoDayOfWeek);
    }
}
"""
rows = check_output(
    ["node", "-e", source], cwd=Path(__file__).resolve().parents[1], text=True
).splitlines()
if len(rows) != 146097:
    raise ValueError(f"Unexpected day count {len(rows)}")
for offset, row in enumerate(rows):
    current = date(2000, 1, 1) + timedelta(days=offset)
    expected = " ".join(map(str, (current, *current.isocalendar())))
    if row != expected:
        raise ValueError(f"Expected {expected}, received {row}")
print(f"Verified {len(rows)} ISO week dates")
