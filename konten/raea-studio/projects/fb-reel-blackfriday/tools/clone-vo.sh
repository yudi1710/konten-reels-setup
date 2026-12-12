#!/bin/bash
# Suara clone per segmen lewat VoiceStudio (OmniVoice). Standar (setup Black Friday): referensi assets/ref-yudi.wav, guidance 2.2, speed 1.05.
# STEPS=48 (default) atau 32 supaya lebih cepat. PROFILE=<id profil VoiceStudio> memakai referensi tersimpan, jadi tidak diproses ulang tiap kalimat.
# Segmen yang sudah ada dilewati. Berhenti di kegagalan pertama: job yang ditinggalkan tetap menghitung, restart VoiceStudio dulu baru ulang.
P="$(cd "$(dirname "$0")/.." && pwd)"; cd "$P"
REFTXT=$(node -e "console.log(require('./script.json').ref_text)")
if [ -n "$PROFILE" ]; then REF=(--form-string "profile_id=$PROFILE"); else REF=(-F "ref_audio=@assets/ref-yudi.wav;type=audio/wav" --form-string "ref_text=$REFTXT"); fi
while IFS=$'\t' read -r id vo; do
  [ -s "assets/vo/$id.wav" ] && { echo "skip $id"; continue; }
  t0=$(date +%s)
  code=$(curl -s -m 1500 -X POST http://127.0.0.1:3900/generate --form-string "text=$vo" --form-string "engine=omnivoice" --form-string "language=en" \
    "${REF[@]}" --form-string "seed=1710" --form-string "num_step=${STEPS:-48}" \
    --form-string "guidance_scale=2.2" --form-string "speed=1.05" -o "assets/vo/$id.tmp" -w "%{http_code}" </dev/null)
  if [ "$code" = "200" ]; then mv "assets/vo/$id.tmp" "assets/vo/$id.wav"; echo "ok $id $(date +%H:%M) ($(( $(date +%s) - t0 )) dtk)"
  else echo "GAGAL $id HTTP $code $(head -c 300 "assets/vo/$id.tmp" 2>/dev/null)"; exit 1; fi
done < <(node -e "for(const s of require('./script.json').segments)console.log(s.id+'\t'+s.vo)")
echo SELESAI
