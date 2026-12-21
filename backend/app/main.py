from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Literal, Optional

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, select, update
from starlette.concurrency import run_in_threadpool

from .auth import authenticated_email
from .config import get_settings
from .db import activities, contacts, create_database, deals, organizations, stage_changes
from .search import search_records
from .seed import seed_if_empty

engine = create_database()
seed_if_empty(engine)

app = FastAPI(title="Accountable")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5173", "http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/auth/config")
def auth_config():
    settings = get_settings()
    return {"url": settings.supabase_url, "publishable_key": settings.supabase_publishable_key}


@app.get("/api/search")
def search(term: str = Query(default="", max_length=100)):
    with engine.begin() as connection:
        return search_records(connection, term)


@app.middleware("http")
async def authenticate_api(request: Request, call_next):
    if request.url.path.startswith("/api/") and request.url.path != "/api/auth/config":
        try:
            request.state.actor = await run_in_threadpool(authenticated_email, request.headers.get("authorization"))
        except HTTPException as error:
            from fastapi.responses import JSONResponse

            return JSONResponse({"detail": error.detail}, status_code=error.status_code)
    return await call_next(request)


STAGES = ("New", "Qualified", "Proposal", "Negotiation", "Won", "Lost")
PROBABILITY = {"New": 10, "Qualified": 25, "Proposal": 50, "Negotiation": 75, "Won": 100, "Lost": 0}


class OrganizationIn(BaseModel):
    name: str = Field(min_length=1)
    website: Optional[str] = None
    industry: Optional[str] = None
    notes: Optional[str] = None


class ContactIn(BaseModel):
    name: str = Field(min_length=1)
    email: Optional[str] = None
    phone: Optional[str] = None
    job_title: Optional[str] = None
    organization_id: Optional[int] = None
    status: Literal["Lead", "Qualified", "Customer"] = "Lead"


class DealIn(BaseModel):
    name: str = Field(min_length=1)
    organization_id: Optional[int] = None
    main_contact_id: Optional[int] = None
    stage: Literal["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"] = "New"
    value: int = Field(default=0, ge=0)
    probability: Optional[int] = Field(default=None, ge=0, le=100)
    close_date: Optional[date] = None
    position: Optional[int] = None


class ActivityIn(BaseModel):
    type: Literal["Note", "Call", "Email"] = "Note"
    description: str = Field(min_length=1)
    contact_id: Optional[int] = None
    deal_id: Optional[int] = None
    happened_at: datetime = Field(default_factory=datetime.now)
    follow_up_date: Optional[date] = None
    done: bool = False


def row_dict(row):
    return dict(row._mapping)


def now():
    return datetime.now()


def require_row(table, record_id):
    with engine.begin() as c:
        row = c.execute(select(table).where(table.c.id == record_id)).first()
    if not row:
        raise HTTPException(404, "Record not found")
    return row_dict(row)


@app.get("/api/organizations")
def list_organizations(search: str = ""):
    with engine.begin() as c:
        rows = c.execute(select(organizations).order_by(organizations.c.name)).mappings().all()
        result = []
        for r in rows:
            rd = dict(r)
            if search and search.lower() not in " ".join(str(v or "") for v in rd.values()).lower():
                continue
            contact_count = c.execute(
                select(func.count()).select_from(contacts).where(contacts.c.organization_id == rd["id"])
            ).scalar_one()
            open_deals = (
                c.execute(select(deals).where(deals.c.organization_id == rd["id"], deals.c.stage.in_(STAGES[:4])))
                .mappings()
                .all()
            )
            rd["contact_count"] = contact_count
            rd["open_deal_count"] = len(open_deals)
            rd["open_value"] = sum(d["value"] for d in open_deals)
            result.append(rd)
    return result


@app.post("/api/organizations")
def create_organization(payload: OrganizationIn, request: Request):
    data = payload.model_dump()
    data.update(created_at=now(), updated_at=now(), created_by=request.state.actor, updated_by=request.state.actor)
    with engine.begin() as c:
        rid = c.execute(organizations.insert().values(**data).returning(organizations.c.id)).scalar_one()
    return require_row(organizations, rid)


@app.put("/api/organizations/{record_id}")
def update_organization(record_id: int, payload: OrganizationIn, request: Request):
    require_row(organizations, record_id)
    data = payload.model_dump()
    data.update(updated_at=now(), updated_by=request.state.actor)
    with engine.begin() as c:
        c.execute(update(organizations).where(organizations.c.id == record_id).values(**data))
    return require_row(organizations, record_id)


