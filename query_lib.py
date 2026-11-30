#!/usr/bin/env python3
"""
query_lib.py — Fast CLI lookup & OpenCreator JSON exporter for visual-reference-library/data.js
Usage:
  python3 query_lib.py --list-styles
  python3 query_lib.py --list-chars
  python3 query_lib.py --list-engines
  python3 query_lib.py --list-carries
  python3 query_lib.py --list-rules
  python3 query_lib.py --style S07
  python3 query_lib.py --motion 027
  python3 query_lib.py --opencreator-json S07
  python3 query_lib.py --search "白板"
"""
import argparse, json, os, sys

LIB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data.js")
CHAR_FAMILIES = {"开源素材资产"}
ENGINE_FAMILIES = {"开源动画库", "Lemo 66套", "MG 15套"}


def load_lib():
    raw = open(LIB_PATH, encoding="utf-8").read()
    idx = raw.find("window.LIB=")
    if idx == -1:
        raise RuntimeError("Invalid data.js format")
    payload = raw[idx + len("window.LIB="):].rstrip().rstrip(";")
    return json.loads(payload)


def is_char(s):
    return s.get("family") in CHAR_FAMILIES or s.get("id") in ("S24", "S25")


def is_engine(s):
    return s.get("family") in ENGINE_FAMILIES


def to_opencreator_json(lib, item_id):
    target = item_id.lower()
    for s in lib.get("styles", []):
        if s["id"].lower() == target:
            t = s.get("tokens", {})
            return {
                "schema": "opencreator.style_preset.v2",
                "styleId": s["id"],
                "name": s["name"],
                "en": s.get("en", ""),
                "family": s.get("family", ""),
                "palette": {
                    "bg": t.get("bg"),
                    "surface": t.get("surface"),
                    "ink": t.get("ink"),
                    "accent": t.get("accent"),
                    "accent2": t.get("accent2"),
                    "highlight": t.get("highlight"),
                },
                "fonts": s.get("fonts", {}),
                "motionIds": s.get("motion", []),
                "sfx": s.get("sfx", []),
                "safeZone": {"width": 1080, "height": 1920, "top": 170, "bottom": 440, "right": 130},
                "audioGate": {"targetLufs": -13, "maxTruePeak": -1.0, "bgmDuckingDb": -14},
            }
    for m in lib.get("motions", []):
        if m["id"].lower() == target:
            return {
                "schema": "opencreator.motion_atom.v2",
                "motionId": m["id"],
                "name": m["name"],
                "en": m.get("en", ""),
                "pack": m.get("pack", ""),
                "cycleSec": m.get("cycle"),
                "spec": m.get("spec", []),
                "usage": m.get("note") or m.get("meaning", ""),
            }
    for c in lib.get("carries", []):
        if c["id"].lower() == target:
            return {
                "schema": "opencreator.carry_transition.v2",
                "carryId": c["id"],
                "name": c["name"],
                "en": c.get("en", ""),
                "how": c.get("how", ""),
                "motionIds": c.get("motion", []),
                "sfx": c.get("sfx", []),
            }
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--list-styles", action="store_true", help="List pure design styles")
    ap.add_argument("--list-chars", action="store_true", help="List character & scene asset packs")
    ap.add_argument("--list-engines", action="store_true", help="List OSS animation engines & template packs")
    ap.add_argument("--list-carries", action="store_true", help="List carry transitions (C01-C11)")
    ap.add_argument("--list-rules", action="store_true", help="List OpenCreator QC checklist rules")
    ap.add_argument("--style", default="")
    ap.add_argument("--motion", default="")
    ap.add_argument("--opencreator-json", default="", help="Export item ID as OpenCreator v2 JSON")
    ap.add_argument("--search", default="")
    args = ap.parse_args()

    lib = load_lib()
    if args.list_styles:
        for s in lib.get("styles", []):
            if not is_engine(s) and s.get("family") not in CHAR_FAMILIES:
                print(f"{s['id']} | {s['name']} ({s['en']}) | {s['family']} | fit={','.join(s.get('fit', []))}")
        return

    if args.list_chars:
        for s in lib.get("styles", []):
            if is_char(s):
                print(f"{s['id']} | {s['name']} ({s['en']}) | {s['family']} | preview={s.get('preview', '')}")
        return

    if args.list_engines:
        for s in lib.get("styles", []):
            if is_engine(s):
                print(f"{s['id']} | {s['name']} ({s['en']}) | {s['family']}")
        return

    if args.list_carries:
        for c in lib.get("carries", []):
            print(f"{c['id']} | {c['name']} ({c.get('en', '')}) | {c.get('use', '')}")
        return

    if args.list_rules:
        for g in lib.get("rules", []):
            print(f"=== {g['name']} ===")
            for r in g.get("rules", []):
                print(f"  {r['id']} | {r['text']}")
        return

    if args.opencreator_json:
        out = to_opencreator_json(lib, args.opencreator_json)
        if not out:
            print(f"Item not found: {args.opencreator_json}", file=sys.stderr)
            sys.exit(1)
        print(json.dumps(out, ensure_ascii=False, indent=2))
        return

    if args.style:
        for s in lib.get("styles", []):
            if s["id"].lower() == args.style.lower() or args.style.lower() in s["name"].lower():
                print(json.dumps(s, ensure_ascii=False, indent=2))
                return
        print(f"Style not found: {args.style}", file=sys.stderr)
        sys.exit(1)

    if args.motion:
        for m in lib.get("motions", []):
            if m["id"] == args.motion or args.motion.lower() in m.get("name", "").lower():
                print(json.dumps(m, ensure_ascii=False, indent=2))
                return
        print(f"Motion not found: {args.motion}", file=sys.stderr)
        sys.exit(1)

    if args.search:
        q = args.search.lower()
        print("=== Styles / Assets / Engines ===")
        for s in lib.get("styles", []):
            if q in json.dumps(s, ensure_ascii=False).lower():
                print(f"  {s['id']} {s['name']} ({s['family']}): {s.get('feel', '')}")
        print("=== Motions ===")
        cnt = 0
        for m in lib.get("motions", []):
            if q in json.dumps(m, ensure_ascii=False).lower():
                print(f"  {m['id']} {m['name']} ({m.get('en', '')}): {m.get('meaning', '')}")
                cnt += 1
                if cnt >= 20:
                    print("  ... (more matches)")
                    break
        print("=== Rules ===")
        for g in lib.get("rules", []):
            for r in g.get("rules", []):
                if q in json.dumps(r, ensure_ascii=False).lower():
                    print(f"  {r['id']} {r['text']}")


if __name__ == "__main__":
    main()
