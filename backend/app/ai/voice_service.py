"""Modular Voice & Audio Transcription Provider with Honest Fallback."""

from __future__ import annotations

import io
import wave
from dataclasses import dataclass
from typing import Optional


@dataclass
class AudioInspectionResult:
    audio_format: str
    size_bytes: int
    duration_seconds: Optional[float]
    transcription_available: bool
    provider_name: str
    transcript: str
    notice: str


def inspect_and_transcribe_audio(
    data: bytes,
    audio_format: str,
    manual_or_browser_transcript: Optional[str] = None,
) -> AudioInspectionResult:
    """
    Inspect validated audio bytes and use provided transcript or optional local STT if configured.
    Never pretends transcription succeeded if no speech provider is available.
    """
    duration: Optional[float] = None
    if audio_format == "WAV":
        try:
            with wave.open(io.BytesIO(data), "rb") as wf:
                frames = wf.getnframes()
                rate = wf.getframerate()
                if rate > 0:
                    duration = round(frames / float(rate), 2)
        except Exception:
            duration = None

    cleaned_transcript = (manual_or_browser_transcript or "").strip()
    if cleaned_transcript:
        return AudioInspectionResult(
            audio_format=audio_format,
            size_bytes=len(data),
            duration_seconds=duration,
            transcription_available=True,
            provider_name="client_or_manual_transcript",
            transcript=cleaned_transcript,
            notice="Transcript received and analyzed through ScamSense Fraud Intelligence Engine.",
        )

    # No offline server-side Whisper/Vosk model bundled by default to keep installation lightweight
    return AudioInspectionResult(
        audio_format=audio_format,
        size_bytes=len(data),
        duration_seconds=duration,
        transcription_available=False,
        provider_name="unavailable",
        transcript="",
        notice=(
            "Automatic server-side speech-to-text is not configured in this offline environment. "
            "Please use your browser's speech recognition (if supported) or type/paste the spoken message in the transcript box to analyze it."
        ),
    )