@app.get("/api/organizations/{record_id}")
def get_organization(record_id: int):
    row = require_row(organizations, record_id)
    with engine.begin() as c:
        row["contacts"] = [
            dict(r) for r in c.execute(select(contacts).where(contacts.c.organization_id == record_id)).mappings()
        ]
        row["deals"] = [
            dict(r) for r in c.execute(select(deals).where(deals.c.organization_id == record_id)).mappings()
        ]
    return row


@app.get("/api/contacts")
def list_contacts(search: str = "", status: str = "All"):
    query = select(contacts)
    if status != "All":
        query = query.where(contacts.c.status == status)
    query = query.order_by(contacts.c.name)
    with engine.begin() as c:
        rows = [dict(r) for r in c.execute(query).mappings()]
        for r in rows:
            if r["organization_id"]:
                org = c.execute(
                    select(organizations.c.name).where(organizations.c.id == r["organization_id"])
                ).scalar_one_or_none()
                r["organization"] = org
        if search:
            needle = search.lower()
            rows = [r for r in rows if needle in " ".join(str(v or "") for v in r.values()).lower()]
        counts = {
            s: c.execute(select(func.count()).select_from(contacts).where(contacts.c.status == s)).scalar_one()
            for s in ("Lead", "Qualified", "Customer")
        }
    return {"rows": rows, "counts": counts}


@app.post("/api/contacts")
def create_contact(payload: ContactIn, request: Request):
    data = payload.model_dump()
    data.update(created_at=now(), updated_at=now(), created_by=request.state.actor, updated_by=request.state.actor)
    with engine.begin() as c:
        rid = c.execute(contacts.insert().values(**data).returning(contacts.c.id)).scalar_one()
    return require_row(contacts, rid)


@app.put("/api/contacts/{record_id}")
def update_contact(record_id: int, payload: ContactIn, request: Request):
    require_row(contacts, record_id)
    data = payload.model_dump()
    data.update(updated_at=now(), updated_by=request.state.actor)
    with engine.begin() as c:
        c.execute(update(contacts).where(contacts.c.id == record_id).values(**data))
    return require_row(contacts, record_id)


@app.get("/api/contacts/{record_id}")
def get_contact(record_id: int):
    row = require_row(contacts, record_id)
    with engine.begin() as c:
        org = (
            c.execute(
                select(organizations.c.name).where(organizations.c.id == row["organization_id"])
            ).scalar_one_or_none()
            if row["organization_id"]
            else None
        )
        row["organization"] = org
        own = [dict(r) for r in c.execute(select(activities).where(activities.c.contact_id == record_id)).mappings()]
        deal_rows = [dict(r) for r in c.execute(select(deals).where(deals.c.main_contact_id == record_id)).mappings()]
        deal_ids = [d["id"] for d in deal_rows]
        deal_activities = (
            [dict(r) for r in c.execute(select(activities).where(activities.c.deal_id.in_(deal_ids))).mappings()]
            if deal_ids
            else []
        )
        changes = (
            [dict(r) for r in c.execute(select(stage_changes).where(stage_changes.c.deal_id.in_(deal_ids))).mappings()]
            if deal_ids
            else []
        )
        own.extend(deal_activities)
        timeline = [
            {
                **a,
                "kind": "activity",
                "deal_name": next((d["name"] for d in deal_rows if d["id"] == a.get("deal_id")), None),
            }
            for a in own
        ]
        timeline.extend(
            [
                {
                    **x,
                    "kind": "stage_change",
                    "deal_name": next((d["name"] for d in deal_rows if d["id"] == x["deal_id"]), None),
                }
                for x in changes
            ]
        )
        timeline.sort(key=lambda x: x.get("happened_at") or x.get("changed_at") or datetime.min, reverse=True)
        row["timeline"] = timeline
    return row


