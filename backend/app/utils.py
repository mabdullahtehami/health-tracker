"""Small date helpers shared by the routers."""

from datetime import date, timedelta


def parse_date(value: str | None) -> date:
    """'YYYY-MM-DD' → date. Empty/None → today."""
    if not value:
        return date.today()
    return date.fromisoformat(value)


def last_days(count: int) -> list[date]:
    """The last `count` days ending today, oldest first."""
    return [date.today() - timedelta(days=i) for i in range(count - 1, -1, -1)]
