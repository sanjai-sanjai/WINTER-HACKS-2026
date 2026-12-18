"""Lazily-created AWS dependencies. Tests monkeypatch these functions."""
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


def translate():
    return _client("translate")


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
    return _client("transcribe")
