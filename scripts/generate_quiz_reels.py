# -*- coding: utf-8 -*-
"""
Автоматический конвейер генерации вертикальных квиз-роликов (9:16, 1080x1920, 30fps)
для Instagram Reels, TikTok, YouTube Shorts и Telegram на базе «Му'аллим Сани».

Использование:
  python scripts/generate_quiz_reels.py
  python scripts/generate_quiz_reels.py --only Reel_01_Quiz_3_Levels

Как добавить новый ролик:
  Просто добавьте новый блок в scripts/quiz_reels_config.json и запустите скрипт.
  Все студийные арабские MP3 подтягиваются автоматически из public/audio/tts/!
"""
import argparse
import asyncio
import html
import json
import math
import os
import shutil
import struct
import subprocess
import sys
import unicodedata
import wave
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONFIG_PATH = os.path.join(ROOT, "scripts", "quiz_reels_config.json")
TTS_DIR = os.path.join(ROOT, "public", "audio", "tts")
OUT_DIR = os.path.join(ROOT, "promo", "reels")
CACHE_DIR = os.path.join(ROOT, "promo", "_reels_cache")

FFMPEG = shutil.which("ffmpeg") or r"C:\Program Files\ffmpeg\ffmpeg.exe"
FFPROBE = shutil.which("ffprobe") or r"C:\Program Files\ffmpeg\ffprobe.exe"
CHROME_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]

RU_VOICE = "ru-RU-DmitryNeural"
AR_VOICE = "ar-SA-HamedNeural"


def find_browser():
    for p in CHROME_CANDIDATES:
        if os.path.exists(p):
            return p
    raise RuntimeError("Не найден Chrome или Edge для рендера HTML-слайдов.")


def tts_key(text):
    s = unicodedata.normalize("NFC", text)
    for ch in "()=ـ\u0640":
        s = s.replace(ch, "")
    return " ".join(s.split()).strip()


def tts_id(text):
    h = 0x811c9dc5
    for ch in tts_key(text):
        h ^= ord(ch)
        h = (h * 16777619) & 0xffffffff
    return "%08x" % h


def probe_duration(path):
    cmd = [
        FFPROBE, "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        path
    ]
    out = subprocess.check_output(cmd, text=True).strip()
    return float(out)


async def synth_tts(text, out_path, voice=RU_VOICE, rate="+4%"):
    if os.path.exists(out_path) and os.path.getsize(out_path) > 500:
        return out_path
    for attempt in range(2):
        try:
            tmp = out_path + ".part"
            await asyncio.wait_for(
                edge_tts.Communicate(text, voice, rate=rate).save(tmp),
                timeout=12.0
            )
            if os.path.exists(tmp) and os.path.getsize(tmp) > 500:
                os.replace(tmp, out_path)
                return out_path
        except Exception as e:
            print(f"  [tts skip/retry {attempt+1}] {os.path.basename(out_path)}: {e}", flush=True)
            await asyncio.sleep(1.0)
    return None


async def get_arabic_audio(arabic_text, cache_dir):
    tid = tts_id(arabic_text)
    studio_path = os.path.join(TTS_DIR, f"{tid}.mp3")
    if os.path.exists(studio_path) and os.path.getsize(studio_path) > 500:
        return studio_path
    fallback = os.path.join(cache_dir, f"ar_{tid}.mp3")
    return await synth_tts(arabic_text, fallback, voice=AR_VOICE, rate="-20%")


