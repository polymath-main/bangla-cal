import json
from pathlib import Path
from src.parser import parse_voice_input
from src.engine import calculate_with_profile
from src.formatter import format_memo

PROFILES_FILE = Path(__file__).resolve().parent / "data" / "profiles.json"


def load_profile(profile_id: str) -> dict:
    with open(PROFILES_FILE, "r", encoding="utf-8") as f:
        profiles = json.load(f)
    for p in profiles:
        if p["id"] == profile_id:
            return p
    raise ValueError(f"Profile not found: {profile_id}")


if __name__ == "__main__":
    profile = load_profile("saf_kabla_urban")
    voice_text = "মূল্য পাঁচ লাখ, স্ট্যাম্প একশো, রেজিফিস তিনশ আটাশি, উৎসকর পঞ্চাশ হাজার টাকা, খরচ ছয়শ টাকা"

    parsed = parse_voice_input(voice_text)
    result = calculate_with_profile(parsed, profile)
    print(format_memo(result))
