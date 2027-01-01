#!/usr/bin/env python3
"""Fail if any language catalog is missing keys, has extra keys, or drops HTML tags."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
I18N = ROOT / "i18n"
TAG = re.compile(r"<[^>]+>")

def tags(s):
    return TAG.findall(s)

def main():
    registry = json.loads((I18N / "languages.json").read_text())
    en = json.loads((I18N / "en.json").read_text())
    en_keys = set(en)
    errors = []
    codes = [l["code"] for l in registry["languages"]]
    print("languages:", ", ".join(codes))
    print("english keys:", len(en_keys))
    for code in codes:
        path = I18N / f"{code}.json"
        if not path.exists():
            errors.append(f"{code}: missing file {path.name}")
            continue
        data = json.loads(path.read_text())
        keys = set(data)
        missing = sorted(en_keys - keys)
        extra = sorted(keys - en_keys)
        empty = sorted(k for k in keys & en_keys if not str(data[k]).strip())
        tag_bad = []
        for k in sorted(keys & en_keys):
            if tags(en[k]) != tags(data[k]):
                tag_bad.append(k)
        print(f"{code}: keys={len(keys)} missing={len(missing)} extra={len(extra)} empty={len(empty)} tag_mismatch={len(tag_bad)}")
        if missing:
            errors.append(f"{code}: missing keys {missing[:12]}")
        if extra:
            errors.append(f"{code}: extra keys {extra[:12]}")
        if empty:
            errors.append(f"{code}: empty values {empty[:12]}")
        if tag_bad:
            errors.append(f"{code}: tag mismatch {tag_bad[:12]}")
    if errors:
        print("FAIL")
        for e in errors:
            print(" -", e)
        return 1
    print("OK")
    return 0

if __name__ == "__main__":
    sys.exit(main())
