import json
import os
import urllib.request


def handler(event, _context):
    for record in event["Records"]:
        raw = record["Sns"]["Message"]
        try:
            alarm = json.loads(raw)
            text = (
                f":rotating_light: *[{os.environ['ENVIRONMENT']}] {alarm['AlarmName']}* is {alarm['NewStateValue']}\n"
                f"{alarm.get('NewStateReason', '')}"
            )
        except (ValueError, KeyError):
            text = f"[{os.environ['ENVIRONMENT']}] {record['Sns'].get('Subject', '')}\n{raw}"
        req = urllib.request.Request(
            os.environ["SLACK_WEBHOOK_URL"],
            data=json.dumps({"text": text}).encode(),
            headers={"Content-Type": "application/json"},
        )
        urllib.request.urlopen(req, timeout=5)
