from app.main import app
from fastapi.testclient import TestClient

client = TestClient(app, headers={"Authorization": "Bearer test-session"})


def test_search_groups_case_insensitive_partial_matches():
    organization = client.post("/api/organizations", json={"name": "Cedar Works"}).json()
    contact = client.post("/api/contacts", json={"name": "Cedar Jones"}).json()
    deal = client.post("/api/deals", json={"name": "Cedar Renewal"}).json()
    results = client.get("/api/search", params={"term": "cEdAr"}).json()
    assert results["organizations"] == [{"id": organization["id"], "name": "Cedar Works"}]
    assert results["contacts"] == [{"id": contact["id"], "name": "Cedar Jones"}]
    assert results["deals"] == [{"id": deal["id"], "name": "Cedar Renewal"}]


def test_search_empty_term_has_no_results():
    assert client.get("/api/search").json() == {"organizations": [], "contacts": [], "deals": []}
