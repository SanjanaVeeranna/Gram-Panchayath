import mimetypes

from fastapi import HTTPException, UploadFile

from .config import get_settings
from .supabase_client import get_admin_client

_EXT = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif"}


async def read_image(file: UploadFile | None) -> tuple[bytes, str] | None:
    """Validates an optional uploaded image; returns (bytes, content_type), or None if no photo was sent.
    There is deliberately no size limit here."""
    if file is None or not file.filename:
        return None
    ctype = (file.content_type or "").lower()
    if not ctype.startswith("image/"):
        raise HTTPException(status_code=422, detail="Please select a valid image file.")
    data = await file.read()
    if not data:
        return None
    return data, ctype


def upload_image(path: str, data: bytes, content_type: str) -> str:
    """Uploads to the public bucket and returns its public URL."""
    bucket = get_admin_client().storage.from_(get_settings().storage_bucket)
    try:
        bucket.upload(path, data, {"content-type": content_type, "upsert": "true"})
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=502, detail="Could not store the image. Please try again.") from exc
    return bucket.get_public_url(path)


def ext_for(content_type: str) -> str:
    return _EXT.get(content_type) or (mimetypes.guess_extension(content_type) or ".img").lstrip(".")


def delete_folder(prefix: str) -> None:
    """Best-effort removal of every file under a folder."""
    try:
        bucket = get_admin_client().storage.from_(get_settings().storage_bucket)
        files = bucket.list(prefix)
        if files:
            bucket.remove([f"{prefix}/{f['name']}" for f in files])
    except Exception:  # noqa: BLE001
        pass
