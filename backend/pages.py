import json
import re
from datetime import datetime
from html import escape
from urllib.parse import urlencode

from .storage import DIST, ZONE, theme

DOMAIN = "биллпроф.рф".encode("idna").decode()
URL = "https://" + DOMAIN + "/"
FILES = json.loads((DIST / "manifest.json").read_text())
LANDING = (DIST / "landing.html").read_text()
SHELL = (DIST / "index.html").read_text()
DOCS = {
    "privacy": "Политика обработки персональных данных",
    "consent": "Согласие на обработку данных",
    "terms": "Условия оказания услуг и договор",
    "cookies": "Политика файлов cookie",
}


def safe_json(value):
    return (
        json.dumps(value, ensure_ascii=False, separators=(",", ":"))
        .replace("<", r"\u003c")
        .replace(">", r"\u003e")
        .replace("&", r"\u0026")
    )


def public_data(site):
    current = theme(site)
    data = {**site, "theme": current, "year": datetime.now(ZONE).year}
    prices = site["prices"]
    data["faq"] = {
        k: v.replace("{rosstat}", str(prices["statistics"]))
        .replace("{ip_usn}", rubles(prices["ip_zero_usn"]))
        .replace("{ooo_usn}", rubles(prices["llc_zero_usn"]))
        for k, v in site["faq"].items()
    }
    return data


