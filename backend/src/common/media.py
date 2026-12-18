from common import deps


class Media:
    def __init__(self, bucket):
        self.bucket = bucket

    def presign_put(self, key, content_type, expires=3600):
        return deps.s3().generate_presigned_url(
            "put_object", Params={"Bucket": self.bucket, "Key": key, "ContentType": content_type}, ExpiresIn=expires
        )

    def presign_get(self, key, expires=86400):
        if not key:
            return ""
        return deps.s3().generate_presigned_url("get_object", Params={"Bucket": self.bucket, "Key": key}, ExpiresIn=expires)

    def get_bytes(self, key):
        return deps.s3().get_object(Bucket=self.bucket, Key=key)["Body"].read()

    def put_bytes(self, key, data, content_type):
        deps.s3().put_object(Bucket=self.bucket, Key=key, Body=data, ContentType=content_type)
