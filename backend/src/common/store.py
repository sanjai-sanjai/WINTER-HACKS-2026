import json
from decimal import Decimal

import boto3


def _to_ddb(obj):
    return json.loads(json.dumps(obj), parse_float=Decimal)


def _from_ddb(obj):
    if isinstance(obj, list):
        return [_from_ddb(x) for x in obj]
    if isinstance(obj, dict):
        return {k: _from_ddb(v) for k, v in obj.items()}
    if isinstance(obj, Decimal):
        return int(obj) if obj == obj.to_integral_value() else float(obj)
    return obj


class RecipeStore:
    def __init__(self, table_name):
        self.table = boto3.resource("dynamodb").Table(table_name)

    def create(self, item):
        self.table.put_item(Item=_to_ddb(item))

    def get(self, rid):
        it = self.table.get_item(Key={"id": rid}).get("Item")
        return _from_ddb(it) if it else None

    def list(self):
        items, kw = [], {}
        while True:
            page = self.table.scan(**kw)
            items += page.get("Items", [])
            if "LastEvaluatedKey" not in page:
                break
            kw["ExclusiveStartKey"] = page["LastEvaluatedKey"]
        return sorted((_from_ddb(i) for i in items), key=lambda i: i["createdAt"], reverse=True)

    def update(self, rid, **fields):
        if not fields:
            return
        names = {f"#k{i}": k for i, k in enumerate(fields)}
        values = {f":v{i}": v for i, v in enumerate(_to_ddb(list(fields.values())))}
        expr = "SET " + ", ".join(f"#k{i} = :v{i}" for i in range(len(fields)))
        self.table.update_item(Key={"id": rid}, UpdateExpression=expr, ExpressionAttributeNames=names, ExpressionAttributeValues=values)

    def put_translation(self, rid, lang, version, data):
        self.table.update_item(
            Key={"id": rid},
            UpdateExpression="SET #t.#l = :v",
            ExpressionAttributeNames={"#t": "translations", "#l": lang},
            ExpressionAttributeValues={":v": _to_ddb({"version": version, "data": data})},
        )

    def get_translation(self, rid, lang):
        it = self.get(rid) or {}
        return it.get("translations", {}).get(lang)