def schema(s, image, original_answer):
    o, f, co = s["office"], s["faq"], s["company"]
    lon, lat = map(float, o["entrance"].split(","))
    biz_id = URL + "#business"
    company = {
        "@type": "AccountingService",
        "@id": biz_id,
        "name": "БИЛЛПРОФ",
        "legalName": co["name"],
        "taxID": co["inn"],
        "url": URL,
        "telephone": o["phone"],
        "email": o["email"],
        "logo": URL + "assets/brand-black.svg",
        "image": image,
        "description": s["seo"]["description"],
        "address": {
            "@type": "PostalAddress",
            "addressCountry": "RU",
            "addressLocality": "Красноярск",
            "streetAddress": o["address"].removeprefix("Красноярск, "),
        },
        "geo": {"@type": "GeoCoordinates", "latitude": lat, "longitude": lon},
        "areaServed": ["Красноярск", "Россия"],
        "makesOffer": [
            {
                "@type": "Offer",
                "url": URL + "#calculator",
                "priceCurrency": "RUB",
                "price": s["prices"][key],
                "itemOffered": {
                    "@type": "Service",
                    "name": f"Бухгалтерское сопровождение {entity} на УСН без оборотов за квартал",
                },
            }
            for entity, key, placeholder in [
                ("ИП", "ip_zero_usn", "{ip_usn}"),
                ("ООО", "llc_zero_usn", "{ooo_usn}"),
            ]
            if placeholder in original_answer
        ],
        "hasOfferCatalog": {
            "@type": "OfferCatalog",
            "name": s["services"]["heading"],
            "itemListElement": [
                {
                    "@type": "Offer",
                    "itemOffered": {
                        "@type": "Service",
                        "name": s["services"][f"title{i}"],
                        "description": s["services"][f"body{i}"],
                    },
                }
                for i in range(1, 5)
            ],
        },
    }
    if o["hours"] == "По будням с 9:00 до 18:00":
        company["openingHours"] = "Mo-Fr 09:00-18:00"
    return {
        "@context": "https://schema.org",
        "@graph": [
            company,
            {
                "@type": "WebSite",
                "url": URL,
                "name": "БИЛЛПРОФ",
                "inLanguage": "ru-RU",
                "publisher": {"@id": biz_id},
            },
            {
                "@type": "FAQPage",
                "@id": URL + "#faq",
                "mainEntity": [
                    {
                        "@type": "Question",
                        "name": f[f"q{i}"],
                        "acceptedAnswer": {"@type": "Answer", "text": f[f"a{i}"]},
                    }
                    for i in range(1, len(f) // 2 + 1)
                ],
            },
        ],
    }


def render(site, doc=None):
    s = public_data(site)
    o = s["office"]
    lon, lat = o["entrance"].split(",")
    image = "winter.jpg" if s["theme"] == "winter" else "hero.jpg"
    title = DOCS[doc] + " (БИЛЛПРОФ)" if doc else s["seo"]["title"]
    meta = f"<title>{escape(title)}</title>"
    markup = ""
    if not doc:
        slots = {
            k + "." + key: str(val)
            for k, v in s.items()
            if isinstance(v, dict)
            for key, val in v.items()
        }
        slots.update(
            year=str(s["year"]),
            theme=s["theme"],
            image=image,
            phoneLink="tel:+" + re.sub(r"\D", "", o["phone"]),
            holiday=next(
                (e["title"] for e in s["events"] if e["id"] == s["theme"]), ""
            ),
            startingPrice=rubles(s["prices"]["ip_zero_usn"]) + " ₽ за квартал",
            route=f"https://yandex.ru/maps/?rtext=~{lat},{lon}&rtt=auto",
            map="https://yandex.ru/map-widget/v1/?"
            + urlencode(
                {
                    "ll": o["entrance"],
                    "z": 19,
                    "mode": "whatshere",
                    "whatshere[point]": o["entrance"],
                    "whatshere[zoom]": 19,
                }
            ),
        )
        template = LANDING
        if o["maxUrl"]:
            template = template.replace(
                'class="text-button" hidden="" target=',
                'class="text-button" href="@@office.maxUrl@@" target=',
            )
        markup = re.sub(r"@@([.\w]+)@@", lambda m: escape(slots[m[1]]), template)
        preview = URL + "assets/" + image
        meta += f'<link rel="canonical" href="{URL}"><meta name="description" content="{escape(s["seo"]["description"])}">'
        for key, value in {
            "title": title,
            "description": s["seo"]["description"],
            "url": URL,
            "image": preview,
            "site_name": "БИЛЛПРОФ",
            "type": "website",
            "locale": "ru_RU",
        }.items():
            meta += f'<meta property="og:{key}" content="{escape(value)}">'
        meta += '<meta name="twitter:card" content="summary_large_image">'
        meta += (
            '<script type="application/ld+json">'
            + safe_json(schema(s, preview, site["faq"]["a1"]))
            + "</script>"
        )
    meta += (
        '<script type="application/json" id="site-data">' + safe_json(s) + "</script>"
    )
    shell = re.sub(r'  <meta name="description".*?\n  <title>.*?</title>', "", SHELL)
    if not doc:
        shell = shell.replace(
            "noindex, nofollow", "index, follow, max-image-preview:large"
        )
        shell = re.sub(r"<noscript>.*?</noscript>", "", shell)
    shell = shell.replace("/app.js", "/" + FILES["main"]).replace(
        '<div id="app"></div>', '<div id="app">' + markup + "</div>"
    )
    return shell.replace("</head>", meta + "</head>", 1)


def rubles(value):
    return f"{value:,}".replace(",", "\u00a0")


def agent_text(site):
    s = public_data(site)
    o = s["office"]
    lines = [
        "# БИЛЛПРОФ",
        s["seo"]["description"],
        URL,
        s["company"]["name"],
        o["phone"],
        o["email"],
        o["address"],
        o["hours"],
        "",
        "## Услуги",
    ]
    for i in range(1, 5):
        lines += [s["services"]["title" + str(i)], s["services"]["body" + str(i)]]
    lines += [
        "",
        "## Стоимость",
        URL + "#calculator",
        f"ИП без оборотов на УСН: {s['prices']['ip_zero_usn']} ₽ за квартал.",
        "## Частые вопросы",
        URL + "#faq",
    ]
    for i in range(1, len(s["faq"]) // 2 + 1):
        lines += ["", s["faq"]["q" + str(i)], s["faq"]["a" + str(i)]]
    return "\n".join(lines)
