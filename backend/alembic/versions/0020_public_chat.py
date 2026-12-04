"""The site assistant's ledger and the weekly figures it may read.

Revision ID: 0020_public_chat
Revises: 0019_sleep_start_time
Create Date: 2026-11-30

Adds four ledger tables, one read-only view and one role without a login. The statements and the
reason for each are in alembic/sql/0020_public_chat.sql, which the assistant's database tests
apply as well.

Applying this to a live database is a separate, approved step.
"""

from pathlib import Path

import sqlalchemy as sa

from alembic import op

revision = "0020_public_chat"
down_revision = "0019_sleep_start_time"
branch_labels = None
depends_on = None

UPGRADE_SQL = Path(__file__).resolve().parents[1] / "sql" / "0020_public_chat.sql"


def upgrade() -> None:
    op.execute(sa.text(UPGRADE_SQL.read_text()))
    # The role needs to see the schema these objects were created in.
    op.execute(sa.text("GRANT USAGE ON SCHEMA public TO portfolio_chat"))


def downgrade() -> None:
    # Removes only what this migration added, and nothing that depends on it. The portfolio_chat
    # role is left in place, holding no permissions: a login may still be a member of it.
    op.execute(
        sa.text(
            """
            DROP VIEW chat_public_weekly;
            DROP TABLE chat_budget_alerts;
            DROP TABLE chat_quota_windows;
            DROP TABLE chat_reservations;
            DROP TABLE chat_budget_weeks;
            REVOKE USAGE ON SCHEMA public FROM portfolio_chat;
            """
        )
    )
