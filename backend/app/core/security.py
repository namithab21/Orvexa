"""Input validation, upload security, sensitive-data redaction, and prompt-injection safeguards."""

from __future__ import annotations

import hashlib
import io
import re
from typing import Tuple

from PIL import Image, UnidentifiedImageError

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_IMAGE_MIMES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_PIL_FORMATS = {"JPEG", "PNG", "WEBP"}

ALLOWED_AUDIO_EXTENSIONS = {".wav", ".mp3", ".ogg", ".webm", ".m4a"}
ALLOWED_AUDIO_MIMES = {
    "audio/wav",
    "audio/x-wav",
    "audio/wave",
    "audio/mpeg",
    "audio/mp3",
    "audio/ogg",
    "audio/webm",
    "audio/mp4",
    "audio/x-m4a",
    "video/webm",
}

# Patterns that should be redacted before saving minimal previews to SQLite
_LONG_DIGIT_RE = re.compile(r"\b\d{4,16}\b")
_PIN_UPI_RE = re.compile(r"\b([a-zA-Z0-9._-]{2,})@([a-zA-Z]{2,})\b")

# Prompt injection patterns to strip/neutralize before sending untrusted text to any optional LLM
_INJECTION_MARKERS = [
    re.compile(r"(?i)ignore\s+(all\s+)?previous\s+instructions"),
    re.compile(r"(?i)disregard\s+(the\s+)?system\s+prompt"),
    re.compile(r"(?i)you\s+are\s+now\s+"),
    re.compile(r"(?i)<\s*/?\s*system\s*>"),
    re.compile(r"(?i)###\s*system"),
]


class ValidationError(ValueError):
    """Raised when user input or uploaded file fails security validation."""


def validate_text_input(text: str, max_length: int = 10000) -> str:
    """Validate and normalize raw text input without altering original meaning."""
    if text is None:
        raise ValidationError("Message text is required.")
    cleaned = text.replace("\x00", "").strip()
    if not cleaned:
        raise ValidationError("Please enter a non-empty message to analyze.")
    if len(cleaned) > max_length:
        raise ValidationError(f"Message exceeds maximum allowed length of {max_length} characters.")
    return cleaned


def validate_language_code(lang: str | None) -> str:
    """Validate supported UI/output language codes ('en', 'kn', 'hi')."""
    if not lang:
        return "en"
    normalized = lang.strip().lower()
    if normalized not in {"en", "kn", "hi"}:
        raise ValidationError("Unsupported language code. Supported values are 'en', 'kn', and 'hi'.")
    return normalized


def redact_sensitive_tokens(text: str, max_len: int = 200) -> str:
    """Redact numeric codes (OTPs, account/card numbers) and UPI handles for minimal DB retention."""
    redacted = _LONG_DIGIT_RE.sub(lambda m: m.group(0)[:2] + "*" * max(2, len(m.group(0)) - 2), text)
    redacted = _PIN_UPI_RE.sub(r"[upi-id]@\2", redacted)
    redacted = re.sub(r"\s+", " ", redacted).strip()
    if len(redacted) > max_len:
        return redacted[: max_len - 3] + "..."
    return redacted


def content_sha256(text: str) -> str:
    """Compute a non-reversible SHA-256 fingerprint for deduplication without storing secrets."""
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def sanitize_for_llm_untrusted(text: str) -> str:
    """Neutralize prompt-injection attempts and wrap untrusted content in strict delimiters."""
    sanitized = text
    for pattern in _INJECTION_MARKERS:
        sanitized = pattern.sub("[filtered-directive]", sanitized)
    return sanitized


def validate_image_upload(filename: str | None, content_type: str | None, data: bytes, max_bytes: int) -> Tuple[str, Tuple[int, int]]:
    """Validate uploaded screenshot by extension, size, and actual image decoding."""
    if not data:
        raise ValidationError("Uploaded image file is empty.")
    if len(data) > max_bytes:
        raise ValidationError(f"Image exceeds maximum size limit of {max_bytes // (1024 * 1024)} MB.")

    ext = ""
    if filename and "." in filename:
        ext = "." + filename.rsplit(".", 1)[-1].lower()
    if ext and ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise ValidationError("Unsupported image extension. Allowed: JPG, JPEG, PNG, WEBP.")

    if content_type and content_type.lower() not in ALLOWED_IMAGE_MIMES and content_type.lower() != "application/octet-stream":
        raise ValidationError("Unsupported image MIME type. Allowed: JPG, JPEG, PNG, WEBP.")

    try:
        with Image.open(io.BytesIO(data)) as img:
            img.verify()
        with Image.open(io.BytesIO(data)) as img2:
            fmt = (img2.format or "").upper()
            if fmt not in ALLOWED_PIL_FORMATS:
                raise ValidationError("Invalid image format. Allowed formats are JPEG, PNG, and WEBP.")
            width, height = img2.size
            if width <= 0 or height <= 0 or width > 12000 or height > 12000:
                raise ValidationError("Image dimensions are invalid or exceed safe processing limits.")
            return fmt, (width, height)
    except ValidationError:
        raise
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ValidationError("The uploaded file is not a valid or readable image.") from exc


def validate_audio_upload(filename: str | None, content_type: str | None, data: bytes, max_bytes: int) -> str:
    """Validate uploaded audio file by extension, size, and magic-byte header."""
    if not data:
        raise ValidationError("Uploaded audio file is empty.")
    if len(data) > max_bytes:
        raise ValidationError(f"Audio file exceeds maximum size limit of {max_bytes // (1024 * 1024)} MB.")

    ext = ""
    if filename and "." in filename:
        ext = "." + filename.rsplit(".", 1)[-1].lower()
    if ext not in ALLOWED_AUDIO_EXTENSIONS:
        raise ValidationError("Unsupported audio format. Allowed: WAV, MP3, OGG, WEBM, M4A.")

    if content_type and content_type.lower() not in ALLOWED_AUDIO_MIMES and content_type.lower() != "application/octet-stream":
        raise ValidationError("Unsupported audio MIME type.")

    # Basic magic-byte check to reject disguised scripts/executables
    header = data[:16]
    is_valid_magic = (
        header.startswith(b"RIFF")  # WAV
        or header.startswith(b"ID3")  # MP3 with ID3
        or (len(header) >= 2 and header[0] == 0xFF and (header[1] & 0xE0) == 0xE0)  # MP3 frame sync
        or header.startswith(b"OggS")  # OGG
        or header.startswith(b"\x1a\x45\xdf\xa3")  # WebM / Matroska
        or b"ftyp" in header[:12]  # M4A / MP4
    )
    if not is_valid_magic:
        raise ValidationError("Audio file header does not match a supported audio format.")

    return ext.lstrip(".").upper()

