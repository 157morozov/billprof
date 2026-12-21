import json
import re
import secrets
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from datetime import datetime
from hashlib import sha256
from threading import Lock
from typing import Literal
from uuid import UUID

from argon2.exceptions import VerifyMismatchError
from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import (
    FileResponse,
    HTMLResponse,
    PlainTextResponse,
    RedirectResponse,
)
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

from .pages import DOCS, DOMAIN, FILES, URL, agent_text, render
from .storage import (
    CONSENT,
    DIST,
    HASH,
    ZONE,
    db,
    initialize,
    quote_for,
    settings,
    theme,
    validate,
)


@asynccontextmanager
async def startup(app):
    initialize()
    yield


app = FastAPI(lifespan=startup, docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=["127.0.0.1", "localhost", "testserver", DOMAIN, "www." + DOMAIN],
)
app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")
COOKIE = "billprof_session"
TTL = 8 * 3600
limits = defaultdict(deque)
lock = Lock()


def limit(request, kind, maximum, seconds):
    now = time.monotonic()
    key = (request.client.host, kind)
    with lock:
        if len(limits) > 1024:
            for k in list(limits):
                if not limits[k] or limits[k][-1] < now - 900:
                    del limits[k]
        hits = limits[key]
        while hits and hits[0] < now - seconds:
            hits.popleft()
        if len(hits) >= maximum:
            raise HTTPException(429, "Слишком много попыток. Попробуйте позже.")
        hits.append(now)


@app.middleware("http")
async def guard(request, call_next):
    path = request.url.path
    if request.url.hostname == "www." + DOMAIN or (
        request.url.hostname == DOMAIN and request.url.scheme != "https"
    ):
        return RedirectResponse(
            str(request.url.replace(scheme="https", netloc=DOMAIN)), 308
        )
    if request.method not in ("GET", "HEAD"):
        origin = request.headers.get("origin")
        if (
            origin and origin != str(request.base_url).rstrip("/")
        ) or request.headers.get("sec-fetch-site") == "cross-site":
            return Response(status_code=403)
        if request.headers.get("content-type", "").split(";")[0] != "application/json":
            return Response(status_code=415)
        length = request.headers.get("content-length", "")
        if not length.isdecimal() or int(length) > 192000:
            return Response(status_code=413)
    response = await call_next(request)
    h = response.headers
    h["X-Content-Type-Options"] = "nosniff"
    h["Referrer-Policy"] = "strict-origin-when-cross-origin"
    h["X-Frame-Options"] = "DENY"
    h["Content-Security-Policy"] = (
        "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; "
        "script-src 'self'; style-src 'self'; form-action 'self'; frame-src https://yandex.ru https://api-maps.yandex.ru https://yandex.com"
    )
    if path.startswith(("/admin", "/api/")) or path.strip("/") in DOCS:
        h["Cache-Control"] = "no-store"
        h["X-Robots-Tag"] = "noindex, nofollow"
    elif path.endswith(".js"):
        h["Cache-Control"] = "public, max-age=31536000, immutable"
    elif path.startswith("/assets/"):
        h["Cache-Control"] = "public, max-age=86400"
    else:
        h["Cache-Control"] = "no-cache"
    return response


def key(request):
    return sha256(request.cookies.get(COOKIE, "").encode()).hexdigest()


def session_active(request: Request):
    if COOKIE not in request.cookies:
        return False
    with db() as c:
        return bool(
            c.execute(
                "SELECT 1 FROM sessions WHERE key=? AND expires>?",
                (key(request), time.time()),
            ).fetchone()
        )


def authorized(request: Request):
    if not session_active(request):
        raise HTTPException(401, "Войдите в панель управления")


@app.get("/api/admin/session")
def session(request: Request):
    return {"active": session_active(request)}


class Login(BaseModel):
    password: str = Field(min_length=1, max_length=512)


@app.post("/api/admin/login")
def login(request: Request, body: Login, response: Response):
    limit(request, "login", 10, 600)
    with db() as c:
        hashed = c.execute("SELECT hash FROM auth WHERE id=1").fetchone()[0]
        try:
            HASH.verify(hashed, body.password)
        except VerifyMismatchError:
            raise HTTPException(401, "Неверный пароль") from None
        token = secrets.token_urlsafe(32)
        c.execute(
            "DELETE FROM sessions WHERE expires<? OR key=?", (time.time(), key(request))
        )
        c.execute(
            "INSERT INTO sessions VALUES (?,?)",
            (sha256(token.encode()).hexdigest(), int(time.time()) + TTL),
        )
    response.set_cookie(
        COOKIE,
        token,
        max_age=TTL,
        secure=request.url.scheme == "https",
        httponly=True,
        samesite="strict",
        path="/api/admin",
    )
    return {"ok": True}


@app.post("/api/admin/logout")
def logout(request: Request, response: Response):
    with db() as c:
        c.execute("DELETE FROM sessions WHERE key=?", (key(request),))
    response.delete_cookie(COOKIE, path="/api/admin")
    return {"ok": True}


def snapshot(data, version):
    return {
        "site": data,
        "version": version,
        "current": theme(data),
        "today": datetime.now(ZONE).strftime("%d.%m.%Y"),
    }


@app.get("/api/admin/site", dependencies=[Depends(authorized)])
def get_site():
    with db() as c:
        return snapshot(*settings(c))


