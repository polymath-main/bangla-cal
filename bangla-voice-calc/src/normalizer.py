import json
import re
from pathlib import Path

BN_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")
DATA_FILE = Path(__file__).resolve().parent.parent / "data" / "bn_numbers.json"


def _load_dictionary() -> dict:
    with open(DATA_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


_DICT = _load_dictionary()
UNIT_MAP = {**_DICT["units"], **_DICT["hundreds"]}
MULTIPLIERS = _DICT["multipliers"]


def bn_text_to_number(text: str) -> float | None:
    text = text.translate(BN_DIGITS).strip()

    direct = re.search(r"\d+(\.\d+)?", text)
    if direct and not any(k in text for k in ["হাজার", "লাখ", "লক্ষ", "কোটি", "শ"]):
        return float(direct.group())

    tokens = text.split()
    total = 0.0
    current = 0.0
    is_sare = False
    found_any = False

    for token in tokens:
        if token in ("সাড়ে", "সাড়ে"):
            is_sare = True
            continue
        if token in ("দেড়", "দেড়"):
            current += 1.5
            found_any = True
            continue
        if token in ("আড়াই", "আড়াই"):
            current += 2.5
            found_any = True
            continue

        if token.replace(".", "", 1).isdigit():
            val = float(token)
            current += (val + 0.5) if is_sare else val
            is_sare = False
            found_any = True
        elif token in UNIT_MAP:
            val = UNIT_MAP[token]
            current += (val + 0.5) if is_sare else val
            is_sare = False
            found_any = True
        elif token in MULTIPLIERS:
            mult = MULTIPLIERS[token]
            if current == 0:
                current = 1.0
            total += current * mult
            current = 0.0
            found_any = True

    total += current
    return total if found_any else None
