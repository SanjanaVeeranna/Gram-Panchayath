import mimetypes

from fastapi import HTTPException, UploadFile

from .config import get_settings
from .supabase_client import get_admin_client

_EXT = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif"}


async def read_image(file: UploadFile | None, *, label: str = "photograph") -> tuple[bytes, str]:
    """Validates an uploaded image; returns (bytes, content_type)."""
    if file is None or not file.filename:
        raise HTTPException(status_code=422, detail=f"Please upload a {label}.")
    ctype = (file.content_type or "").lower()
    if not ctype.startswith("image/"):
        raise HTTPException(status_code=422, detail="Please select a valid image file.")
    max_bytes = get_settings().max_image_bytes
    data = await file.read(max_bytes + 1)
    if len(data) > max_bytes:
        raise HTTPException(status_code=413, detail="Image must be 3 MB or smaller.")
    if not data:
        raise HTTPException(status_code=422, detail="The uploaded image is empty.")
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
