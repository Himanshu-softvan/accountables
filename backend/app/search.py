from sqlalchemy import Select, func, select
from sqlalchemy.engine import Connection

from .db import contacts, deals, organizations


def partial_match(column, term: str, connection: Connection):
    pattern = f"%{term}%"
    if connection.dialect.name == "postgresql":
        return column.ilike(pattern)
    return func.lower(column).like(pattern.lower())


def search_records(connection: Connection, term: str) -> dict[str, list[dict[str, object]]]:
    if not term.strip():
        return {"organizations": [], "contacts": [], "deals": []}
    sources: tuple[tuple[str, Select], ...] = (
        (
            "organizations",
            select(organizations.c.id, organizations.c.name).where(
                partial_match(organizations.c.name, term, connection)
            ),
        ),
        ("contacts", select(contacts.c.id, contacts.c.name).where(partial_match(contacts.c.name, term, connection))),
        ("deals", select(deals.c.id, deals.c.name).where(partial_match(deals.c.name, term, connection))),
    )
    return {
        kind: [dict(row) for row in connection.execute(query.order_by("name").limit(8)).mappings()]
        for kind, query in sources
    }
