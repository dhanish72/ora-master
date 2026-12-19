"""Object-storage configuration, kept out of settings so it can be tested.

This module must not import models or anything that touches the app registry:
settings imports it while Django is still starting up.
"""
from botocore.config import Config


def zata_storage(get) -> dict:
    """Build the STORAGES entry for Zata, Zata being S3-compatible.

    `get` is python-decouple's ``config``, passed in so the caller owns where
    the values come from and a test can supply its own.

    The security-relevant choices are deliberate:

    * no ACL header — the object inherits the bucket's private default, and
      several S3-compatible providers reject an explicit ACL outright;
    * signed URLs with a short expiry rather than public objects, so a link
      only works for a caller the API has already authorised, and not for
      long;
    * no overwrite, so two uploads that land on the same name both survive
      instead of one silently replacing a client's document.
    """
    return {
        "BACKEND": "storages.backends.s3.S3Storage",
        "OPTIONS": {
            "bucket_name": get("ZATA_BUCKET"),
            "endpoint_url": get("ZATA_ENDPOINT_URL", default="https://idr01.zata.ai"),
            "region_name": get("ZATA_REGION", default="idr01"),
            "access_key": get("ZATA_ACCESS_KEY_ID"),
            "secret_key": get("ZATA_SECRET_ACCESS_KEY"),
            "client_config": zata_client_config(),
            "default_acl": None,
            "querystring_auth": True,
            "querystring_expire": get("ZATA_URL_EXPIRY_SECONDS", default=300, cast=int),
            "file_overwrite": False,
            # Optional key prefix inside the bucket, e.g. prod or staging.
            "location": get("ZATA_PREFIX", default=""),
        },
    }


def zata_client_config() -> Config:
    """The botocore settings Zata needs.

    django-storages builds its own Config from ``addressing_style`` and
    ``signature_version`` *unless* ``client_config`` is given, in which case
    it uses this object and ignores those two options — so they are set here
    rather than alongside the others, and must not be duplicated there.

    ``request_checksum_calculation`` is the one that is not obvious. From
    boto3 1.36 the default is "when_supported", which sends an upload as an
    aws-chunked stream with a trailing checksum. Zata rejects that with
    ``XAmzContentSHA256Mismatch``: every PUT fails while every other
    operation succeeds, so it reads like a broken bucket rather than a
    client setting. "when_required" sends the plain body that Zata expects.
    Response checksums are left at the default, so downloads are still
    verified.
    """
    return Config(
        signature_version="s3v4",
        # Zata's own S3 guides use path-style addressing.
        s3={"addressing_style": "path"},
        request_checksum_calculation="when_required",
    )