@app.get("/api/deals")
def list_deals(search: str = ""):
    with engine.begin() as c:
        rows = [
            dict(r)
            for r in c.execute(select(deals).order_by(deals.c.close_date.asc().nulls_last(), deals.c.name)).mappings()
        ]
        for r in rows:
            r["organization"] = (
                c.execute(
                    select(organizations.c.name).where(organizations.c.id == r["organization_id"])
                ).scalar_one_or_none()
                if r["organization_id"]
                else None
            )
            r["main_contact"] = (
                c.execute(select(contacts.c.name).where(contacts.c.id == r["main_contact_id"])).scalar_one_or_none()
                if r["main_contact_id"]
                else None
            )
            r["expected_revenue"] = round(r["value"] * r["probability"] / 100)
            if r["close_date"] and r["stage"] in STAGES[:4] and r["close_date"] < date.today():
                r["late_days"] = (date.today() - r["close_date"]).days
        if search:
            needle = search.lower()
            rows = [r for r in rows if needle in " ".join(str(v or "") for v in r.values()).lower()]
    return rows


def apply_stage_change(c, deal_id, old_stage, new_stage, actor):
    if old_stage == new_stage:
        return
    previous_close = c.execute(select(deals.c.close_date).where(deals.c.id == deal_id)).scalar_one_or_none()
    if new_stage in ("Won", "Lost"):
        close_date = date.today()
    else:
        close_date = previous_close
    c.execute(
        update(deals)
        .where(deals.c.id == deal_id)
        .values(
            stage=new_stage,
            probability=PROBABILITY[new_stage],
            close_date=close_date,
            updated_at=now(),
            updated_by=actor,
        )
    )
    c.execute(
        stage_changes.insert().values(deal_id=deal_id, from_stage=old_stage, to_stage=new_stage, changed_at=now())
    )
    if new_stage == "Won":
        contact_id = c.execute(select(deals.c.main_contact_id).where(deals.c.id == deal_id)).scalar_one_or_none()
        if contact_id:
            c.execute(
                update(contacts)
                .where(contacts.c.id == contact_id)
                .values(status="Customer", updated_at=now(), updated_by=actor)
            )


@app.post("/api/deals")
def create_deal(payload: DealIn, request: Request):
    data = payload.model_dump()
    stage = data["stage"]
    data["probability"] = data["probability"] if data["probability"] is not None else PROBABILITY[stage]
    data["close_date"] = data["close_date"] or (date.today() if stage in ("Won", "Lost") else None)
    data["position"] = data["position"] if data["position"] is not None else 999
    data.update(created_at=now(), updated_at=now(), created_by=request.state.actor, updated_by=request.state.actor)
    with engine.begin() as c:
        rid = c.execute(deals.insert().values(**data).returning(deals.c.id)).scalar_one()
        if stage == "Won" and data["main_contact_id"]:
            c.execute(
                update(contacts)
                .where(contacts.c.id == data["main_contact_id"])
                .values(status="Customer", updated_at=now(), updated_by=request.state.actor)
            )
    return require_row(deals, rid)


@app.put("/api/deals/{record_id}")
def update_deal(record_id: int, payload: DealIn, request: Request):
    old = require_row(deals, record_id)
    data = payload.model_dump()
    stage_changed = old["stage"] != data["stage"]
    if stage_changed:
        data["probability"] = data["probability"] if data["probability"] is not None else PROBABILITY[data["stage"]]
        if data["stage"] in ("Won", "Lost"):
            data["close_date"] = date.today()
        else:
            data["close_date"] = old["close_date"]
    elif data["probability"] is None:
        data["probability"] = old["probability"]
    data.update(updated_at=now(), updated_by=request.state.actor)
    with engine.begin() as c:
        if stage_changed:
            apply_stage_change(c, record_id, old["stage"], data["stage"], request.state.actor)
        c.execute(update(deals).where(deals.c.id == record_id).values(**data))
        # apply_stage_change already set close/probability; preserve a form-supplied probability on stage change.
        if stage_changed and payload.probability is not None:
            c.execute(update(deals).where(deals.c.id == record_id).values(probability=payload.probability))
    return require_row(deals, record_id)


@app.get("/api/deals/{record_id}")
def get_deal(record_id: int):
    row = require_row(deals, record_id)
    with engine.begin() as c:
        row["organization"] = (
            c.execute(
                select(organizations.c.name).where(organizations.c.id == row["organization_id"])
            ).scalar_one_or_none()
            if row["organization_id"]
            else None
        )
        row["main_contact"] = (
            c.execute(select(contacts.c.name).where(contacts.c.id == row["main_contact_id"])).scalar_one_or_none()
            if row["main_contact_id"]
            else None
        )
        timeline = [
            dict(r) | {"kind": "activity"}
            for r in c.execute(select(activities).where(activities.c.deal_id == record_id)).mappings()
        ]
        timeline.extend(
            dict(r) | {"kind": "stage_change"}
            for r in c.execute(select(stage_changes).where(stage_changes.c.deal_id == record_id)).mappings()
        )
        timeline.sort(key=lambda x: x.get("happened_at") or x.get("changed_at") or datetime.min, reverse=True)
        row["timeline"] = timeline
    return row


