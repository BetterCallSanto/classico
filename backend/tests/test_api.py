import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "version" in data

def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_openapi_docs():
    response = client.get("/api/v1/openapi.json")
    assert response.status_code == 200
    openapi = response.json()
    assert "paths" in openapi
    assert "/api/v1/subjects" in openapi["paths"]
    assert "/api/v1/topics" in openapi["paths"]
    assert "/api/v1/lt/journeys" in openapi["paths"]
    assert "/api/v1/code/execute" in openapi["paths"]
    assert "/api/v1/ai/interview/chat" in openapi["paths"]

def test_list_subjects():
    response = client.get("/api/v1/subjects")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["data"], list)

def test_list_trainers():
    response = client.get("/api/v1/trainers")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["data"], list)

def test_list_topics():
    response = client.get("/api/v1/topics")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["data"], list)

def test_code_runner_html():
    response = client.post("/api/v1/code/execute", json={"language": "html", "code": "<h1>Test</h1>"})
    assert response.status_code == 200
    res = response.json()
    assert res["isHtml"] is True

def test_pam_interview():
    response = client.post(
        "/api/v1/ai/interview/chat",
        json={
            "journeyName": "Java",
            "logs": [],
            "messages": [{"role": "user", "content": "hello"}]
        }
    )
    assert response.status_code == 200
    assert "reply" in response.json()
    assert len(response.json()["reply"]) > 0
