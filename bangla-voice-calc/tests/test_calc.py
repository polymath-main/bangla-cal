import pytest
from src.normalizer import bn_text_to_number
from src.parser import parse_voice_input
from src.engine import calculate_with_profile


@pytest.mark.parametrize("text, expected", [
    ("দুই লাখ বিশ হাজার", 220000.0),
    ("পাঁচ লাখ", 500000.0),
    ("তিনশ আটাশি", 388.0),
    ("সাড়ে পাঁচ পার্সেন্ট", 5.5),
    ("সাড়ে সাত", 7.5),
    ("আড়াই লাখ", 250000.0),
    ("পঞ্চাশ হাজার টাকা", 50000.0),
    ("২২০০০০", 220000.0),
    ("ছয়শ টাকা", 600.0),
    ("একশো", 100.0),
])
def test_bn_text_to_number(text, expected):
    assert bn_text_to_number(text) == expected


def test_parse_voice_input_saf_kabla():
    sentence = "মূল্য পাঁচ লাখ, স্ট্যাম্প একশো, রেজিফিস তিনশ আটাশি, উৎসকর পঞ্চাশ হাজার টাকা, খরচ ছয়শ টাকা"
    parsed = parse_voice_input(sentence)

    assert parsed["variables"]["মূল্য"] == 500000.0
    assert parsed["variables"]["স্ট্যাম্প"] == 100.0
    assert parsed["variables"]["রেজিফিস"] == 388.0
    assert parsed["variables"]["উৎসকর"] == 50000.0
    assert parsed["variables"]["খরচ"] == 600.0


def test_parse_free_input_with_percentage():
    sentence = "দুই লাখ বিশ হাজার মূল্য, সাড়ে সাত পার্সেন্ট, দুইশ টাকা স্ট্যাম্প বাদ"
    parsed = parse_voice_input(sentence)

    assert parsed["variables"]["মূল্য"] == 220000.0
    assert parsed["variables"]["শতকরা"] == 7.5
    assert parsed["variables"]["স্ট্যাম্প"] == 200.0


def test_calculate_with_saf_kabla_profile():
    profile = {
        "profile_name": "সাফ কবলা শহর ভূমি",
        "variables": ["মূল্য", "স্ট্যাম্প", "রেজিফিস", "উৎসকর", "খরচ"],
        "rules": [
            {"item": "মূল্য এর ৫.৫%", "formula": "মূল্য * 0.055", "operation": "ADD"},
            {"item": "স্ট্যাম্প বাদ", "formula": "স্ট্যাম্প", "operation": "SUB"},
            {"item": "রেজিফিস", "formula": "রেজিফিস", "operation": "ADD"},
            {"item": "উৎসকর", "formula": "উৎসকর", "operation": "ADD"},
            {"item": "খরচ", "formula": "খরচ", "operation": "ADD"},
        ],
    }
    voice_text = "মূল্য পাঁচ লাখ, স্ট্যাম্প একশো, রেজিফিস তিনশ আটাশি, উৎসকর পঞ্চাশ হাজার টাকা, খরচ ছয়শ টাকা"
    parsed = parse_voice_input(voice_text)
    result = calculate_with_profile(parsed, profile)

    assert result["total"] == 78388.0
    assert len(result["breakdown"]) == 5
