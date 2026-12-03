"""Builds src/data/badkamerxxl-catalog.json and public/tegels/*.jpg for BadkamerSchets
from the data gathered on badkamerxxl.nl (tegels.json + factuur-producten.json + tex/).

Usage: python3 build_catalog.py <repo> <datadir> [<extra datadir with offerte-tegels.json + tex/>]
"""
import json, re, shutil, sys
from pathlib import Path

repo, data = Path(sys.argv[1]), Path(sys.argv[2])
extra = Path(sys.argv[3]) if len(sys.argv) > 3 else None
IMPORT_SET = "badkamerxxl-2026-12-03"
DATE = "2026-12-03"
SOURCE = "Bron: BadkamerXXL, prijzen opgehaald 3 december 2026 (kan Black Friday-prijs bevatten)"
BRANDS = ["Beste Koop", "By Goof", "EnergieKer", "Basic Line", "Regn by Magnum", "Alvoro", "Carvallo",
          "Sottocer", "Rak", "Cir", "Mondiaz", "Regn", "TECEprofil", "Tece", "Clou", "Coba", "Schluter",
          "Wiesbaden", "Ink"]
BRAND_LABEL = {"Rak": "RAK", "TECEprofil": "TECE", "Tece": "TECE", "Regn by Magnum": "Regn"}

def num(s):
    if s is None:
        return None
    s = str(s).replace(" per m2", "").strip().replace(".", "").replace(",-", ",00").replace(",", ".")
    try:
        return round(float(s), 2)
    except ValueError:
        return None

def brand(name):
    for b in BRANDS:
        if name.lower().startswith(b.lower()):
            return BRAND_LABEL.get(b, b)
    return name.split()[0]

def dims(name):
    m = re.search(r"(\d+(?:,\d+)?)\s*[xX]\s*(\d+(?:,\d+)?)(?:\s*[xX]\s*(\d+(?:,\d+)?))?\s*(?:cm)?", name)
    if not m:
        return None
    return [float(g.replace(",", ".")) for g in m.groups() if g]

def colour(name):
    return name.rsplit(" - ", 1)[1].strip() if " - " in name else ""

items, textures = [], []

def tile_item(slug, url, name, serie, price, doos_prijs, doos_m2, tex_src, op_op, kleur=None):
    d = dims(name) or [0, 0]
    w, h = max(d[0], d[1]), min(d[0], d[1])
    tex = None
    if tex_src and tex_src.exists():
        tex = f"tegels/{re.sub(r'[^a-z0-9-]', '_', slug.lower())[:110]}.jpg"
        textures.append((tex_src, tex))
    items.append({
        "id": f"bxxl-{slug}", "naam": name, "kind": "tegel", "typeId": "tegel",
        "merk": brand(name), "groep": serie, "kleurNaam": colour(name),
        "breedte": w, "diepte": 0, "hoogte": h, "prijs": num(price), "eenheid": "m2",
        "doosPrijs": num(doos_prijs), "doosM2": num(doos_m2),
        "glans": bool(re.search(r"\bglans|glanzend|gloss", name, re.I)),
        "textuur": tex, "tegelKleur": kleur, "opOp": op_op, "url": url, "notities": SOURCE, "bron": SOURCE,
        "bronDatum": DATE, "importSet": IMPORT_SET, "voorbeeld": False, "modelUrl": None,
    })

for t in json.load(open(data / "tegels.json")):
    tile_item(t["slug"], t["url"], t["naam"], t["groep"], t["prijsM2"], t["doosPrijs"], t["doosM2"],
              data / t["texture"] if t["texture"] else None, t.get("opOp", False))

extra_tiles = {}
if extra and (extra / "offerte-tegels.json").exists():
    extra_tiles = {t["slug"]: t for t in json.load(open(extra / "offerte-tegels.json"))}

TILE_GROUPS = {"By Goof Oud Hollandse witjes", "EnergieKer Padouk", "Cir Chromagic"}

def placeable(group, name):
    """(typeId, breedte, diepte, hoogte) for products that are drawn in the room, else None."""
    d = dims(name)
    if group == "Mondiaz Kurve badmeubel":
        if re.search(r"hoge kast|kolomkast", name, re.I):
            h = re.search(r"(\d+)\s?cm", name)
            return ("hoge-kast", 40, 36, float(h.group(1)) if h else 160)
        w = re.search(r"(\d+)\s?cm", name)
        return ("wastafelmeubel", float(w.group(1)) if w else 0, 45, 50)
    if group == "Basic Line Arancia spiegel" and d:
        return ("spiegel", d[0], 3, d[1])
    if group == "Regn inbouwnis" and d:
        return ("nis", d[0], d[2] if len(d) > 2 else 7, d[1])
    if group == "Alvoro Pure inloopdouche":
        w = re.search(r"(\d+)\s?cm", name)
        return ("inloopdouche", float(w.group(1)) if w else 0, 0, 200)
    if group == "Clou InBe 4 wandtoilet":
        return ("hangtoilet", 36, 54, 0)
    if group == "Wiesbaden Elara radiator" and d:
        a, b = sorted(d[:2])
        if b > 300:  # 1185x450 is in mm
            a, b = a / 10, b / 10
        return ("designradiator", a, 8, b)
    return None

for p in json.load(open(data / "factuur-producten.json")):
    if p["uitgesloten"]:
        continue
    group, name, slug = p["offerteRegel"], p["naam"], p["slug"]
    if group in TILE_GROUPS:
        t = extra_tiles.get(slug, {})
        tex = extra / t["texture"] if t.get("texture") else None
        tile_item(slug, p["url"], name, group, p["prijs"], t.get("doosPrijs"), t.get("doosM2"), tex,
                  "OP = OP" in (p["labels"] or ""), t.get("kleur"))
        continue
    place = placeable(group, name)
    base = {
        "id": f"bxxl-{slug}", "naam": name, "merk": brand(name), "groep": group,
        "kleurNaam": colour(name), "prijs": num(p["prijs"]), "url": p["url"], "notities": SOURCE,
        "bron": SOURCE, "bronDatum": DATE, "importSet": IMPORT_SET, "voorbeeld": False, "modelUrl": None,
    }
    if place:
        type_id, w, dp, h = place
        items.append({**base, "kind": "product", "typeId": type_id, "breedte": w, "diepte": dp, "hoogte": h})
    else:
        items.append({**base, "kind": "toebehoren", "typeId": "toebehoren", "breedte": 0, "diepte": 0, "hoogte": 0})

ids = [i["id"] for i in items]
assert len(ids) == len(set(ids)), "duplicate ids"
assert all(i["prijs"] is not None for i in items), [i["naam"] for i in items if i["prijs"] is None]

out = repo / "public" / "tegels"
out.mkdir(parents=True, exist_ok=True)
for src, rel in textures:
    shutil.copyfile(src, repo / "public" / rel)
(repo / "src" / "data" / "badkamerxxl-catalog.json").write_text(
    json.dumps(items, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

from collections import Counter
print(len(items), Counter(i["kind"] for i in items), Counter(i["typeId"] for i in items))
print("tiles with texture:", sum(1 for i in items if i.get("textuur")), "/", sum(1 for i in items if i["kind"] == "tegel"))
