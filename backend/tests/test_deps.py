from common import deps


def test_s3_presigned_urls_use_regional_endpoint(monkeypatch):
    monkeypatch.setenv("AWS_REGION", "ap-south-1")
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "x")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "y")
    deps._client.cache_clear()
    deps.s3.cache_clear()
    url = deps.s3().generate_presigned_url("put_object", Params={"Bucket": "andaaz-media", "Key": "k"}, ExpiresIn=60)
    assert url.startswith("https://andaaz-media.s3.ap-south-1.amazonaws.com/k?")
    assert "X-Amz-Algorithm=AWS4-HMAC-SHA256" in url
