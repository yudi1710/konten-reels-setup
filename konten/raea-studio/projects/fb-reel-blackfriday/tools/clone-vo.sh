#!/bin/bash
# Suara clone per segmen lewat VoiceStudio (OmniVoice), referensi assets/ref-yudi.wav. Segmen yang sudah ada dilewati.
P="$(cd "$(dirname "$0")/.." && pwd)"; cd "$P"
REFTXT=$(node -e "console.log(require('./script.json').ref_text)")
node -e "for(const s of require('./script.json').segments)console.log(s.id+'\t'+s.vo)" | while IFS=$'\t' read -r id vo; do
  [ -s "assets/vo/$id.wav" ] && { echo "skip $id"; continue; }
  code=$(curl -s -m 1500 -X POST http://127.0.0.1:3900/generate --form-string "text=$vo" --form-string "engine=omnivoice" --form-string "language=en" \
    -F "ref_audio=@assets/ref-yudi.wav;type=audio/wav" --form-string "ref_text=$REFTXT" --form-string "seed=1710" --form-string "num_step=48" \
    --form-string "guidance_scale=2.2" --form-string "speed=1.05" -o "assets/vo/$id.tmp" -w "%{http_code}")
  if [ "$code" = "200" ]; then mv "assets/vo/$id.tmp" "assets/vo/$id.wav"; echo "ok $id $(date +%H:%M)"; else echo "GAGAL $id HTTP $code $(head -c 200 assets/vo/$id.tmp)"; fi
done
echo SELESAI
