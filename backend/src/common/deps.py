"""Lazily-created AWS dependencies. Tests monkeypatch these functions."""
import datetime as dt
import os
from functools import lru_cache

import boto3
from botocore.config import Config


@lru_cache(maxsize=None)
def _client(name, region=None):
    return boto3.client(name, region_name=region or os.environ.get("AWS_REGION", "ap-south-1"))


def store():
    from common.store import RecipeStore

    return RecipeStore(os.environ["TABLE_NAME"])


def media():
    from common.media import Media

    return Media(os.environ["BUCKET_NAME"])


def sfn():
    return _client("stepfunctions")


def bedrock():
    return _client("bedrock-runtime", os.environ.get("BEDROCK_REGION"))


def polly():
    return _client("polly")


# ---- Speech services (Transcribe, Translate) can live in another AWS account ----
# When SPEECH_ROLE_ARN is set, we assume that role and call Transcribe/Translate there.
_speech_cache = {}
_REFRESH_BEFORE = dt.timedelta(minutes=10)


def _sts():
    return _client("sts")


def _speech_credentials():
    role = os.environ.get("SPEECH_ROLE_ARN")
    if not role:
        return None
    now = dt.datetime.now(dt.timezone.utc)
    if _speech_cache.get("role") != role or _speech_cache.get("expires", now) - now < _REFRESH_BEFORE:
        c = _sts().assume_role(RoleArn=role, RoleSessionName="andaaz-speech", DurationSeconds=3600)["Credentials"]
        _speech_cache.clear()
        _speech_cache.update(role=role, expires=c["Expiration"], clients={},
                             creds={"aws_access_key_id": c["AccessKeyId"], "aws_secret_access_key": c["SecretAccessKey"], "aws_session_token": c["SessionToken"]})
    return _speech_cache


def _speech_client(name):
    cache = _speech_credentials()
    region = os.environ.get("AWS_REGION", "ap-south-1")
    if cache is None:
        return boto3.client(name, region_name=region)
    if name not in cache["clients"]:
        cache["clients"][name] = boto3.client(name, region_name=region, **cache["creds"])
    return cache["clients"][name]


def translate():
    return _speech_client("translate")


@lru_cache(maxsize=None)
def s3():
    # Regional endpoint + SigV4: a new bucket outside us-east-1 redirects global-endpoint uploads, which breaks browser PUTs.
    region = os.environ.get("AWS_REGION", "ap-south-1")
    return boto3.client(
        "s3",
        region_name=region,
        config=Config(signature_version="s3v4", s3={"addressing_style": "virtual"}),
    )


def transcribe():
    return _speech_client("transcribe")
