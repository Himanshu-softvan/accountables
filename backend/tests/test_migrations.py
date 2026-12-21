from contextlib import contextmanager
from types import SimpleNamespace
from unittest.mock import Mock

from app.db import metadata
from app.migrations import MIGRATIONS, enable_row_level_security
from sqlalchemy.dialects.postgresql import dialect


def test_postgres_enables_rls_for_every_managed_table():
    connection = Mock()

    @contextmanager
    def begin():
        yield connection

    engine = SimpleNamespace(dialect=dialect(), begin=begin)
    enable_row_level_security(engine)

    statements = {str(call.args[0]) for call in connection.execute.call_args_list}
    expected = {
        f"ALTER TABLE public.{table.name} ENABLE ROW LEVEL SECURITY" for table in (MIGRATIONS, *metadata.sorted_tables)
    }
    assert statements == expected