@app.post("/api/deals/{record_id}/move")
def move_deal(record_id: int, request: Request, stage: str = Query(...), position: int = 0):
    if stage not in STAGES:
        raise HTTPException(422, "Invalid stage")
    old = require_row(deals, record_id)
    with engine.begin() as c:
        if old["stage"] != stage:
            apply_stage_change(c, record_id, old["stage"], stage, request.state.actor)
        else:
            c.execute(
                update(deals).where(deals.c.id == record_id).values(updated_at=now(), updated_by=request.state.actor)
            )

        destination = [
            dict(r)
            for r in c.execute(
                select(deals)
                .where(deals.c.stage == stage, deals.c.id != record_id)
                .order_by(deals.c.position, deals.c.id)
            ).mappings()
        ]
        destination.insert(max(0, min(position, len(destination))), {"id": record_id})
        for index, item in enumerate(destination):
            c.execute(
                update(deals)
                .where(deals.c.id == item["id"])
                .values(position=index, updated_at=now(), updated_by=request.state.actor)
            )

        if old["stage"] != stage:
            source = [
                dict(r)
                for r in c.execute(
                    select(deals)
                    .where(deals.c.stage == old["stage"], deals.c.id != record_id)
                    .order_by(deals.c.position, deals.c.id)
                ).mappings()
            ]
            for index, item in enumerate(source):
                c.execute(
                    update(deals)
                    .where(deals.c.id == item["id"])
                    .values(position=index, updated_at=now(), updated_by=request.state.actor)
                )
    return require_row(deals, record_id)


@app.get("/api/pipeline")
def pipeline():
    with engine.begin() as c:
        all_deals = [
            dict(r) for r in c.execute(select(deals).order_by(deals.c.stage, deals.c.position, deals.c.id)).mappings()
        ]
        for d in all_deals:
            d["organization"] = (
                c.execute(
                    select(organizations.c.name).where(organizations.c.id == d["organization_id"])
                ).scalar_one_or_none()
                if d["organization_id"]
                else None
            )
            d["expected_revenue"] = round(d["value"] * d["probability"] / 100)
        open_deals = [d for d in all_deals if d["stage"] in STAGES[:4]]
        columns = {}
        for stage in STAGES:
            rows = [d for d in all_deals if d["stage"] == stage]
            open_rows = [d for d in rows if stage in STAGES[:4]]
            columns[stage] = {
                "deals": rows,
                "count": len(open_rows) if stage in STAGES[:4] else len(rows),
                "value": sum(d["value"] for d in open_rows),
                "expected": sum(d["expected_revenue"] for d in open_rows),
            }
    return {
        "columns": columns,
        "open_count": len(open_deals),
        "open_value": sum(d["value"] for d in open_deals),
        "open_expected": sum(d["expected_revenue"] for d in open_deals),
    }


@app.get("/api/activities")
def list_activities():
    with engine.begin() as c:
        rows = [dict(r) for r in c.execute(select(activities).order_by(activities.c.happened_at.desc())).mappings()]
    return rows


@app.post("/api/activities")
def create_activity(payload: ActivityIn, request: Request):
    if not payload.contact_id and not payload.deal_id:
        raise HTTPException(422, "An activity must relate to a contact or deal")
    data = payload.model_dump()
    data.update(created_at=now(), updated_at=now(), created_by=request.state.actor, updated_by=request.state.actor)
    with engine.begin() as c:
        rid = c.execute(activities.insert().values(**data).returning(activities.c.id)).scalar_one()
    return require_row(activities, rid)


@app.put("/api/activities/{record_id}")
def update_activity(record_id: int, payload: ActivityIn, request: Request):
    require_row(activities, record_id)
    data = payload.model_dump()
    data.update(updated_at=now(), updated_by=request.state.actor)
    with engine.begin() as c:
        c.execute(update(activities).where(activities.c.id == record_id).values(**data))
    return require_row(activities, record_id)


