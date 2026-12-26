"""Lava music: 20 s, 84 bpm (7 bars exactly), synthesised from nothing. Needs numpy and scipy. Usage: python3 music/lava.py OUT.wav"""
import sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR, T = 48000, 20.0
N = int(SR * T); t = np.arange(N) / SR; rng = np.random.default_rng(666)
BEAT = T / 28; BAR = 4 * BEAT
def filt(x, kind, f, order=2): return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x)
def noise(n=N): return rng.standard_normal(n)
def norm(x): return x / (np.abs(x).max() + 1e-9)
L, R = np.zeros(N), np.zeros(N); wetL, wetR = np.zeros(N), np.zeros(N)
def put(x, at, gain, pan=0.0, wet=0.0):
    i = int(at * SR)
    if i >= N: return
    x = x[:N - i] * gain; a = (pan + 1) * np.pi / 4; l, r = np.cos(a) * 1.414, np.sin(a) * 1.414
    L[i:i+len(x)] += x * l; R[i:i+len(x)] += x * r; wetL[i:i+len(x)] += x * l * wet; wetR[i:i+len(x)] += x * r * wet
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# 1. The lava itself: rumble, slow churn, and a roar as each lavafall goes by (the camera flies 6 m/s from z = 20).
churn = 0.6 + 0.4 * np.interp(t, np.linspace(0, T, 40), rng.random(40))
put(norm(filt(noise(), 'lowpass', 75, 4)) * churn, 0, 0.42)
for side in (-0.8, 0.8): put(norm(filt(noise(), 'bandpass', [180, 700])) * churn, 0, 0.05, side)
for z, side in ((22, -0.5), (63, 0.5), (101, -0.4), (150, 0.3)):
    d = np.sqrt(((z - 20) / 6 - t) ** 2 * 36 + 12); near = (3.5 / d) ** 1.6
    put(norm(filt(noise(), 'bandpass', [90, 1500])) * near, 0, 0.42, side, 0.15)
# 2. Bubbles: a sine that slides up as the bubble bursts. Crackles: tiny clicks of rock.
for _ in range(95):
    n = int(SR * rng.uniform(0.05, 0.16)); s = np.arange(n) / SR; f = rng.uniform(70, 330)
    x = np.sin(2 * np.pi * (f * s + f * rng.uniform(3, 8) * s * s)) * np.sin(np.pi * s * SR / n) ** 0.6 * np.exp(-s * 12)
    put(x, rng.uniform(0, T), rng.uniform(0.05, 0.2), rng.uniform(-0.8, 0.8), 0.3)
for _ in range(420):
    n = int(SR * rng.uniform(0.002, 0.012)); x = filt(noise(n), 'highpass', rng.uniform(1200, 5000)) * np.exp(-np.arange(n) / n * 5)
    put(x, rng.uniform(0, T), rng.uniform(0.01, 0.07), rng.uniform(-1, 1), 0.2)
# 3. The choir of the damned: detuned saws through vowel formants. D Phrygian, because of course.
chords = [(38, 50, 57, 62, 65), (38, 50, 57, 62, 65), (39, 51, 58, 63, 67), (38, 50, 57, 62, 65), (34, 46, 58, 62, 65), (39, 51, 58, 63, 67), (38, 50, 57, 62, 69)]
for b, chord in enumerate(chords):
    n = int(SR * (BAR + 0.9)); s = np.arange(n) / SR
    env = np.minimum(1, s / 0.5) * np.minimum(1, (n / SR - s) / 0.9); grow = 0.55 + 0.45 * b / 6
    for m in chord[1:]:
        for det, pan in ((-0.09, -0.7), (0.0, 0.0), (0.08, 0.7)):
            f = hz(m + det) * (1 + 0.003 * np.sin(2 * np.pi * (4.7 + det * 5) * s + m)); ph = np.cumsum(f) / SR + rng.random()
            saw = 2 * (ph % 1) - 1
            x = filt(saw, 'bandpass', [480, 760]) + 0.6 * filt(saw, 'bandpass', [980, 1250]) + 0.12 * filt(saw, 'bandpass', [2400, 2900]) + 0.25 * filt(saw, 'lowpass', 300)
            put(x * env, b * BAR, 0.055 * grow, pan, 0.9)
    f = hz(chord[0]); ph = np.cumsum(np.full(n, f)) / SR   # low brass, opening up over each bar
    saw = 2 * (ph % 1) - 1 + (2 * (ph * 1.006 % 1) - 1); o = np.minimum(1, s / BAR)
    put(np.tanh(filt(saw, 'lowpass', 140) * (1 - o) + filt(saw, 'lowpass', 520) * o) * env, b * BAR, 0.17 * grow, 0, 0.25)
# 4. Drums from below: pitch-dropping skins, busier as we go deeper, one last hit to end on.
def drum(big):
    n = int(SR * (1.3 if big else 0.5)); s = np.arange(n) / SR; f0, f1 = (120, 41) if big else (190, 82)
    ph = np.cumsum(f1 + (f0 - f1) * np.exp(-s * (22 if big else 30))) / SR
    return np.tanh(1.8 * np.sin(2 * np.pi * ph) * np.exp(-s * (3.6 if big else 9))) + 0.35 * filt(noise(n), 'lowpass', 1800) * np.exp(-s * 45)
for b in range(7):
    hits = [(0, 1, 1.0), (2.5, 1, 0.7)] if b < 2 else [(0, 1, 1.0), (1.5, 0, 0.5), (2.5, 1, 0.8), (3.5, 0, 0.55)]
    if b in (3, 5): hits += [(3, 0, 0.4), (3.25, 0, 0.5), (3.75, 0, 0.7)]
    if b == 6: hits = [(0, 1, 1.15), (1.5, 0, 0.6), (2, 1, 1.25)]
    for beat, big, v in hits: put(drum(big), b * BAR + beat * BEAT, 0.52 * v, 0 if big else rng.choice([-0.45, 0.45]), 0.35)
# 5. An anvil, because somebody has to work down here.
for b in (2, 3, 4, 5):
    n = int(SR * 1.6); s = np.arange(n) / SR
    put(sum(np.sin(2 * np.pi * f * s) * np.exp(-s * k) for f, k in ((587, 4), (1481, 5), (2217, 7), (3390, 9), (4730, 13))) / 4, (b + 0.25) * BAR, 0.09, 0.35, 0.8)
# A cave of a reverb, then glue, fades and level.
n = int(SR * 3.2); s = np.arange(n) / SR
out = []
for dry, wet in ((L, wetL), (R, wetR)):
    ir = filt(filt(noise(n), 'lowpass', 3200), 'highpass', 130) * np.exp(-s * 1.9) * np.minimum(1, s / 0.015); ir /= np.sqrt((ir ** 2).sum())
    out.append(dry + 0.42 * fftconvolve(wet, ir)[:N])
x = filt(np.stack(out), 'highpass', 28); x = np.tanh(x / np.percentile(np.abs(x), 99.7) * 0.95)
x *= np.minimum(1, t / 0.25) * np.minimum(1, (T - t) / 0.6)
wavfile.write(sys.argv[1], SR, (x.T * 0.89 * 32767).astype(np.int16))