def ensure_sfx_and_music(cache_dir):
    """Синтезирует чистые SFX (тик таймера, мягкий звоночек ответа) и спокойный музыкальный пэд."""
    sr = 44100
    tick_path = os.path.join(cache_dir, "sfx_tick.wav")
    chime_path = os.path.join(cache_dir, "sfx_chime.wav")
    pad_path = os.path.join(cache_dir, "bg_ambient.wav")

    # 1. Мягкий деревянный клик-тик таймера (0.12с)
    if not os.path.exists(tick_path):
        n = int(0.12 * sr)
        buf = bytearray()
        for i in range(n):
            t = i / sr
            env = math.exp(-t * 48.0)
            s = (math.sin(2 * math.pi * 880 * t) * 0.65 +
                 math.sin(2 * math.pi * 1760 * t) * 0.25) * env * 0.45
            v = max(-32767, min(32767, int(s * 32767)))
            buf += struct.pack("<hh", v, v)
        with wave.open(tick_path, "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(sr)
            wf.writeframes(buf)

    # 2. Тёплый аккордовый звоночек правильного ответа (0.65с)
    if not os.path.exists(chime_path):
        n = int(0.65 * sr)
        buf = bytearray()
        notes = [(523.25, 0.0), (659.25, 0.06), (783.99, 0.12), (1046.50, 0.18)]
        for i in range(n):
            t = i / sr
            val = 0.0
            for freq, start in notes:
                if t >= start:
                    dt = t - start
                    env = math.sin(min(1.0, dt / 0.012) * math.pi / 2) * math.exp(-dt * 6.2)
                    val += (math.sin(2 * math.pi * freq * dt) * 0.7 +
                            math.sin(2 * math.pi * freq * 2 * dt) * 0.15) * env
            v = max(-32767, min(32767, int(val * 0.22 * 32767)))
            buf += struct.pack("<hh", v, v)
        with wave.open(chime_path, "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(sr)
            wf.writeframes(buf)

    # 3. Тёплый эмбиент-пэд без резких ударных (45с)
    if not os.path.exists(pad_path):
        dur = 45.0
        n = int(dur * sr)
        chords = [
            [146.83, 220.00, 261.63, 329.63],
            [116.54, 174.61, 220.00, 293.66],
            [174.61, 220.00, 261.63, 329.63],
            [130.81, 196.00, 261.63, 293.66],
        ]
        clen = 4.5
        two_pi = 2.0 * math.pi
        buf = bytearray()
        for i in range(n):
            t = i / sr
            c_idx = int(t // clen) % len(chords)
            lt = t % clen
            env = math.sin(math.pi * min(1.0, lt / 0.9)) if lt < 0.9 else 1.0
            if lt > clen - 0.9:
                env *= math.sin(math.pi * max(0.0, (clen - lt) / 0.9))
            freqs = chords[c_idx]
            l_val = 0.0
            r_val = 0.0
            for idx, f in enumerate(freqs):
                det = 1.0 + (idx - 1.5) * 0.0014
                sh = 0.5 + 0.5 * math.sin(two_pi * 0.2 * t + idx)
                sl = math.sin(two_pi * f * t) * 0.65 + math.sin(two_pi * f * 2 * t) * (0.12 * sh)
                sr_v = math.sin(two_pi * f * det * t + 0.4) * 0.65 + math.sin(two_pi * f * 2 * det * t) * (0.12 * sh)
                w = 0.22 if idx == 0 else 0.16
                l_val += sl * w
                r_val += sr_v * w
            amp = 0.28 * env
            il = max(-32767, min(32767, int(l_val * amp * 32767)))
            ir = max(-32767, min(32767, int(r_val * amp * 32767)))
            buf += struct.pack("<hh", il, ir)
        with wave.open(pad_path, "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(sr)
            wf.writeframes(buf)

    return tick_path, chime_path, pad_path


BASE_CSS = """
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800;900&family=Scheherazade+New:wght@700&display=swap');
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body {
  width: 1080px;
  height: 1920px;
  overflow: hidden;
  font-family: 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif;
  color: #FFFFFF;
  background:
    radial-gradient(circle at 86% 14%, rgba(224, 194, 116, 0.28) 0%, transparent 42%),
    radial-gradient(circle at 12% 76%, rgba(23, 143, 111, 0.34) 0%, transparent 46%),
    radial-gradient(circle at 50% 96%, rgba(199, 149, 56, 0.18) 0%, transparent 40%),
    linear-gradient(155deg, #073B2E 0%, #062A22 48%, #070F16 100%);
}
.lattice {
  position: fixed;
  inset: 0;
  background-image: radial-gradient(circle, rgba(255,255,255,0.08) 1.5px, transparent 1.5px);
  background-size: 42px 42px;
  pointer-events: none;
}
.watermark {
  position: fixed;
  right: -30px;
  top: 120px;
  font-family: 'Scheherazade New', 'Traditional Arabic', serif;
  font-size: 320px;
  color: rgba(255,255,255,0.045);
  line-height: 1;
  direction: rtl;
  pointer-events: none;
}
/* Safe zone for Reels / TikTok / Shorts: top >= 260px, bottom >= 480px clear of UI buttons */
.safe-stage {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  padding: 250px 80px 440px 80px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 32px;
}
.pill {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 14px 34px;
  border-radius: 999px;
  font-size: 27px;
  font-weight: 800;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: #F5ECCF;
  background: rgba(212, 171, 82, 0.16);
  border: 2px solid rgba(224, 194, 116, 0.55);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
}
.domain-footer {
  position: fixed;
  left: 50%;
  bottom: 390px;
  transform: translateX(-50%);
  z-index: 3;
  padding: 12px 34px;
  border-radius: 999px;
  font-size: 28px;
  font-weight: 800;
  color: #F5ECCF;
  background: rgba(255, 255, 255, 0.08);
  border: 2px solid rgba(212, 171, 82, 0.45);
  letter-spacing: 0.02em;
}
.emblem {
  width: 156px;
  height: 156px;
  border-radius: 42px;
  background: linear-gradient(135deg, #178F6F, #0E5C48);
  border: 4px solid rgba(224, 194, 116, 0.85);
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.4), inset 0 2px 0 rgba(255,255,255,0.28);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Scheherazade New', 'Traditional Arabic', serif;
  font-size: 96px;
  font-weight: 700;
  color: #FFFFFF;
  line-height: 1;
}
.hook-title {
  font-size: 74px;
  font-weight: 900;
  line-height: 1.14;
  letter-spacing: -0.02em;
  text-shadow: 0 8px 30px rgba(0, 0, 0, 0.45);
  white-space: pre-line;
}
.hook-sub {
  font-size: 36px;
  font-weight: 600;
  color: #D6EFE3;
  line-height: 1.38;
  max-width: 840px;
  white-space: pre-line;
}
.preview-chips {
  display: flex;
  gap: 22px;
  margin-top: 16px;
  direction: rtl;
}
.preview-chip {
  min-width: 220px;
  padding: 20px 30px;
  border-radius: 30px;
  background: rgba(250, 248, 243, 0.96);
  color: #0B241E;
  font-family: 'Scheherazade New', 'Traditional Arabic', serif;
  font-size: 86px;
  font-weight: 700;
  line-height: 1.5;
  border: 3px solid rgba(224, 194, 116, 0.85);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.35);
}
.word-card {
  width: 100%;
  max-width: 900px;
  border-radius: 46px;
  background: #FAF8F3;
  color: #0F172A;
  padding: 54px 48px 48px 48px;
  border: 5px solid rgba(224, 194, 116, 0.85);
  box-shadow: 0 28px 68px rgba(0, 0, 0, 0.48), inset 0 2px 0 #FFFFFF;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 26px;
}
.word-card.revealed {
  border-color: #34D399;
  box-shadow: 0 0 0 8px rgba(52, 211, 153, 0.22), 0 28px 68px rgba(0, 0, 0, 0.48);
}
.arabic-hero {
  font-family: 'Scheherazade New', 'Traditional Arabic', serif;
  font-size: 196px;
  font-weight: 700;
  line-height: 1.55;
  color: #06231D;
  direction: rtl;
  padding: 0 18px;
}
.timer-row {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
}
.timer-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 112px;
  height: 112px;
  border-radius: 999px;
  background: linear-gradient(135deg, #E0C274, #C79538);
  color: #071F19;
  font-size: 62px;
  font-weight: 900;
  box-shadow: 0 10px 26px rgba(199, 149, 56, 0.42);
}
.timer-badge.urgent {
  background: linear-gradient(135deg, #FB7185, #E11D48);
  color: #FFFFFF;
  box-shadow: 0 10px 26px rgba(225, 29, 72, 0.42);
}
.timer-track {
  width: 100%;
  height: 20px;
  border-radius: 999px;
  background: #E7E2D6;
  overflow: hidden;
}
.timer-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #178F6F, #E0C274);
}
.timer-hint {
  font-size: 32px;
  font-weight: 800;
  color: #52534B;
}
.answer-pill {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  padding: 18px 46px;
  border-radius: 26px;
  background: linear-gradient(135deg, #0F7359, #0E5C48);
  color: #FFFFFF;
  font-size: 60px;
  font-weight: 900;
  letter-spacing: 0.04em;
  box-shadow: 0 12px 30px rgba(15, 115, 89, 0.35);
}
.rule-box {
  width: 100%;
  border-radius: 28px;
  background: #EDF7F1;
  border: 2px solid #AADFCD;
  padding: 26px 32px;
  text-align: center;
}
.rule-title {
  font-size: 34px;
  font-weight: 900;
  color: #0B3D31;
  margin-bottom: 8px;
}
.rule-desc {
  font-size: 30px;
  font-weight: 700;
  color: #292C27;
  line-height: 1.35;
}
.cta-btn {
  margin-top: 12px;
  padding: 32px 68px;
  border-radius: 34px;
  background: linear-gradient(180deg, #EBD9A0, #D4AB52);
  color: #06231D;
  font-size: 52px;
  font-weight: 900;
  border: 3px solid #FBF7EA;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.4);
}
"""


def wrap_html(body):
    return f"""<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8" />
<style>{BASE_CSS}</style>
</head>
<body>
  <div class="lattice"></div>
  <div class="watermark">اقرأ</div>
  {body}
</body>
</html>"""


def render_html_to_png(browser_exe, html_str, png_path):
    html_path = png_path + ".html"
    with open(html_path, "w", encoding="utf-8") as f:
        f.write(html_str)
    file_url = "file:///" + html_path.replace("\\", "/")
    cmd = [
        browser_exe,
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--force-device-scale-factor=1",
        "--window-size=1080,1920",
        "--virtual-time-budget=2500",
        f"--screenshot={png_path}",
        file_url,
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if not os.path.exists(png_path) or os.path.getsize(png_path) < 1000:
        raise RuntimeError(f"Скриншот не создан: {png_path}")


def make_hook_html(reel):
    chips = "".join(
        f'<div class="preview-chip">{html.escape(r["arabic"])}</div>'
        for r in reel["rounds"][:3]
    )
    return wrap_html(f"""
    <div class="safe-stage">
      <div class="pill">{html.escape(reel["badge"])}</div>
      <h1 class="hook-title">{html.escape(reel["hook_title"])}</h1>
      <p class="hook-sub">{html.escape(reel["hook_sub"])}</p>
      <div class="preview-chips">{chips}</div>
    </div>
    <div class="domain-footer">muallim-sani.online</div>
    """)


def make_countdown_html(rnd, sec_left, total_rounds, idx):
    pct = int(round((sec_left / 3.0) * 100))
    urgent_cls = " urgent" if sec_left == 1 else ""
    lvl_col = rnd.get("level_color", "#E0C274")
    return wrap_html(f"""
    <div class="safe-stage">
      <div class="pill" style="border-color: {lvl_col}; color: {lvl_col};">
        {html.escape(rnd["level"])} &nbsp;•&nbsp; {idx + 1}/{total_rounds}
      </div>
      <div class="word-card">
        <div class="arabic-hero">{html.escape(rnd["arabic"])}</div>
        <div class="timer-row">
          <div class="timer-badge{urgent_cls}">{sec_left}</div>
          <div class="timer-track"><div class="timer-fill" style="width: {pct}%;"></div></div>
          <div class="timer-hint">Прочитай вслух за {sec_left} сек…</div>
        </div>
      </div>
    </div>
    <div class="domain-footer">muallim-sani.online</div>
    """)


def make_reveal_html(rnd, total_rounds, idx):
    return wrap_html(f"""
    <div class="safe-stage">
      <div class="pill" style="border-color: #34D399; color: #34D399; background: rgba(52,211,153,0.16);">
        ✓ ПРАВИЛЬНЫЙ ОТВЕТ &nbsp;•&nbsp; {idx + 1}/{total_rounds}
      </div>
      <div class="word-card revealed">
        <div class="arabic-hero">{html.escape(rnd["arabic"])}</div>
        <div class="answer-pill">[ {html.escape(rnd["reading"])} ]</div>
        <div class="rule-box">
          <div class="rule-title">{html.escape(rnd["rule_title"])}</div>
          <div class="rule-desc">{html.escape(rnd["rule_desc"])}</div>
        </div>
      </div>
    </div>
    <div class="domain-footer">muallim-sani.online</div>
    """)


def make_outro_html(reel):
    return wrap_html(f"""
    <div class="safe-stage">
      <div class="emblem">م</div>
      <h1 class="hook-title">{html.escape(reel["outro_title"])}</h1>
      <p class="hook-sub">{html.escape(reel["outro_sub"])}</p>
      <div class="cta-btn">muallim-sani.online</div>
    </div>
    """)


async def build_reel(reel, browser_exe, tick_wav, chime_wav, pad_wav, with_vo=False):
    rid = reel["id"]
    work_dir = os.path.join(CACHE_DIR, rid)
    os.makedirs(work_dir, exist_ok=True)
    os.makedirs(OUT_DIR, exist_ok=True)

    print(f"\n=== Сборка ролика: {rid} ===", flush=True)

    # 1. Подготавливаем аудио (реальные студийные арабские MP3 + опционально русский диктор)
    hook_vo = await synth_tts(reel["hook_vo"], os.path.join(work_dir, "hook_vo.mp3")) if with_vo else None
    outro_vo = await synth_tts(reel["outro_vo"], os.path.join(work_dir, "outro_vo.mp3")) if with_vo else None
    round_media = []
    for idx, rnd in enumerate(reel["rounds"]):
        ar_mp3 = await get_arabic_audio(rnd["arabic"], work_dir)
        ex_vo = await synth_tts(rnd["explain_vo"], os.path.join(work_dir, f"round_{idx}_vo.mp3")) if with_vo else None
        round_media.append((ar_mp3, ex_vo))

    # 2. Рендерим все HTML-слайды в 1080x1920 PNG через Chrome
    slides = []       # list of (png_path, duration_sec)
    audio_events = [] # list of (audio_path, start_sec, volume_linear, trim_start, trim_end)
    cur_t = 0.0

    # --- HOOK ---
    hook_png = os.path.join(work_dir, "00_hook.png")
    render_html_to_png(browser_exe, make_hook_html(reel), hook_png)
    hook_dur = max(2.5, probe_duration(hook_vo) + 0.15) if hook_vo else 2.5
    slides.append((hook_png, hook_dur))
    audio_events.append((chime_wav, 0.05, 0.45, None, None))
    if hook_vo:
        audio_events.append((hook_vo, 0.05, 1.15, None, None))
    cur_t += hook_dur

    # --- ROUNDS ---
    total_rounds = len(reel["rounds"])
    for idx, rnd in enumerate(reel["rounds"]):
        ar_mp3, ex_vo = round_media[idx]

        # 3.. 2.. 1.. (по 0.85 сек на каждый тик — динамично для Reels!)
        for sec_left in [3, 2, 1]:
            c_png = os.path.join(work_dir, f"r{idx}_t{sec_left}.png")
            render_html_to_png(browser_exe, make_countdown_html(rnd, sec_left, total_rounds, idx), c_png)
            slides.append((c_png, 0.85))
            audio_events.append((tick_wav, cur_t + 0.02, 0.90, None, None))
            cur_t += 0.85

        # REVEAL: звоночек + реальный студийный арабский звук из public/audio/tts/
        rev_png = os.path.join(work_dir, f"r{idx}_reveal.png")
        render_html_to_png(browser_exe, make_reveal_html(rnd, total_rounds, idx), rev_png)
        ar_play_len = 0.0
        if ar_mp3:
            ar_dur_raw = probe_duration(ar_mp3)
            ar_trim_start = 0.08 if ar_dur_raw > 0.6 else 0.0
            ar_trim_end = max(ar_trim_start + 0.45, ar_dur_raw - 0.10)
            ar_play_len = ar_trim_end - ar_trim_start
        ex_dur = probe_duration(ex_vo) if ex_vo else 0.0

        rev_dur = max(3.6, ar_play_len + ex_dur + 0.45) if ex_vo else max(3.6, ar_play_len + 1.8)
        slides.append((rev_png, rev_dur))
        audio_events.append((chime_wav, cur_t, 0.60, None, None))
        if ar_mp3:
            audio_events.append((ar_mp3, cur_t + 0.14, 1.35, ar_trim_start, ar_trim_end))
        if ex_vo:
            audio_events.append((ex_vo, cur_t + 0.14 + ar_play_len + 0.08, 1.15, None, None))
        cur_t += rev_dur

    # --- OUTRO CTA ---
    outro_png = os.path.join(work_dir, "99_outro.png")
    render_html_to_png(browser_exe, make_outro_html(reel), outro_png)
    outro_dur = max(3.5, probe_duration(outro_vo) + 0.45) if outro_vo else 3.4
    slides.append((outro_png, outro_dur))
    audio_events.append((chime_wav, cur_t + 0.04, 0.50, None, None))
    if outro_vo:
        audio_events.append((outro_vo, cur_t + 0.08, 1.15, None, None))
    cur_t += outro_dur

    total_dur = cur_t
    print(f"  Слайдов: {len(slides)}, аудио-событий: {len(audio_events)}, длительность: {total_dur:.2f}с", flush=True)

    # 3. Формируем видеопоток (concat demuxer) + аудио-микс в одном вызове FFmpeg
    concat_file = os.path.join(work_dir, "slides.txt")
    with open(concat_file, "w", encoding="utf-8") as f:
        for png_p, dur in slides:
            esc = png_p.replace("\\", "/").replace("'", "'\\''")
            f.write(f"file '{esc}'\n")
            f.write(f"duration {dur:.4f}\n")
        # Повторяем последний кадр без duration (требование ffmpeg concat)
        last_esc = slides[-1][0].replace("\\", "/").replace("'", "'\\''")
        f.write(f"file '{last_esc}'\n")

    cmd = [FFMPEG, "-y", "-f", "concat", "-safe", "0", "-i", concat_file]
    # Вход 1: фоновая музыка
    cmd += ["-i", pad_wav]
    # Входы 2..N: все аудио-события
    for a_path, _, _, _, _ in audio_events:
        cmd += ["-i", a_path]

    filter_parts = []
    # Музыка: обрезаем под total_dur, плавный fade-in/out и мягкий уровень под речью
    fade_out_start = max(0.0, total_dur - 1.8)
    filter_parts.append(
        f"[1:a]atrim=0:{total_dur:.3f},asetpts=PTS-STARTPTS,"
        f"afade=t=in:st=0:d=0.8,afade=t=out:st={fade_out_start:.3f}:d=1.8,"
        f"volume=0.14[music]"
    )

    mix_labels = ["[music]"]
    for idx, (_, start_s, vol, t_start, t_end) in enumerate(audio_events):
        in_idx = idx + 2
        delay_ms = int(round(start_s * 1000))
        chain = [f"[{in_idx}:a]aformat=sample_rates=44100:channel_layouts=stereo"]
        if t_start is not None and t_end is not None:
            chain.append(f"atrim=start={t_start:.3f}:end={t_end:.3f},asetpts=PTS-STARTPTS")
        chain.append(f"volume={vol:.2f}")
        chain.append(f"adelay={delay_ms}|{delay_ms}")
        lbl = f"[ev{idx}]"
        filter_parts.append(",".join(chain) + lbl)
        mix_labels.append(lbl)

    mix_in = "".join(mix_labels)
    filter_parts.append(
        f"{mix_in}amix=inputs={len(mix_labels)}:duration=longest:normalize=0,"
        f"atrim=0:{total_dur:.3f},loudnorm=I=-14:TP=-1.0:LRA=11[aout]"
    )

    out_mp4 = os.path.join(OUT_DIR, f"{rid}.mp4")
    cmd += [
        "-filter_complex", ";".join(filter_parts),
        "-map", "0:v",
        "-map", "[aout]",
        "-r", "30",
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "18",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-movflags", "+faststart",
        "-t", f"{total_dur:.3f}",
        out_mp4,
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    size_mb = os.path.getsize(out_mp4) / (1024 * 1024)
    print(f"  ГОТОВО: {out_mp4} ({size_mb:.2f} МБ, {total_dur:.1f}с)", flush=True)
    return out_mp4


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", help="Сгенерировать только один ролик по id")
    parser.add_argument("--with-vo", action="store_true", help="Добавить русскую дикторскую озвучку через edge_tts")
    args = parser.parse_args()

    os.makedirs(CACHE_DIR, exist_ok=True)
    browser_exe = find_browser()
    print(f"Браузер рендера: {browser_exe}", flush=True)
    tick_wav, chime_wav, pad_wav = ensure_sfx_and_music(CACHE_DIR)

    with open(CONFIG_PATH, encoding="utf-8") as f:
        reels = json.load(f)

    if args.only:
        reels = [r for r in reels if r["id"] == args.only]
        if not reels:
            sys.exit(f"Ролик с id={args.only} не найден в {CONFIG_PATH}")

    outputs = []
    for reel in reels:
        outputs.append(await build_reel(reel, browser_exe, tick_wav, chime_wav, pad_wav, with_vo=args.with_vo))

    print("\nВсе ролики успешно собраны:")
    for p in outputs:
        print(" -", p)


if __name__ == "__main__":
    if os.name == "nt":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(main())
