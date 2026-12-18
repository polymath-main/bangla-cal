import re
from src.normalizer import bn_text_to_number

KEYWORDS = {
    "মূল্য": ["মূল্য", "দাম"],
    "স্ট্যাম্প": ["স্ট্যাম্প", "স্টাম"],
    "রেজিফিস": ["রেজিফিস", "রেজিস্ট্রি ফিস", "রেজিস্ট্রি ফি", "রেজিস্ট্রি"],
    "উৎসকর": ["উৎসকর", "উৎস কর", "ট্যাক্স"],
    "খরচ": ["খরচ", "অন্যান্য"],
    "শতকরা": ["পার্সেন্ট", "শতাংশ", "%"],
}


def parse_voice_input(sentence: str) -> dict:
    chunks = [c.strip() for c in re.split(r"[,।]| এবং | আর ", sentence) if c.strip()]
    extracted = {"variables": {}, "free_items": []}

    for chunk in chunks:
        num = bn_text_to_number(chunk)
        if num is None:
            continue

        op = "SUB" if any(w in chunk for w in ["বাদ", "বিয়োগ", "বিয়োগ", "কম", "মাইনাস"]) else "ADD"
        is_percent = any(w in chunk for w in KEYWORDS["শতকরা"])

        matched_var = None
        for var_name, aliases in KEYWORDS.items():
            if var_name == "শতকরা":
                continue
            if any(alias in chunk for alias in aliases):
                matched_var = var_name
                break

        if matched_var:
            extracted["variables"][matched_var] = num
        elif is_percent:
            extracted["variables"]["শতকরা"] = num
        else:
            extracted["free_items"].append({"label": chunk, "value": num, "op": op})

    return extracted