@app.patch("/api/activities/{record_id}/done")
def set_activity_done(record_id: int, request: Request, done: bool = False):
    require_row(activities, record_id)
    with engine.begin() as c:
        c.execute(
            update(activities)
            .where(activities.c.id == record_id)
            .values(done=done, updated_at=now(), updated_by=request.state.actor)
        )
    return require_row(activities, record_id)


@app.delete("/api/activities/{record_id}")
def delete_activity(record_id: int):
    require_row(activities, record_id)
    with engine.begin() as c:
        c.execute(delete(activities).where(activities.c.id == record_id))
    return {"deleted": 1}


@app.get("/api/delete-preview/{kind}/{record_id}")
def delete_preview(kind: str, record_id: int):
    tables = {"organization": organizations, "contact": contacts, "deal": deals, "activity": activities}
    if kind not in tables:
        raise HTTPException(404, "Unknown record type")
    require_row(tables[kind], record_id)
    with engine.begin() as c:
        if kind == "organization":
            counts = {
                "organizations": 1,
                "contacts_unlinked": c.execute(
                    select(func.count()).select_from(contacts).where(contacts.c.organization_id == record_id)
                ).scalar_one(),
                "deals_unlinked": c.execute(
                    select(func.count()).select_from(deals).where(deals.c.organization_id == record_id)
                ).scalar_one(),
            }
        elif kind == "contact":
            counts = {
                "contacts": 1,
                "deals_unlinked": c.execute(
                    select(func.count()).select_from(deals).where(deals.c.main_contact_id == record_id)
                ).scalar_one(),
                "activities": c.execute(
                    select(func.count()).select_from(activities).where(activities.c.contact_id == record_id)
                ).scalar_one(),
            }
        elif kind == "deal":
            counts = {
                "deals": 1,
                "activities": c.execute(
                    select(func.count()).select_from(activities).where(activities.c.deal_id == record_id)
                ).scalar_one(),
                "stage_changes": c.execute(
                    select(func.count()).select_from(stage_changes).where(stage_changes.c.deal_id == record_id)
                ).scalar_one(),
            }
        else:
            counts = {"activities": 1}
    return counts


@app.delete("/api/{kind}/{record_id}")
def delete_record(kind: str, record_id: int, request: Request):
    tables = {"organizations": organizations, "contacts": contacts, "deals": deals}
    if kind not in tables:
        raise HTTPException(404, "Unknown record type")
    table = tables[kind]
    require_row(table, record_id)
    with engine.begin() as c:
        if kind == "organizations":
            c.execute(
                update(deals)
                .where(deals.c.organization_id == record_id)
                .values(organization_id=None, updated_at=now(), updated_by=request.state.actor)
            )
            c.execute(
                update(contacts)
                .where(contacts.c.organization_id == record_id)
                .values(organization_id=None, updated_at=now(), updated_by=request.state.actor)
            )
            c.execute(delete(organizations).where(organizations.c.id == record_id))
        elif kind == "contacts":
            c.execute(
                update(deals)
                .where(deals.c.main_contact_id == record_id)
                .values(main_contact_id=None, updated_at=now(), updated_by=request.state.actor)
            )
            c.execute(delete(activities).where(activities.c.contact_id == record_id))
            c.execute(delete(contacts).where(contacts.c.id == record_id))
        else:
            c.execute(delete(stage_changes).where(stage_changes.c.deal_id == record_id))
            c.execute(delete(activities).where(activities.c.deal_id == record_id))
            c.execute(delete(deals).where(deals.c.id == record_id))
    return {"deleted": 1}


