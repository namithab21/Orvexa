"""Tests for REST API Endpoints, Upload Security, Voice Fallback, Assistant Workflows, and Persistence."""

from __future__ import annotations

import io
import wave

from PIL import Image


def _make_png_bytes() -> bytes:
    buf = io.BytesIO()
    img = Image.new("RGB", (120, 40), color=(20, 30, 40))
    img.save(buf, format="PNG")
    return buf.getvalue()


def _make_wav_bytes() -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(16000)
        wf.writeframes(b"\x00\x00" * 1600)
    return buf.getvalue()


def test_health_languages_and_preferences(test_client):
    health = test_client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["database_connected"] is True

    langs = test_client.get("/api/languages")
    assert langs.status_code == 200
    codes = {item["code"] for item in langs.json()}
    assert codes == {"en", "kn", "hi"}

    upd = test_client.post(
        "/api/preferences",
        json={"preferred_language": "kn", "voice_enabled": True, "theme": "dark"},
    )
    assert upd.status_code == 200
    assert upd.json()["preferred_language"] == "kn"


def test_empty_input_and_invalid_api_requests(test_client):
    resp = test_client.post("/api/analyze/text", json={"text": "   ", "output_language": "en"})
    assert resp.status_code == 400

    bad_lang = test_client.post("/api/analyze/text", json={"text": "Hello", "output_language": "fr"})
    assert bad_lang.status_code == 422

    missing = test_client.get("/api/analysis/nonexistent-id-123")
    assert missing.status_code == 404


def test_invalid_image_and_audio_uploads(test_client):
    bad_img = test_client.post(
        "/api/analyze/image",
        files={"file": ("malware.exe", b"MZ\x90\x00not-an-image", "application/octet-stream")},
        data={"extracted_text": "test"},
    )
    assert bad_img.status_code == 400

    corrupt_png = test_client.post(
        "/api/analyze/image",
        files={"file": ("fake.png", b"not-a-valid-png", "image/png")},
        data={"extracted_text": "test"},
    )
    assert corrupt_png.status_code == 400

    bad_audio = test_client.post(
        "/api/analyze/audio",
        files={"file": ("script.mp3", b"#!/bin/bash\nrm -rf /", "audio/mpeg")},
    )
    assert bad_audio.status_code == 400


def test_valid_image_and_audio_voice_fallback_flow(test_client):
    png_bytes = _make_png_bytes()
    img_resp = test_client.post(
        "/api/analyze/image",
        files={"file": ("screenshot.png", png_bytes, "image/png")},
        data={
            "extracted_text": "Your HDFC KYC is expired. Click http://bit.ly/hdfc-fix and enter OTP now.",
            "output_language": "en",
        },
    )
    assert img_resp.status_code == 200
    data = img_resp.json()
    assert data["input_mode"] == "image"
    assert data["image_format"] == "PNG"
    assert data["risk_level"] in {"HIGH RISK", "CRITICAL"}

    wav_bytes = _make_wav_bytes()
    # Without transcript -> honest voice fallback
    audio_no_tx = test_client.post(
        "/api/analyze/audio",
        files={"file": ("call.wav", wav_bytes, "audio/wav")},
        data={"output_language": "en"},
    )
    assert audio_no_tx.status_code == 200
    assert audio_no_tx.json()["transcription_available"] is False
    assert audio_no_tx.json()["analysis"] is None

    # With manual/browser transcript -> full analysis
    audio_with_tx = test_client.post(
        "/api/analyze/audio",
        files={"file": ("call.wav", wav_bytes, "audio/wav")},
        data={
            "transcript": "I am calling from RBI cyber cell, share your OTP or we will arrest you today.",
            "output_language": "en",
        },
    )
    assert audio_with_tx.status_code == 200
    assert audio_with_tx.json()["transcription_available"] is True
    assert audio_with_tx.json()["analysis"]["risk_level"] in {"HIGH RISK", "CRITICAL"}


def test_history_persistence_privacy_and_dashboard_real_stats(test_client):
    # Empty dashboard check — zero fabricated numbers
    empty_stats = test_client.get("/api/dashboard/stats").json()
    assert empty_stats["total_analyses"] == 0
    assert empty_stats["category_distribution"] == []

    # Run analysis with sensitive digits (should be redacted in stored preview)
    resp = test_client.post(
        "/api/analyze/text",
        json={
            "text": "URGENT: Share OTP 918273 to prevent your SBI account 445566778899 from being blocked today.",
            "output_language": "en",
        },
    )
    assert resp.status_code == 200
    aid = resp.json()["analysis_id"]

    history = test_client.get("/api/analysis/history").json()
    assert len(history) == 1
    assert "918273" not in history[0]["message_preview"]
    assert "445566778899" not in history[0]["message_preview"]

    stats = test_client.get("/api/dashboard/stats").json()
    assert stats["total_analyses"] == 1
    assert stats["high_or_critical_count"] == 1

    fb = test_client.post(f"/api/analysis/{aid}/feedback", json={"feedback": "helpful"})
    assert fb.status_code == 200
    assert fb.json()["user_feedback"] == "helpful"

    deleted = test_client.delete(f"/api/analysis/{aid}")
    assert deleted.status_code == 200
    assert test_client.get("/api/analysis/history").json() == []


def test_assistant_multi_turn_context_and_emergency_workflows(test_client):
    # Turn 1: received suspicious message
    t1 = test_client.post(
        "/api/assistant/chat",
        json={
            "message": "I received a message saying my bank account will be blocked.",
            "language": "en",
        },
    )
    assert t1.status_code == 200
    s_id = t1.json()["session_id"]
    assert t1.json()["is_emergency"] is False

    # Turn 2: asking for OTP
    t2 = test_client.post(
        "/api/assistant/chat",
        json={
            "session_id": s_id,
            "message": "They are asking for my OTP. What should I do?",
            "language": "en",
        },
    )
    assert t2.status_code == 200
    assert t2.json()["detected_scenario"] == "otp_request"
    assert "do not share your otp" in t2.json()["reply"].lower()

    # Turn 3: already shared OTP -> emergency workflow
    t3 = test_client.post(
        "/api/assistant/chat",
        json={
            "session_id": s_id,
            "message": "I already shared it.",
            "language": "en",
        },
    )
    assert t3.status_code == 200
    assert t3.json()["detected_scenario"] == "shared_otp"
    assert t3.json()["is_emergency"] is True
    assert "1930" in t3.json()["reply"]
    assert len(t3.json()["history"]) == 6

    # Turn 4: Hindi financial loss emergency
    t4 = test_client.post(
        "/api/assistant/chat",
        json={
            "message": "मैंने पैसे भेज दिए हैं अब क्या करूं?",
            "language": "hi",
        },
    )
    assert t4.status_code == 200
    assert t4.json()["detected_scenario"] == "transferred_money"
    assert t4.json()["is_emergency"] is True
    assert "1930" in t4.json()["reply"]

    # Reset session
    rst = test_client.post("/api/assistant/reset", json={"session_id": s_id})
    assert rst.status_code == 200
    assert rst.json()["session_existed"] is True

