EN_TO_BN = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")


def to_bn_digits(value: float | int | str) -> str:
    return str(value).translate(EN_TO_BN)


def format_memo(result: dict) -> str:
    lines = [f"=== প্রোফাইল: {result['profile_name']} ==="]
    for row in result["breakdown"]:
        amt = f"{row['amount']:,.2f}"
        lines.append(f"  {row['sign']} {row['item']}: {to_bn_digits(amt)} টাকা")
    lines.append("--------------------------------------")
    lines.append(f"  সর্বমোট: {to_bn_digits(f\"{result['total']:,.2f}\")} টাকা")
    return "\n".join(lines)
