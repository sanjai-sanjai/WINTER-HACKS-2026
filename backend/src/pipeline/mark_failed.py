import json

from common import deps

GENERIC = "Something went wrong while writing the recipe. Please try again."


def friendly_error(error, cause):
    msg = ""
    try:
        msg = json.loads(cause).get("errorMessage", "")
    except (TypeError, ValueError, AttributeError):
        msg = str(cause or "")
    if error == "VideoTooLong":
        return msg or "Video is longer than 12 minutes — please trim and try again"
    if error == "NoCookingSeen":
        return "Annapurna couldn't see any cooking in this video. Keep the camera on the pan and stove while she cooks, then record again."
    if "Transcri" in str(cause) or "Transcri" in str(error):
        return "Annapurna couldn't hear the recording clearly. Record again closer to the stove, with less background noise."
    return GENERIC


def handler(event, _ctx):
    err = event.get("error") or {}
    deps.store().update(event["recipeId"], status="FAILED", error=friendly_error(err.get("Error", ""), err.get("Cause", "")))
    return {"recipeId": event["recipeId"], "status": "FAILED"}
