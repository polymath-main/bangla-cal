def calculate_with_profile(parsed_data: dict, profile: dict) -> dict:
    vars_map = parsed_data["variables"]
    breakdown = []
    total = 0.0

    for rule in profile["rules"]:
        item_name = rule["item"]
        formula = rule["formula"]
        op = rule["operation"]

        expr = formula
        missing_var = False
        for var_name in profile["variables"]:
            if var_name in expr:
                if var_name in vars_map:
                    expr = expr.replace(var_name, str(vars_map[var_name]))
                else:
                    missing_var = True

        if missing_var:
            continue

        value = eval(expr, {"__builtins__": {}}, {})
        if op == "SUB":
            total -= value
            sign = "-"
        else:
            total += value
            sign = "+"

        breakdown.append({
            "item": item_name,
            "formula": formula,
            "amount": round(value, 2),
            "sign": sign,
        })

    return {
        "profile_name": profile["profile_name"],
        "breakdown": breakdown,
        "total": round(total, 2),
    }
