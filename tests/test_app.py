import json
import re
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch
from uuid import uuid4

from fastapi.testclient import TestClient

from backend import storage
from backend.main import app, limits
from backend.pages import FILES, URL


class LandingTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.enterContext(patch.object(storage, "DATA", Path(directory.name)))
        self.enterContext(patch.dict("os.environ", BILLPROF_ADMIN_PASSWORD=""))
        self.client = self.enterContext(TestClient(app))
        limits.clear()

    def login(self):
        password = (storage.DATA / "admin-password.txt").read_text().strip()
        self.assertEqual(
            self.client.post(
                "/api/admin/login", json={"password": password}
            ).status_code,
            200,
        )
        return self.client.get("/api/admin/site").json()

    def test_landing(self):
        page = self.client.get("/?calc=ip.zero.usn")
        self.assertEqual(page.status_code, 200)
        self.assertNotIn("@@", page.text)
        self.assertIn("1 500 ₽ за квартал", page.text)
        self.assertEqual(page.text.count("<h1 "), 1)
        self.assertNotIn("noindex", page.text)
        self.assertIn('rel="canonical" href="' + URL + '"', page.text)
        for anchor in ["services", "calculator", "process", "faq", "contact"]:
            self.assertIn('id="' + anchor + '"', page.text)
            self.assertIn('href="#' + anchor + '"', page.text)
        graph = json.loads(
            re.search(r'<script type="application/ld\+json">(.*?)</script>', page.text)[
                1
            ]
        )["@graph"]
        self.assertEqual(len(graph[-1]["mainEntity"]), 9)
        self.assertEqual(graph[0]["makesOffer"][0]["price"], 1500)
        self.assertEqual(self.client.get("/sitemap.xml").text.count("<loc>"), 1)
        self.assertIn("УСН", self.client.get("/llms.txt").text)
        for path in ["/admin", "/privacy", "/cookies", "/terms", "/consent"]:
            self.assertIn("noindex", self.client.get(path).headers["x-robots-tag"])
        for path in [
            "/services",
            "/calculator",
            "/defaults.json",
            "/.local/admin-password.txt",
            "/manifest.json",
            "/landing.html",
        ]:
            self.assertEqual(self.client.get(path).status_code, 404)
        for path in [
            "styles.css",
            "admin.css",
            *FILES.values(),
            "assets/hero.jpg",
            "assets/winter.jpg",
        ]:
            self.assertEqual(self.client.get("/" + path).status_code, 200)

    def test_auth(self):
        for path in ["site", "leads"]:
            self.assertEqual(self.client.get("/api/admin/" + path).status_code, 401)
        self.assertEqual(
            self.client.post(
                "/api/admin/login", json={"password": "wrong"}
            ).status_code,
            401,
        )
        self.login()
        self.assertEqual(
            self.client.post(
                "/api/admin/logout", headers={"origin": "https://example.org"}, json={}
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.post("/api/admin/logout", json={}).status_code, 200
        )
        self.assertEqual(self.client.get("/api/admin/leads").status_code, 401)

    def test_edit(self):
        data = self.login()
        site = data["site"]
        site["hero"]["heading"] = 'Тест </script> & "'
        site["office"]["maxUrl"] = "https://max.ru/example"
        site["prices"]["ip_zero_usn"] = 2500
        site["mode"] = "march"
        self.assertEqual(self.client.put("/api/admin/site", json=data).status_code, 200)
        self.assertEqual(self.client.put("/api/admin/site", json=data).status_code, 409)
        page = self.client.get("/").text
        self.assertNotIn("Тест </script>", page)
        self.assertIn("Тест &lt;/script&gt;", page)
        self.assertIn('data-theme="march"', page)
        self.assertIn("2 500 ₽ за квартал", page)
        self.assertIn('href="https://max.ru/example"', page)
        self.assertIn("2500 ₽", self.client.get("/llms.txt").text)
        self.assertNotIn("{ip_usn}", page)
        storage.initialize()
        self.assertEqual(self.client.get("/api/admin/site").json()["site"], site)

    def test_events(self):
        data = self.login()
        site = data["site"]
        for day in ["2026-12-01", "2026-12-31", "2027-01-15"]:
            self.assertEqual(storage.theme(site, datetime.fromisoformat(day)), "winter")
        self.assertEqual(storage.theme(site, datetime(2027, 1, 16)), "plain")
        site["events"][0]["end"] = "03-01"
        self.assertEqual(self.client.put("/api/admin/site", json=data).status_code, 422)
        site["events"][0]["end"] = "02-30"
        self.assertEqual(self.client.put("/api/admin/site", json=data).status_code, 422)

    def test_lead(self):
        data = {
            "id": str(uuid4()),
            "name": "Проверка",
            "contact": "test@example.org",
            "channel": "email",
            "consentVersion": storage.CONSENT,
            "consent": "on",
            "quote": {
                "entity": "llc",
                "turnover": "active",
                "regime": "ausn",
                "operations": "20",
                "employees": 2,
            },
        }
        self.assertEqual(
            self.client.post("/api/leads", json={**data, "consent": ""}).status_code,
            422,
        )
        for _ in range(2):
            self.assertEqual(self.client.post("/api/leads", json=data).status_code, 201)
        self.login()
        result = self.client.get("/api/admin/leads", params={"q": "прове"}).json()
        self.assertEqual(result["total"], 1)
        self.assertEqual(result["items"][0]["quote"]["estimateMax"], 3500)
        change = self.client.patch(
            "/api/admin/leads/" + data["id"],
            json={"status": "working", "note": "Проверено"},
        )
        self.assertEqual(change.status_code, 200)
        self.assertEqual(
            self.client.get("/api/admin/leads?status=working").json()["items"][0][
                "note"
            ],
            "Проверено",
        )
