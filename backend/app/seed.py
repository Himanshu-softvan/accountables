from datetime import date, datetime, timedelta
from random import Random

from sqlalchemy import delete, func, select, update
from sqlalchemy.engine import Engine

from .db import activities, contacts, create_database, deals, organizations, stage_changes

STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
PROBABILITY = {"New": 10, "Qualified": 25, "Proposal": 50, "Negotiation": 75, "Won": 100, "Lost": 0}


def seed_if_empty(engine: Engine) -> bool:
    """Seed a new database without replacing data in a partially populated one."""
    tables = (organizations, contacts, deals, activities, stage_changes)
    with engine.begin() as connection:
        has_records = any(
            connection.execute(select(func.count()).select_from(table)).scalar_one() > 0 for table in tables
        )
    if has_records:
        return False
    reset_database(engine)
    return True


def reset_database(engine: Engine | None = None):
    engine = engine or create_database()
    now = datetime.now()
    with engine.begin() as c:
        for table in (stage_changes, activities, deals, contacts, organizations):
            c.execute(delete(table))

        organization_ids = []
        industries = ["Software", "Manufacturing", "Healthcare", "Finance", "Retail", "Logistics"]
        org_names = ["Northwind", "Atlas", "Bright Labs", "Harbor", "Redwood", "Solace"]
        for i, name in enumerate(org_names):
            rid = c.execute(
                organizations.insert()
                .values(
                    name=name,
                    website=f"https://{name.lower().replace(' ', '')}.example",
                    industry=industries[i],
                    notes=f"{name} customer account",
                    created_at=now,
                    updated_at=now,
                )
                .returning(organizations.c.id)
            ).scalar_one()
            organization_ids.append(rid)

        contact_ids = []
        statuses = ["Lead", "Qualified", "Customer"]
        for i in range(30):
            status = statuses[i % 3]
            first_names = ["Maya", "Alex", "Jordan", "Taylor", "Sam", "Morgan"]
            last_names = ["Chen", "Rivera", "Patel", "Stone", "Kim", "Lee"]
            rid = c.execute(
                contacts.insert()
                .values(
                    name=f"{first_names[i % 6]} {last_names[i // 6]}",
                    email=f"contact{i + 1}@example.com",
                    phone=f"555-010{i % 10}",
                    job_title=["Sales Manager", "Director", "VP Operations", "Founder"][i % 4],
                    organization_id=organization_ids[i % len(organization_ids)],
                    status=status,
                    created_at=now,
                    updated_at=now,
                )
                .returning(contacts.c.id)
            ).scalar_one()
            contact_ids.append(rid)

        rng = Random(42)
        deal_names = ["Renewal", "Expansion", "Implementation", "Network upgrade", "Pilot", "Annual plan"]
        deal_ids = []
        for i in range(72):
            stage = STAGES[i % 6]
            org_id = organization_ids[i % 6]
            contact_id = contact_ids[i % 30]
            if stage in ("Won", "Lost"):
                close = date.today() - timedelta(days=(i % 180))
            elif i % 9 == 0:
                close = date.today() - timedelta(days=(i % 14) + 1)
            else:
                close = date.today() + timedelta(days=30 + (i % 120))
            value = (20 + rng.randrange(20, 150)) * 1000
            probability = PROBABILITY[stage]
            if i % 17 == 0 and stage not in ("Won", "Lost"):
                probability = probability + 10 if probability < 90 else 85
            rid = c.execute(
                deals.insert()
                .values(
                    name=f"{org_names[i % 6]} {deal_names[i % 6]}",
                    organization_id=org_id,
                    main_contact_id=contact_id,
                    stage=stage,
                    value=value,
                    probability=probability,
                    close_date=close,
                    position=i // 6,
                    created_at=now,
                    updated_at=now,
                )
                .returning(deals.c.id)
            ).scalar_one()
            deal_ids.append(rid)
            if stage != "New":
                prior = STAGES[STAGES.index(stage) - 1]
                c.execute(
                    stage_changes.insert().values(
                        deal_id=rid,
                        from_stage="New",
                        to_stage=prior,
                        changed_at=now - timedelta(days=7),
                    )
                )
                if stage not in ("Qualified",):
                    c.execute(
                        stage_changes.insert().values(
                            deal_id=rid,
                            from_stage=prior,
                            to_stage=stage,
                            changed_at=now - timedelta(days=2),
                        )
                    )

        for i in range(20):
            deal_id = deal_ids[i % len(deal_ids)]
            follow = (
                None
                if i % 5 == 0
                else date.today() - timedelta(days=5)
                if i % 4 == 0
                else date.today() + timedelta(days=i + 1)
            )
            c.execute(
                activities.insert().values(
                    type=("Note", "Call", "Email")[i % 3],
                    description=(
                        f"{['Reviewed account', 'Sales call', 'Sent proposal', 'Added requirement'][i % 4]} "
                        "for the opportunity"
                    ),
                    deal_id=deal_id,
                    contact_id=None,
                    happened_at=now - timedelta(hours=i),
                    follow_up_date=follow,
                    done=(i % 7 == 0),
                    created_at=now - timedelta(hours=i),
                    updated_at=now - timedelta(hours=i),
                )
            )
        for table in (organizations, contacts, deals, activities):
            c.execute(
                update(table).values(created_by="sample@accountable.local", updated_by="sample@accountable.local")
            )
    return {"organizations": 6, "contacts": 30, "deals": 72, "activities": 20}


if __name__ == "__main__":
    print(reset_database())
