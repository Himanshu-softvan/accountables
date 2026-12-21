from datetime import date

from app.db import contacts, deals, organizations
from app.main import app, engine, frontend_file
from app.seed import reset_database, seed_if_empty
from fastapi.testclient import TestClient


def setup_function():
    reset_database(engine)


client = TestClient(app, headers={"Authorization": "Bearer test-session"})


def test_seed_has_expected_counts():
    counts = reset_database(engine)
    assert counts == {"organizations": 6, "contacts": 30, "deals": 72, "activities": 20}
    assert len(client.get("/api/organizations").json()) == 6
    assert client.get("/api/contacts").json()["counts"] == {"Lead": 10, "Qualified": 10, "Customer": 10}
    assert len(client.get("/api/deals").json()) == 72


def test_startup_seed_preserves_records_when_organizations_are_empty():
    with engine.begin() as connection:
        connection.execute(organizations.delete())
        remaining_contacts = connection.execute(contacts.select()).all()
        remaining_deals = connection.execute(deals.select()).all()

    assert remaining_contacts
    assert remaining_deals
    assert seed_if_empty(engine) is False
    with engine.begin() as connection:
        assert connection.execute(organizations.select()).all() == []
        assert len(connection.execute(contacts.select()).all()) == len(remaining_contacts)
        assert len(connection.execute(deals.select()).all()) == len(remaining_deals)


def test_frontend_file_stays_inside_distribution_directory(tmp_path, monkeypatch):
    import app.main as main

    dist = tmp_path / "dist"
    dist.mkdir()
    (dist / "index.html").write_text("app")
    (dist / "asset.js").write_text("asset")
    secret = tmp_path / "secret.txt"
    secret.write_text("secret")
    monkeypatch.setattr(main, "frontend_dist", dist)

    assert frontend_file("asset.js") == dist / "asset.js"
    assert frontend_file("../secret.txt") == dist / "index.html"


def test_crud_and_stage_change():
    org = client.post("/api/organizations", json={"name": "Test Org", "industry": "Software"}).json()
    assert org["created_by"] == "test@example.com"
    contact = client.post(
        "/api/contacts", json={"name": "Test Person", "organization_id": org["id"], "status": "Lead"}
    ).json()
    deal = client.post(
        "/api/deals",
        json={
            "name": "Test Deal",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "New",
            "value": 10000,
        },
    ).json()
    moved = client.post(f"/api/deals/{deal['id']}/move", params={"stage": "Won", "position": 0}).json()
    assert moved["stage"] == "Won"
    assert moved["probability"] == 100
    assert moved["close_date"] == date.today().isoformat()
    updated_contact = client.get(f"/api/contacts/{contact['id']}").json()
    assert updated_contact["status"] == "Customer"
    assert updated_contact["updated_by"] == "test@example.com"


def test_hand_probability_survives_edit_and_resets_on_stage_change():
    deal = client.post(
        "/api/deals", json={"name": "Custom Deal", "stage": "Proposal", "value": 50000, "probability": 63}
    ).json()
    edited = client.put(
        f"/api/deals/{deal['id']}",
        json={
            "name": "Custom Deal",
            "organization_id": None,
            "main_contact_id": None,
            "stage": "Proposal",
            "value": 51000,
            "probability": 63,
            "close_date": None,
            "position": 0,
        },
    ).json()
    assert edited["probability"] == 63
    moved = client.post(f"/api/deals/{deal['id']}/move", params={"stage": "Negotiation", "position": 1}).json()
    assert moved["probability"] == 75


def test_activity_and_delete_preview():
    deal = client.get("/api/deals").json()[0]
    activity = client.post(
        "/api/activities",
        json={
            "type": "Call",
            "description": "Follow-up call",
            "deal_id": deal["id"],
            "happened_at": "2026-12-17T12:00:00",
            "follow_up_date": "2026-12-20",
            "done": False,
        },
    ).json()
    assert client.patch(f"/api/activities/{activity['id']}/done", params={"done": True}).json()["done"] is True
    preview = client.get(f"/api/delete-preview/deal/{deal['id']}").json()
    assert preview["deals"] == 1
    assert client.delete(f"/api/deals/{deal['id']}").json() == {"deleted": 1}


def test_pipeline_and_dashboard():
    pipeline = client.get("/api/pipeline").json()
    assert set(pipeline["columns"]) == {"New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"}
    dashboard = client.get("/api/dashboard").json()
    assert dashboard["open_count"] > 0
    assert dashboard["open_pipeline"] >= 0
    assert len(dashboard["followups"]) >= 1
    assert len(dashboard["revenue_won_chart"]) > 0
    assert len(dashboard["deals_won_chart"]) > 0


def test_reopening_closed_deal_preserves_close_date():
    deal = client.post(
        "/api/deals",
        json={
            "name": "Reopen Test",
            "stage": "Won",
            "value": 1000,
            "close_date": "2026-12-01",
        },
    ).json()
    reopened = client.post(
        f"/api/deals/{deal['id']}/move",
        params={"stage": "Proposal", "position": 0},
    ).json()
    assert reopened["close_date"] == "2026-12-01"


def test_organization_delete_preview_matches_unlink_behavior():
    org = client.post("/api/organizations", json={"name": "Delete Preview Org"}).json()
    contact = client.post("/api/contacts", json={"name": "Linked Contact", "organization_id": org["id"]}).json()
    deal = client.post(
        "/api/deals",
        json={
            "name": "Linked Deal",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "New",
            "value": 100,
        },
    ).json()
    preview = client.get(f"/api/delete-preview/organization/{org['id']}").json()
    assert preview["organizations"] == 1
    assert preview["contacts_unlinked"] == 1
    assert preview["deals_unlinked"] == 1
    client.delete(f"/api/organizations/{org['id']}")
    assert client.get(f"/api/deals/{deal['id']}").status_code == 200
    assert client.get(f"/api/contacts/{contact['id']}").status_code == 200
