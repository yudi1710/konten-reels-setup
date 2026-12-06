# Timing tiap kata dari wav suara clone (faster-whisper lokal) -> assets/vo/<id>.words.json. Yang sudah ada dilewati.
import sys, os, json, glob
from faster_whisper import WhisperModel
model_dir, vo_dir = sys.argv[1], sys.argv[2]
m = None
for wav in sorted(glob.glob(os.path.join(vo_dir, "s*.wav"))):
    out = wav[:-4] + ".words.json"
    if os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(wav):
        continue
    if m is None:
        m = WhisperModel(model_dir, device="cpu", compute_type="int8")
    segs, _ = m.transcribe(wav, language="en", word_timestamps=True, vad_filter=False, beam_size=5)
    words = [{"t": w.word.strip(), "a": round(w.start, 3), "b": round(w.end, 3)} for s in segs for w in s.words]
    json.dump(words, open(out, "w", encoding="utf-8"))
    print(os.path.basename(wav), " ".join(x["t"] for x in words), flush=True)
