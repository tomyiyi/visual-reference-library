#!/usr/bin/env python3
"""
query_lib.py — Fast CLI lookup for visual-reference-library/data.js
Usage:
  python3 query_lib.py --list-styles
  python3 query_lib.py --style S07
  python3 query_lib.py --search "白板"
  python3 query_lib.py --motion 001
"""
import argparse, json, os, sys

LIB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data.js")

def load_lib():
    raw = open(LIB_PATH, encoding="utf-8").read()
    idx = raw.find("window.LIB=")
    if idx == -1:
        raise RuntimeError("Invalid data.js format")
    payload = raw[idx + len("window.LIB="):].rstrip().rstrip(";")
    return json.loads(payload)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--list-styles", action="store_true")
    ap.add_argument("--style", default="")
    ap.add_argument("--motion", default="")
    ap.add_argument("--search", default="")
    args = ap.parse_args()

    lib = load_lib()
    if args.list_styles:
        for s in lib.get("styles", []):
            print(f"{s['id']} | {s['name']} ({s['en']}) | {s['family']} | fit={','.join(s.get('fit', []))}")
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
        print("=== Styles ===")
        for s in lib.get("styles", []):
            blob = json.dumps(s, ensure_ascii=False).lower()
            if q in blob:
                print(f"  {s['id']} {s['name']} ({s['family']}): {s.get('feel', '')}")
        print("=== Motions ===")
        cnt = 0
        for m in lib.get("motions", []):
            blob = json.dumps(m, ensure_ascii=False).lower()
            if q in blob:
                print(f"  {m['id']} {m['name']} ({m.get('en', '')}): {m.get('meaning', '')}")
                cnt += 1
                if cnt >= 20:
                    print("  ... (more matches)")
                    break

if __name__ == "__main__":
    main()
