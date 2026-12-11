import os
from dotenv import load_dotenv
load_dotenv("/tmp/dapur-fiku-review/ai/.env")
from src.genai.gemini import GeminiClient
key = os.environ.get("GEMINI_API_KEY","").strip()
candidates = ["gemini-3.8-flash","gemini-2.5-flash","gemini-flash-latest","gemini-flash-lite-latest","gemini-3.5-flash","gemini-3.6-flash"]
for m in candidates:
    try:
        c = GeminiClient(key, model=m)
        out = c.generate("Jawab singkat.", [{"role":"user","parts":[{"text":"halo, balas 'OK' saja"}]}], max_output_tokens=256)
        print("SUCCESS", m, out[:50]); break
    except Exception as e:
        print("FAIL", m, getattr(e,"reason",type(e).__name__), getattr(e,"detail","")[:80])