class Update(BaseModel):
    site: dict
    version: int


@app.put("/api/admin/site", dependencies=[Depends(authorized)])
def update_site(body: Update):
    try:
        validate(body.site)
    except ValueError as ex:
        raise HTTPException(422, str(ex)) from None
    with db() as c:
        if not c.execute(
            "UPDATE site SET data=?,version=version+1 WHERE id=1 AND version=?",
            (json.dumps(body.site, ensure_ascii=False), body.version),
        ).rowcount:
            raise HTTPException(409, "Данные уже изменены. Обновите страницу.")
    return snapshot(body.site, body.version + 1)


class Quote(BaseModel):
    model_config = ConfigDict(extra="forbid")
    entity: Literal["ip", "llc"]
    turnover: Literal["active", "zero"]
    regime: Literal["usn", "general", "patent", "ausn", "unknown"]
    employees: int = Field(strict=True, ge=0, le=1_000_000)
    operations: str | None = Field(pattern=r"^(?:[1-9]0|100|custom)$")


class Lead(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    id: UUID
    name: str = Field(min_length=2, max_length=100)
    channel: Literal["phone", "email"]
    contact: str = Field(min_length=5, max_length=160)
    message: str = Field(default="", max_length=1200)
    consent: Literal["on"]
    consentVersion: Literal[CONSENT]
    quote: Quote | None = None


@app.post("/api/leads", status_code=201)
def create_lead(request: Request, body: Lead):
    limit(request, "leads", 12, 60)
    if body.channel == "phone":
        valid = (
            re.fullmatch(r"[+0-9(). -]+", body.contact)
            and 10 <= len(re.sub(r"\D", "", body.contact)) <= 15
        )
    else:
        valid = re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", body.contact)
    if not valid:
        raise HTTPException(422, "Проверьте контакт")
    with db() as c:
        c.execute("BEGIN IMMEDIATE")
        data, _ = settings(c)
        try:
            quote = quote_for(body.quote, data["prices"])
        except ValueError as ex:
            raise HTTPException(422, str(ex)) from None
        c.execute(
            """INSERT INTO leads (id,created_at,name,channel,contact,message,quote,consent_version)
                     VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING""",
            (
                str(body.id),
                int(time.time()),
                body.name,
                body.channel,
                body.contact,
                body.message,
                json.dumps(quote),
                body.consentVersion,
            ),
        )
    return {"ok": True}


@app.get("/api/admin/leads", dependencies=[Depends(authorized)])
def leads(page: int = 1, q: str = "", status: str = ""):
    term = q[:150].strip().casefold()
    args = [status, status, term, term, term]
    where = " WHERE (?='' OR status=?) AND (instr(fold(name),?) OR instr(fold(contact),?) OR instr(fold(message),?))"
    with db() as c:
        c.create_function("fold", 1, str.casefold)
        count = c.execute("SELECT count(*) FROM leads" + where, args).fetchone()[0]
        rows = c.execute(
            "SELECT * FROM leads"
            + where
            + " ORDER BY created_at DESC,rowid DESC LIMIT 25 OFFSET ?",
            [*args, (min(max(page, 1), 1000000) - 1) * 25],
        ).fetchall()
        return {
            "total": count,
            "items": [{**dict(row), "quote": json.loads(row["quote"])} for row in rows],
        }


class Change(BaseModel):
    status: Literal["new", "working", "done", "closed"]
    note: str = Field(max_length=2500)


@app.patch("/api/admin/leads/{lead_id}", dependencies=[Depends(authorized)])
def change(lead_id: UUID, body: Change):
    with db() as c:
        if not c.execute(
            "UPDATE leads SET status=?,note=? WHERE id=?",
            (body.status, body.note, str(lead_id)),
        ).rowcount:
            raise HTTPException(404, "Заявка не найдена")
    return {"ok": True}


@app.api_route("/", methods=["GET", "HEAD"])
def landing():
    with db() as c:
        return HTMLResponse(render(settings(c)[0]))


@app.get("/robots.txt")
def robots():
    return PlainTextResponse(
        f"User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nSitemap: {URL}sitemap.xml\n"
    )


@app.get("/sitemap.xml")
def sitemap():
    return Response(
        f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>{URL}</loc></url></urlset>',
        media_type="application/xml",
    )


@app.get("/llms.txt")
def llms():
    with db() as c:
        return PlainTextResponse(agent_text(settings(c)[0]))


@app.get("/admin")
@app.get("/admin/")
def admin():
    return HTMLResponse(f"""<!doctype html><html lang="ru"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow">
    <title>Управление БИЛЛПРОФ</title><link rel="icon" href="/assets/mark.svg">
    <link rel="stylesheet" href="/admin.css"><script type="module" src="/{FILES["admin"]}"></script>
    </head><body><div id="app"></div></body></html>""")


@app.api_route("/{name}", methods=["GET", "HEAD"])
def files(name: str):
    if name in (*FILES.values(), "styles.css", "admin.css"):
        return FileResponse(DIST / name)
    if name in DOCS:
        with db() as c:
            return HTMLResponse(render(settings(c)[0], name))
    if name.endswith(".html") and name[:-5] in DOCS:
        return RedirectResponse("/" + name[:-5], 308)
    raise HTTPException(404, "Страница не найдена")
