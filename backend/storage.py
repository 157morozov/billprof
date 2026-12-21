import json
import os
import re
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from argon2 import PasswordHasher

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist/client"
DATA = Path(os.getenv("BILLPROF_DATA", ROOT / ".local"))
ZONE = ZoneInfo("Asia/Krasnoyarsk")
DEFAULT = json.loads((DIST / "defaults.json").read_text())
HASH = PasswordHasher()
CONSENT = "2026-11-26-preview"


@contextmanager
def db():
    conn = sqlite3.connect(DATA / "billprof.sqlite", timeout=8)
    conn.row_factory = sqlite3.Row
    try:
        with conn:
            yield conn
    finally:
        conn.close()


def initialize():
    DATA.mkdir(mode=0o700, parents=True, exist_ok=True)
    with db() as c:
        c.executescript("""
        PRAGMA journal_mode=WAL;
        CREATE TABLE IF NOT EXISTS site (id INTEGER PRIMARY KEY, version INTEGER, data TEXT);
        CREATE TABLE IF NOT EXISTS auth (id INTEGER PRIMARY KEY, hash TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS sessions (key TEXT PRIMARY KEY, expires INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS leads (
          id TEXT PRIMARY KEY, created_at INTEGER NOT NULL, name TEXT, channel TEXT, contact TEXT,
          message TEXT, quote TEXT, consent_version TEXT, status TEXT DEFAULT 'new', note TEXT DEFAULT ''
        );
        CREATE INDEX IF NOT EXISTS leads_by_date ON leads(created_at DESC);
        """)
        c.execute("INSERT OR IGNORE INTO site VALUES (1, 1, ?)", (json.dumps(DEFAULT),))
        if not c.execute("SELECT id FROM auth").fetchone():
            password = os.getenv("BILLPROF_ADMIN_PASSWORD")
            if not password:
                password = secrets.token_urlsafe(21)
                fd = os.open(
                    DATA / "admin-password.txt",
                    os.O_WRONLY | os.O_CREAT | os.O_EXCL,
                    0o600,
                )
                with os.fdopen(fd, "w") as f:
                    f.write(password + "\n")
            if len(password) < 14:
                raise RuntimeError(
                    "BILLPROF_ADMIN_PASSWORD должен содержать минимум 14 символов"
                )
            c.execute("INSERT INTO auth VALUES (1,?)", (HASH.hash(password),))


def settings(c):
    row = c.execute("SELECT * FROM site WHERE id=1").fetchone()
    return json.loads(row["data"]), row["version"]


def matches(event, day):
    start, end = event["start"], event["end"]
    return start <= day <= end if start <= end else day >= start or day <= end


def theme(site, now=None):
    if site["mode"] != "auto":
        return site["mode"]
    day = (now or datetime.now(ZONE)).strftime("%m-%d")
    return next(
        (e["id"] for e in site["events"] if e["enabled"] and matches(e, day)), "plain"
    )


def validate(site):
    if site.keys() != DEFAULT.keys():
        raise ValueError("Неверные разделы")
    for section, fields in DEFAULT.items():
        if not isinstance(fields, dict):
            continue
        data = site[section]
        if not isinstance(data, dict) or data.keys() != fields.keys():
            raise ValueError("Проверьте заполнение полей")
        for key, v in data.items():
            if section == "prices":
                if type(v) is not int or not 0 <= v <= 10000000:
                    raise ValueError("Укажите целую сумму от 0 до 10 000 000 ₽")
            elif (
                not isinstance(v, str)
                or len(v) > 2500
                or (not v.strip() and key != "maxUrl")
            ):
                raise ValueError("Заполните текстовые поля, максимум 2500 символов")
    o = site["office"]
    if (
        not re.fullmatch(r"[+0-9() -]{10,30}", o["phone"])
        or not 10 <= len(re.sub(r"\D", "", o["phone"])) <= 15
    ):
        raise ValueError("Проверьте номер телефона")
    if not re.fullmatch(r"[\w.+-]+@[\w.-]+\.\w+", o["email"]):
        raise ValueError("Проверьте почту")
    if o["maxUrl"] and not re.fullmatch(
        r"https://max\.ru/[a-zA-Z0-9_./-]+", o["maxUrl"]
    ):
        raise ValueError("Ссылка на чат должна начинаться с https://max.ru/")
    coords = o["entrance"]
    if not re.fullmatch(r"-?\d{1,3}(?:\.\d+)?,\s*-?\d{1,2}(?:\.\d+)?", coords):
        raise ValueError("Укажите долготу и широту через запятую")
    lon, lat = map(float, coords.split(","))
    if abs(lon) > 180 or abs(lat) > 90:
        raise ValueError("Проверьте координаты")
    o["entrance"] = coords.replace(" ", "")
    events = site["events"]
    if not isinstance(events, list) or len(events) != len(DEFAULT["events"]):
        raise ValueError("Неверное расписание")
    for i, e in enumerate(events):
        ref = DEFAULT["events"][i]
        if (
            not isinstance(e, dict)
            or e.keys() != ref.keys()
            or e["id"] != ref["id"]
            or e["title"] != ref["title"]
            or type(e["enabled"]) is not bool
        ):
            raise ValueError("Неверное событие")
        for key in ("start", "end"):
            try:
                if (
                    datetime.strptime("2000-" + e[key], "%Y-%m-%d").strftime("%m-%d")
                    != e[key]
                ):
                    raise ValueError
            except (TypeError, ValueError):
                raise ValueError("Проверьте даты праздников") from None
    if site["mode"] not in ["plain", "auto"] + [e["id"] for e in events]:
        raise ValueError("Выберите режим оформления")
    for a in events:
        for b in events:
            if a != b and a["enabled"] and b["enabled"] and matches(a, b["start"]):
                raise ValueError("Пересечение дат: " + a["title"] + " и " + b["title"])


def quote_for(q, prices):
    if q is None:
        return None
    entity, turnover, regime = q.entity, q.turnover, q.regime
    key = f"{entity}_{turnover}_{regime}"
    active = turnover == "active"
    if active and q.operations is None:
        raise ValueError("Не указан объём")
    if not active and (q.operations is not None or q.employees):
        raise ValueError("Проверьте обороты")
    if regime == "unknown" or key == "ip_active_patent":
        total = None
    elif active and regime == "ausn":
        total = prices["ausnBase"]
    elif key in prices:
        total = prices[key]
    else:
        raise ValueError("Недоступный режим")
    if q.operations == "custom":
        total = None
    elif active and total is not None:
        ausn = regime == "ausn"
        total += q.employees * prices["ausnEmployee" if ausn else "employee"]
        total += (
            int(q.operations) * prices["ausnRate" if ausn else "band" + q.operations]
        )
    return {
        **q.model_dump(),
        "estimateMax": total,
        "period": "month" if active else "quarter",
    }


if __name__ == "__main__":
    from getpass import getpass

    initialize()
    password = getpass("Новый пароль администратора: ")
    if len(password) < 14 or password != getpass("Повторите пароль: "):
        raise SystemExit("Пароли не совпали или короче 14 символов")
    with db() as c:
        c.execute("UPDATE auth SET hash=? WHERE id=1", (HASH.hash(password),))
        c.execute("DELETE FROM sessions")
    (DATA / "admin-password.txt").unlink(missing_ok=True)