@app.get("/api/dashboard")
def dashboard(period: str = "quarter", follow_up_period: str = "week"):
    today = date.today()
    if period == "year":
        start, end = date(today.year, 1, 1), today
    elif period == "last_quarter":
        first_this = date(today.year, ((today.month - 1) // 3) * 3 + 1, 1)
        end = first_this - timedelta(days=1)
        start = date(end.year, ((end.month - 1) // 3) * 3 + 1, 1)
    elif period == "last_year":
        start, end = date(today.year - 1, 1, 1), date(today.year - 1, 12, 31)
    else:
        start = date(today.year, ((today.month - 1) // 3) * 3 + 1, 1)
        end = today

    with engine.begin() as c:
        won = [
            dict(r)
            for r in c.execute(
                select(deals).where(deals.c.stage == "Won", deals.c.close_date >= start, deals.c.close_date <= end)
            ).mappings()
        ]
        lost_count = c.execute(
            select(func.count())
            .select_from(deals)
            .where(deals.c.stage == "Lost", deals.c.close_date >= start, deals.c.close_date <= end)
        ).scalar_one()
        open_rows = [dict(r) for r in c.execute(select(deals).where(deals.c.stage.in_(STAGES[:4]))).mappings()]
        all_recent = []
        for r in c.execute(
            select(activities)
            .where(activities.c.happened_at <= datetime.now())
            .order_by(activities.c.happened_at.desc())
            .limit(10)
        ).mappings():
            all_recent.append(dict(r) | {"kind": "activity"})
        for r in c.execute(
            select(stage_changes)
            .where(stage_changes.c.changed_at <= datetime.now())
            .order_by(stage_changes.c.changed_at.desc())
            .limit(10)
        ).mappings():
            all_recent.append(dict(r) | {"kind": "stage_change"})
        all_recent.sort(key=lambda x: x.get("happened_at") or x.get("changed_at") or datetime.min, reverse=True)
        all_recent = all_recent[:10]
        followups = [
            dict(r)
            for r in c.execute(
                select(activities)
                .where(activities.c.follow_up_date.is_not(None), activities.c.done.is_(False))
                .order_by(activities.c.follow_up_date)
            ).mappings()
        ]

    open_value = sum(d["value"] for d in open_rows)
    open_expected = round(sum(d["value"] * d["probability"] for d in open_rows) / 100)
    funnel = []
    for stage in STAGES[:4]:
        rows = [d for d in open_rows if d["stage"] == stage]
        funnel.append(
            {
                "stage": stage,
                "count": len(rows),
                "value": sum(d["value"] for d in rows),
                "expected": round(sum(d["value"] * d["probability"] for d in rows) / 100),
            }
        )

    is_year_period = period in ("year", "last_year")
    revenue_chart = []
    deals_chart = []
    if is_year_period:
        cursor = date(start.year, start.month, 1)
        while cursor <= end:
            point_end = min(
                date(cursor.year + (cursor.month == 12), 1 if cursor.month == 12 else cursor.month + 1, 1)
                - timedelta(days=1),
                end,
            )
            point_won = [d for d in won if d["close_date"] and cursor <= d["close_date"] <= point_end]
            cumulative = [d for d in won if d["close_date"] and d["close_date"] <= point_end]
            revenue_chart.append({"label": cursor.strftime("%b"), "value": sum(d["value"] for d in cumulative)})
            deals_chart.append({"label": cursor.strftime("%b"), "value": len(point_won)})
            cursor = date(cursor.year + (cursor.month == 12), 1 if cursor.month == 12 else cursor.month + 1, 1)
    else:
        cursor = start
        while cursor <= end:
            point_end = min(cursor + timedelta(days=6), end)
            point_won = [d for d in won if d["close_date"] and cursor <= d["close_date"] <= point_end]
            cumulative = [d for d in won if d["close_date"] and d["close_date"] <= point_end]
            revenue_chart.append({"label": cursor.isoformat(), "value": sum(d["value"] for d in cumulative)})
            deals_chart.append({"label": cursor.isoformat(), "value": len(point_won)})
            cursor = cursor + timedelta(days=7)

    return {
        "period": {"start": start.isoformat(), "end": end.isoformat()},
        "revenue_won": sum(d["value"] for d in won),
        "deals_won": len(won),
        "win_rate": round(len(won) / (len(won) + lost_count) * 100) if won or lost_count else None,
        "revenue_won_chart": revenue_chart,
        "deals_won_chart": deals_chart,
        "open_pipeline": open_value,
        "open_count": len(open_rows),
        "expected_revenue": open_expected,
        "funnel": funnel,
        "recent_activity": all_recent,
        "followups": followups,
    }


frontend_dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"


def frontend_file(path: str) -> Path:
    root = frontend_dist.resolve()
    candidate = (root / path).resolve()
    try:
        candidate.relative_to(root)
    except ValueError:
        return root / "index.html"
    return candidate if candidate.is_file() else root / "index.html"


if frontend_dist.is_dir():
    app.mount("/assets", StaticFiles(directory=frontend_dist / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def frontend(path: str):
        return FileResponse(frontend_file(path))
