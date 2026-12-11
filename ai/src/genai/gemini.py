"""Klien minimal Gemini API (REST generateContent).

Semua kegagalan diubah menjadi GeminiError(reason) agar pemanggil bisa
fallback ke ringkasan template tanpa crash.
"""
from __future__ import annotations

import os
import time

import httpx

BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"
# flash-lite: jauh lebih cepat (< 8s) dan stabil untuk ringkasan; model berat
# (mis. 3.8-flash) kerap >6s sehingga memicu fallback template karena timeout.
DEFAULT_MODEL = "gemini-flash-lite-latest"
BLOCK_FINISH_REASONS = {"SAFETY", "BLOCKLIST", "PROHIBITED_CONTENT", "SPII", "RECITATION"}

# Backend memutus panggilan /summary setelah 10 detik (TIMEOUT_MS di
# backend/src/services/ai.service.ts). Waktu terburuk Gemini (connect + read)
# harus di bawah itu, agar service ini sempat membalas dengan ringkasan template
# alih-alih backend mengembalikan 504. Timeout httpx berlaku per fase, bukan total.
# Ringkasan model besar bisa >6s; beri ruang tipis tapi tetap batasi
# connect+read hingga 8.0s agar backend (10s) sempat fallback. Kelambatan
# transien ditangani retry (429/5xx), bukan dengan timeout yang terlalu longgar.
DEFAULT_TIMEOUT = httpx.Timeout(6.5, connect=1.5)


class GeminiError(Exception):
    """reason: timeout | quota_exceeded | api_error | blocked | empty_response | incomplete_response"""

    def __init__(self, reason: str, detail: str = ""):
        super().__init__(f"{reason}: {detail}" if detail else reason)
        self.reason = reason
        self.detail = detail


class GeminiClient:
    def __init__(self, api_key: str, model: str = DEFAULT_MODEL, timeout: httpx.Timeout = DEFAULT_TIMEOUT,
                 transport: httpx.BaseTransport | None = None):
        self.api_key = api_key
        self.model = model
        self.timeout = timeout
        self.transport = transport

    def generate(self, system_instruction: str, contents: list[dict], max_output_tokens: int = 2048) -> str:
        body = {
            "systemInstruction": {"parts": [{"text": system_instruction}]},
            "contents": contents,
            # maxOutputTokens termasuk token "thinking", jadi diberi ruang lebih.
            "generationConfig": {"maxOutputTokens": max_output_tokens},
        }
        try:
            with httpx.Client(transport=self.transport, timeout=self.timeout) as http:
                r = http.post(
                    f"{BASE_URL}/{self.model}:generateContent",
                    headers={"x-goog-api-key": self.api_key},
                    json=body,
                )
                # Retry satu kali untuk 429/5xx (sementara) agar ringkasan lebih
                # tahan terhadap kapasitas model yang sesekali penuh.
                if r.status_code in (429, 500, 502, 503, 504):
                    time.sleep(1.0)
                    r = http.post(
                        f"{BASE_URL}/{self.model}:generateContent",
                        headers={"x-goog-api-key": self.api_key},
                        json=body,
                    )
        except httpx.TimeoutException as e:
            raise GeminiError("timeout", type(e).__name__) from e
        except httpx.HTTPError as e:
            raise GeminiError("api_error", type(e).__name__) from e

        if r.status_code == 429:
            raise GeminiError("quota_exceeded", "HTTP 429")
        if r.status_code >= 400:
            raise GeminiError("api_error", f"HTTP {r.status_code}")
        try:
            data = r.json()
        except ValueError as e:
            raise GeminiError("api_error", "invalid JSON") from e

        block = (data.get("promptFeedback") or {}).get("blockReason")
        if block:
            raise GeminiError("blocked", block)
        candidates = data.get("candidates") or []
        if not candidates:
            raise GeminiError("empty_response")

        cand = candidates[0]
        finish = cand.get("finishReason")
        if finish in BLOCK_FINISH_REASONS:
            raise GeminiError("blocked", finish)
        parts = (cand.get("content") or {}).get("parts") or []
        text = "".join(p.get("text", "") for p in parts if not p.get("thought")).strip()
        if finish not in (None, "STOP"):
            raise GeminiError("incomplete_response", finish)
        if not text:
            raise GeminiError("empty_response")
        return text


def client_from_env() -> GeminiClient | None:
    """None bila GEMINI_API_KEY belum di-set (ringkasan akan memakai template)."""
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        return None
    return GeminiClient(key, os.environ.get("GEMINI_MODEL", "").strip() or DEFAULT_MODEL)
