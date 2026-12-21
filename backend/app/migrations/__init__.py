from sqlalchemy import Column, Integer, MetaData, String, Table, inspect, text
from sqlalchemy.engine import Engine

from ..db import metadata

MIGRATIONS = Table(
    "schema_migrations",
    MetaData(),
    Column("version", Integer, primary_key=True),
    Column("name", String, nullable=False),
)


def migrate(engine: Engine) -> None:
    MIGRATIONS.create(engine, checkfirst=True)
    with engine.begin() as connection:
        applied = {row[0] for row in connection.execute(text("SELECT version FROM schema_migrations"))}
        if 1 not in applied:
            metadata.create_all(engine)
            inspector = inspect(engine)
            for table_name in ("organizations", "contacts", "deals", "activities"):
                existing = {column["name"] for column in inspector.get_columns(table_name)}
                for column_name in ("created_by", "updated_by"):
                    if column_name not in existing:
                        connection.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {column_name} VARCHAR"))
            connection.execute(MIGRATIONS.insert().values(version=1, name="attribution"))
        else:
            metadata.create_all(engine)
    enable_row_level_security(engine)


def enable_row_level_security(engine: Engine) -> None:
    if engine.dialect.name != "postgresql":
        return
    preparer = engine.dialect.identifier_preparer
    tables = (MIGRATIONS, *metadata.sorted_tables)
    with engine.begin() as connection:
        for table in tables:
            schema = preparer.quote_schema(table.schema or "public")
            name = preparer.quote(table.name)
            connection.execute(text(f"ALTER TABLE {schema}.{name} ENABLE ROW LEVEL SECURITY"))
