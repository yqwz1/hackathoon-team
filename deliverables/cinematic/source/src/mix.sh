#!/usr/bin/env bash
# Builds the VO track (processed and placed on the timeline) and the two final mixes.
set -euo pipefail
cd "$(dirname "$0")/../.."  # run from deliverables/cinematic (expects audio/music.wav, audio/sfx.wav, audio/vo_lines/)
A=audio
mkdir -p $A/vo_proc
# British male narration: warmth, presence, de-ess, gentle compression, small room.
VOFX="aresample=48000,highpass=f=70,equalizer=f=160:t=q:w=0.9:g=2.5,equalizer=f=380:t=q:w=1.2:g=-2,equalizer=f=3200:t=q:w=1.0:g=1.8,deesser=i=0.35,acompressor=threshold=-22dB:ratio=2.6:attack=6:release=90:makeup=2,aecho=0.85:0.6:28|47:0.10|0.06"
for f in audio/vo_lines/*.wav; do  # from make_vo.py
  ffmpeg -v error -y -i "$f" -af "$VOFX" -ac 2 "$A/vo_proc/$(basename "$f")"
done
python3 - <<'PY'
import numpy as np, soundfile as sf
SR=48000; N=30*SR
# line -> start time (s); see docs/01_PRODUCTION_PLAN.md
starts={'l1':0.45,'l2':3.75,'l3':8.55,'l4':11.55,'l5':19.25,'l6':22.85,'l7':26.2}
vo=np.zeros((N,2))
for k,t in starts.items():
    a,sr=sf.read(f'audio/vo_proc/{k}.wav'); assert sr==SR
    i=int(t*SR); vo[i:i+len(a)]+=a[:N-i]
    print(k, t, round(t+len(a)/SR,2))
sf.write('audio/vo_track.wav',(vo/np.abs(vo).max()*0.7).astype(np.float32),SR,subtype='FLOAT')
PY
# VO to about -16 LUFS
ffmpeg -v error -y -i $A/vo_track.wav -af loudnorm=I=-16:TP=-2:LRA=7 -ar 48000 $A/vo_norm.wav

# Mix with VO: music ducked by the voice (side-chain), SFX on top, master loudness -14 LUFS.
ffmpeg -v error -y -i $A/music.wav -i $A/sfx.wav -i $A/vo_norm.wav -filter_complex "\
[2:a]asplit=2[vo][key];\
[0:a]volume=1.0[mus];\
[mus][key]sidechaincompress=threshold=0.04:ratio=4:attack=40:release=450:makeup=1[duck];\
[1:a]volume=0.8[fx];\
[duck][fx][vo]amix=inputs=3:normalize=0:weights=1 1 1.0,alimiter=limit=0.89:level=false[m]" \
  -map "[m]" -ar 48000 $A/mix_vo_raw.wav
# Mix without VO
ffmpeg -v error -y -i $A/music.wav -i $A/sfx.wav -filter_complex "\
[0:a]volume=1.0[mus];[1:a]volume=0.8[fx];[mus][fx]amix=inputs=2:normalize=0,alimiter=limit=0.89:level=false[m]" \
  -map "[m]" -ar 48000 $A/mix_novo_raw.wav
for v in vo novo; do
  J=$(ffmpeg -hide_banner -i $A/mix_${v}_raw.wav -af loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
  MI=$(echo "$J" | python3 -c "import json,sys;d=json.load(sys.stdin);print(d['input_i'],d['input_tp'],d['input_lra'],d['input_thresh'],d['target_offset'])")
  read i tp lra th off <<< "$MI"
  ffmpeg -v error -y -i $A/mix_${v}_raw.wav -af "loudnorm=I=-14:TP=-1.5:LRA=9:measured_I=$i:measured_TP=$tp:measured_LRA=$lra:measured_thresh=$th:offset=$off:linear=true" -ar 48000 -t 30 $A/mix_${v}.wav
  ffmpeg -hide_banner -i $A/mix_${v}.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I:|Peak:)" | tr -s ' ' | tr '\n' ' '; echo " <- $v"
done
