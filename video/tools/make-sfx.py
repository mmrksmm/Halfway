"""Synthesises the video's sound effects and a soft music bed with ffmpeg.
Everything is generated from scratch, so there are no licensing questions."""
import pathlib
import subprocess

OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "sfx"
OUT.mkdir(parents=True, exist_ok=True)


def ff(*args):
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *args], check=True)


# A soft UI tap: a short high sine tick with fast decay.
ff("-f", "lavfi", "-i", "aevalsrc='0.5*sin(2*PI*1800*t)*exp(-t*90)+0.25*sin(2*PI*900*t)*exp(-t*60)':s=48000:d=0.12",
   "-af", "lowpass=f=5000", str(OUT / "tap.wav"))

# A gentle "pop" when suggestions appear: rising sine blip.
ff("-f", "lavfi", "-i", "aevalsrc='0.45*sin(2*PI*(520+900*t)*t)*exp(-t*28)':s=48000:d=0.18",
   str(OUT / "pop.wav"))

# A whoosh for scene transitions: filtered noise swelling and fading.
ff("-f", "lavfi", "-i", "anoisesrc=color=pink:amplitude=0.6:d=0.9:r=48000",
   "-af", "bandpass=f=900:w=1400,afade=t=in:d=0.45,afade=t=out:st=0.45:d=0.45,volume=0.8",
   str(OUT / "whoosh.wav"))

# A warm chime for the logo and the final line.
ff("-f", "lavfi", "-i",
   "aevalsrc='0.22*sin(2*PI*523.25*t)*exp(-t*1.6)+0.18*sin(2*PI*659.25*t)*exp(-t*1.4)+0.16*sin(2*PI*783.99*t)*exp(-t*1.2)+0.08*sin(2*PI*1046.5*t)*exp(-t*2)':s=48000:d=3",
   "-af", "aecho=0.8:0.6:120|240:0.3|0.2", str(OUT / "chime.wav"))

# Music bed: four soft chords (Cmaj7, Am7, Fmaj7, G6), 6 s each, looped.
CHORDS = [
    [130.81, 196.00, 246.94, 329.63, 392.00],
    [110.00, 164.81, 196.00, 261.63, 329.63],
    [87.31, 130.81, 164.81, 220.00, 329.63],
    [98.00, 146.83, 196.00, 246.94, 329.63],
]
parts = []
for i, chord in enumerate(CHORDS):
    expr = "+".join(f"0.05*sin(2*PI*{f}*t)*(0.85+0.15*sin(2*PI*0.25*t))" for f in chord)
    path = OUT / f"chord{i}.wav"
    ff("-f", "lavfi", "-i", f"aevalsrc='{expr}':s=48000:d=6.6",
       "-af", "afade=t=in:d=1.2,afade=t=out:st=5.2:d=1.4,lowpass=f=1400", str(path))
    parts.append(path)
inputs = []
for p in parts:
    inputs += ["-i", str(p)]
ff(*inputs, "-filter_complex",
   "[0][1]acrossfade=d=0.6[a];[a][2]acrossfade=d=0.6[b];[b][3]acrossfade=d=0.6,aecho=0.8:0.7:300|600:0.25|0.15[c];"
   "[c]aloop=loop=6:size=1152000,atrim=0:140,afade=t=out:st=134:d=6[out]",
   "-map", "[out]", "-c:a", "libmp3lame", "-b:a", "160k", str(OUT / "bed.mp3"))
for p in parts:
    p.unlink()
print("ok")
