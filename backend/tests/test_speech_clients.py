import datetime as dt
import json

import pytest

from common import deps
from pipeline import transcribe


class FakeSts:
    def __init__(self):
        self.calls = []

    def assume_role(self, **kw):
        self.calls.append(kw)
        return {"Credentials": {"AccessKeyId": f"AK{len(self.calls)}", "SecretAccessKey": "S", "SessionToken": "T",
                                "Expiration": dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=1)}}


@pytest.fixture
def sts(monkeypatch):
    fake = FakeSts()
    made = []
    monkeypatch.setattr(deps, "_sts", lambda: fake)
    monkeypatch.setattr(deps.boto3, "client", lambda name, **kw: made.append((name, kw)) or (name, kw.get("aws_access_key_id")))
    deps._speech_cache.clear()
    return fake, made


def test_speech_client_assumes_role_in_other_account(sts, monkeypatch):
    fake, made = sts
    monkeypatch.setenv("SPEECH_ROLE_ARN", "arn:aws:iam::111:role/andaaz-speech")
    assert deps.transcribe() == ("transcribe", "AK1")
    assert deps.translate() == ("translate", "AK1")
    assert len(fake.calls) == 1 and fake.calls[0]["RoleArn"] == "arn:aws:iam::111:role/andaaz-speech"
    assert made[0][1]["region_name"] == "ap-south-1" and made[0][1]["aws_session_token"] == "T"


def test_speech_client_refreshes_before_expiry(sts, monkeypatch):
    fake, _ = sts
    monkeypatch.setenv("SPEECH_ROLE_ARN", "arn:aws:iam::111:role/andaaz-speech")
    deps.transcribe()
    deps._speech_cache["expires"] = dt.datetime.now(dt.timezone.utc) + dt.timedelta(minutes=2)
    assert deps.transcribe() == ("transcribe", "AK2")


def test_speech_client_without_role_uses_own_account(sts, monkeypatch):
    fake, _ = sts
    monkeypatch.delenv("SPEECH_ROLE_ARN", raising=False)
    assert deps.transcribe() == ("transcribe", None)
    assert fake.calls == []


class FakeTranscribe:
    def __init__(self, status="COMPLETED"):
        self.started, self.status = [], status

    def start_transcription_job(self, **kw):
        self.started.append(kw)

    def get_transcription_job(self, **kw):
        job = {"TranscriptionJobStatus": self.status}
        if self.status == "COMPLETED":
            job["Transcript"] = {"TranscriptFileUri": "https://s3.example/t.json?sig=1"}
        return {"TranscriptionJob": job}


def test_start_uses_transcribe_managed_output(fakes, monkeypatch):
    store, _, _ = fakes
    from common.models import new_recipe
    store.create(new_recipe("r1", "H", "K", "Nani", "video/webm", "t"))
    ft = FakeTranscribe()
    monkeypatch.setattr(deps, "transcribe", lambda: ft)
    monkeypatch.setenv("BUCKET_NAME", "bkt")
    out = transcribe.start({"recipeId": "r1", "videoKey": "videos/r1", "videoMime": "video/webm"}, None)
    kw = ft.started[0]
    assert "OutputBucketName" not in kw
    assert kw["Media"] == {"MediaFileUri": "s3://bkt/videos/r1"} and kw["LanguageCode"] == "hi-IN" and kw["MediaFormat"] == "webm"
    assert out["jobName"] == kw["TranscriptionJobName"]


def test_status_returns_transcript_uri_when_done(monkeypatch):
    monkeypatch.setattr(deps, "transcribe", lambda: FakeTranscribe("COMPLETED"))
    out = transcribe.status({"recipeId": "r1", "jobName": "j"}, None)
    assert out["status"] == "COMPLETED" and out["transcriptUri"] == "https://s3.example/t.json?sig=1"
    monkeypatch.setattr(deps, "transcribe", lambda: FakeTranscribe("IN_PROGRESS"))
    assert "transcriptUri" not in transcribe.status({"jobName": "j"}, None)


def test_collect_downloads_transcript_from_uri(monkeypatch):
    data = {"results": {"items": [{"type": "pronunciation", "start_time": "1.0", "end_time": "1.5", "alternatives": [{"content": "ghee"}]}]}}
    monkeypatch.setattr(transcribe, "_fetch_json", lambda uri: data if uri == "https://s3.example/t.json?sig=1" else None)
    assert transcribe.collect({"transcriptUri": "https://s3.example/t.json?sig=1"}, None) == {"segments": [{"startSec": 1.0, "endSec": 1.5, "text": "ghee"}]}
