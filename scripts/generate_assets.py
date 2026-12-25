"""
Generate 12 playable stereo WAV music tracks + unique SVG covers for Sonora.
Uses only Python standard library (zero external dependencies).
"""
import math
import os
import random
import struct
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO_DIR = os.path.join(ROOT, "server", "media", "audio")
COVER_DIR = os.path.join(ROOT, "server", "media", "covers")
os.makedirs(AUDIO_DIR, exist_ok=True)
os.makedirs(COVER_DIR, exist_ok=True)

SAMPLE_RATE = 22050
DURATION_SEC = 24.0


def midi_to_freq(midi_note):
    return 440.0 * (2.0 ** ((midi_note - 69) / 12.0))


def env_adsr(t, dur, attack=0.02, decay=0.15, sustain=0.6, release=0.25):
    if t < 0 or t > dur:
        return 0.0
    if t < attack:
        return t / max(attack, 1e-4)
    if t < attack + decay:
        return 1.0 - (1.0 - sustain) * ((t - attack) / max(decay, 1e-4))
    if t < dur - release:
        return sustain
    return sustain * max(0.0, (dur - t) / max(release, 1e-4))


def soft_clip(x):
    return math.tanh(x * 1.15)


def synth_note_warm(freq, t, wave_type="sine"):
    phase = 2.0 * math.pi * freq * t
    if wave_type == "electric_piano":
        return (
            0.65 * math.sin(phase)
            + 0.22 * math.sin(2.0 * phase) * math.exp(-t * 3.0)
            + 0.10 * math.sin(3.0 * phase) * math.exp(-t * 5.0)
        )
    if wave_type == "synth_pad":
        return (
            0.45 * math.sin(phase)
            + 0.28 * math.sin(phase * 1.004)
            + 0.18 * math.sin(2.0 * phase)
            + 0.09 * math.sin(0.5 * phase)
        )
    if wave_type == "pluck":
        return (
            0.60 * math.sin(phase)
            + 0.28 * math.sin(2.0 * phase) * math.exp(-t * 6.0)
            + 0.12 * math.sin(3.0 * phase) * math.exp(-t * 9.0)
        )
    if wave_type == "bass":
        return 0.72 * math.sin(phase) + 0.28 * math.sin(2.0 * phase)
    if wave_type == "retro_lead":
        saw = 2.0 * ((freq * t) % 1.0) - 1.0
        return 0.50 * math.sin(phase) + 0.30 * saw * 0.45 + 0.20 * math.sin(2.0 * phase)
    return math.sin(phase)


def generate_track(filename, bpm, chords, melody, style="lofi", seed=42):
    rng = random.Random(seed)
    n_samples = int(SAMPLE_RATE * DURATION_SEC)
    buf_l = [0.0] * n_samples
    buf_r = [0.0] * n_samples

    beat_sec = 60.0 / bpm
    bar_sec = beat_sec * 4.0
    total_bars = max(1, int(DURATION_SEC / bar_sec))

    # Helper to mix a sound into stereo buffers
    def add_tone(start_s, dur_s, midi_note, gain, wave_type, pan=0.0, attack=0.02, decay=0.18, sustain=0.55, release=0.35):
        freq = midi_to_freq(midi_note)
        s0 = max(0, int(start_s * SAMPLE_RATE))
        s1 = min(n_samples, int((start_s + dur_s) * SAMPLE_RATE))
        gl = gain * math.sqrt(0.5 * (1.0 - pan))
        gr = gain * math.sqrt(0.5 * (1.0 + pan))
        for i in range(s0, s1):
            t = (i - s0) / SAMPLE_RATE
            e = env_adsr(t, dur_s, attack, decay, sustain, release)
            val = synth_note_warm(freq, t, wave_type) * e
            buf_l[i] += val * gl
            buf_r[i] += val * gr

    def add_kick(start_s, gain=0.45):
        dur_s = 0.22
        s0 = max(0, int(start_s * SAMPLE_RATE))
        s1 = min(n_samples, int((start_s + dur_s) * SAMPLE_RATE))
        phase = 0.0
        for i in range(s0, s1):
            t = (i - s0) / SAMPLE_RATE
            freq = 48.0 + 105.0 * math.exp(-t * 28.0)
            phase += 2.0 * math.pi * freq / SAMPLE_RATE
            val = math.sin(phase) * math.exp(-t * 14.0) * gain
            buf_l[i] += val
            buf_r[i] += val

    def add_hat(start_s, gain=0.06, pan=0.15):
        dur_s = 0.055
        s0 = max(0, int(start_s * SAMPLE_RATE))
        s1 = min(n_samples, int((start_s + dur_s) * SAMPLE_RATE))
        gl = gain * (1.0 - pan * 0.4)
        gr = gain * (1.0 + pan * 0.4)
        prev = 0.0
        for i in range(s0, s1):
            t = (i - s0) / SAMPLE_RATE
            noise = rng.uniform(-1.0, 1.0)
            hp = noise - prev * 0.85
            prev = noise
            val = hp * math.exp(-t * 65.0)
            buf_l[i] += val * gl
            buf_r[i] += val * gr

    def add_snare(start_s, gain=0.16):
        dur_s = 0.14
        s0 = max(0, int(start_s * SAMPLE_RATE))
        s1 = min(n_samples, int((start_s + dur_s) * SAMPLE_RATE))
        for i in range(s0, s1):
            t = (i - s0) / SAMPLE_RATE
            body = math.sin(2.0 * math.pi * 185.0 * t) * math.exp(-t * 26.0)
            noise = rng.uniform(-1.0, 1.0) * math.exp(-t * 22.0)
            val = (body * 0.45 + noise * 0.55) * gain
            buf_l[i] += val
            buf_r[i] += val

    # Chords + Bass
    for b in range(total_bars + 1):
        bar_start = b * bar_sec
        if bar_start >= DURATION_SEC:
            break
        chord = chords[b % len(chords)]
        # Warm chord pad or electric piano
        if style in ("lofi", "jazz", "bossa"):
            for idx, note in enumerate(chord):
                add_tone(
                    bar_start + idx * 0.025,
                    bar_sec * 0.96,
                    note,
                    0.13,
                    "electric_piano",
                    pan=-0.35 + 0.7 * (idx / max(1, len(chord) - 1)),
                    attack=0.03,
                    decay=0.35,
                    sustain=0.38,
                    release=0.45,
                )
            if style == "lofi":
                add_tone(bar_start + bar_sec * 0.5, bar_sec * 0.45, chord[0] + 12, 0.06, "electric_piano", pan=0.25)
        elif style in ("synthwave", "house", "ambient"):
            for idx, note in enumerate(chord):
                add_tone(
                    bar_start,
                    bar_sec * 1.02,
                    note,
                    0.10 if style != "ambient" else 0.14,
                    "synth_pad",
                    pan=-0.45 + 0.9 * (idx / max(1, len(chord) - 1)),
                    attack=0.18 if style != "ambient" else 0.65,
                    decay=0.3,
                    sustain=0.68,
                    release=0.6,
                )
        else:  # acoustic / citypop
            # Gentle arpeggiated guitar/keys
            step = bar_sec / 8.0
            for k in range(8):
                n = chord[k % len(chord)] + (12 if k in (3, 7) else 0)
                add_tone(
                    bar_start + k * step,
                    step * 1.9,
                    n,
                    0.115,
                    "pluck",
                    pan=-0.3 + 0.6 * ((k % 4) / 3.0),
                    attack=0.008,
                    decay=0.22,
                    sustain=0.22,
                    release=0.28,
                )

        # Bassline
        bass_note = chord[0] - 12
        if style == "house":
            for k in range(4):
                add_tone(bar_start + k * beat_sec + 0.02, beat_sec * 0.65, bass_note, 0.22, "bass", pan=0.0, attack=0.01, decay=0.15, sustain=0.4, release=0.15)
        elif style == "synthwave":
            for k in range(8):
                add_tone(bar_start + k * (beat_sec * 0.5), beat_sec * 0.42, bass_note, 0.18, "bass", pan=0.0, attack=0.005, decay=0.08, sustain=0.35, release=0.08)
        elif style == "bossa":
            add_tone(bar_start, beat_sec * 1.4, bass_note, 0.22, "bass", attack=0.02, decay=0.2, sustain=0.45, release=0.25)
            add_tone(bar_start + beat_sec * 1.5, beat_sec * 1.2, bass_note + 7, 0.18, "bass", attack=0.02, decay=0.2, sustain=0.4, release=0.25)
            add_tone(bar_start + beat_sec * 3.0, beat_sec * 0.9, bass_note + 7, 0.15, "bass", attack=0.02, decay=0.15, sustain=0.35, release=0.2)
        elif style != "ambient":
            add_tone(bar_start, beat_sec * 2.4, bass_note, 0.20, "bass", attack=0.025, decay=0.25, sustain=0.45, release=0.35)
            add_tone(bar_start + beat_sec * 2.5, beat_sec * 1.4, bass_note + (7 if b % 2 == 1 else 0), 0.16, "bass", attack=0.02, decay=0.2, sustain=0.4, release=0.25)
        else:
            add_tone(bar_start, bar_sec * 1.0, bass_note, 0.16, "bass", attack=0.4, decay=0.5, sustain=0.65, release=0.7)

        # Drums
        if style == "lofi":
            add_kick(bar_start, 0.34)
            add_kick(bar_start + beat_sec * 2.5, 0.26)
            add_snare(bar_start + beat_sec * 1.0, 0.12)
            add_snare(bar_start + beat_sec * 3.0, 0.13)
            for k in range(8):
                swing = 0.025 if k % 2 == 1 else 0.0
                add_hat(bar_start + k * beat_sec * 0.5 + swing, 0.045, pan=0.22 if k % 2 == 0 else -0.22)
        elif style == "synthwave":
            for k in range(4):
                add_kick(bar_start + k * beat_sec, 0.36)
            add_snare(bar_start + beat_sec * 1.0, 0.18)
            add_snare(bar_start + beat_sec * 3.0, 0.18)
            for k in range(8):
                add_hat(bar_start + k * beat_sec * 0.5, 0.055, pan=0.28 if k % 2 == 0 else -0.28)
        elif style == "house":
            for k in range(4):
                add_kick(bar_start + k * beat_sec, 0.42)
                add_hat(bar_start + (k + 0.5) * beat_sec, 0.085, pan=0.2)
            add_snare(bar_start + beat_sec * 1.0, 0.10)
            add_snare(bar_start + beat_sec * 3.0, 0.10)
        elif style == "jazz":
            add_kick(bar_start, 0.20)
            for t_off in (0.0, 1.0, 1.66, 2.0, 3.0, 3.66):
                add_hat(bar_start + t_off * beat_sec, 0.04, pan=0.3)
        elif style == "bossa":
            add_kick(bar_start, 0.22)
            add_kick(bar_start + beat_sec * 1.5, 0.16)
            add_kick(bar_start + beat_sec * 2.0, 0.20)
            add_kick(bar_start + beat_sec * 3.5, 0.16)
            for t_off in (0.0, 0.75, 1.5, 2.5, 3.25):
                add_snare(bar_start + t_off * beat_sec, 0.065)
            for k in range(8):
                add_hat(bar_start + k * beat_sec * 0.5, 0.032, pan=-0.2)
        elif style == "citypop":
            add_kick(bar_start, 0.30)
            add_kick(bar_start + beat_sec * 2.0, 0.28)
            add_snare(bar_start + beat_sec * 1.0, 0.14)
            add_snare(bar_start + beat_sec * 3.0, 0.14)
            for k in range(8):
                add_hat(bar_start + k * beat_sec * 0.5, 0.048, pan=0.25 if k % 2 == 0 else -0.25)

    # Melody line
    mel_wave = "retro_lead" if style == "synthwave" else ("pluck" if style in ("acoustic", "citypop", "bossa") else "electric_piano")
    step_sec = beat_sec * 0.5
    cur_t = bar_sec * 0.0
    m_idx = 0
    while cur_t < DURATION_SEC - 0.3:
        note, len_steps = melody[m_idx % len(melody)]
        dur = len_steps * step_sec
        if note is not None:
            pan = 0.25 * math.sin(cur_t * 0.7)
            add_tone(cur_t, dur * 0.92, note, 0.14 if style != "ambient" else 0.11, mel_wave, pan=pan, attack=0.015, decay=0.18, sustain=0.45, release=0.28)
        cur_t += dur
        m_idx += 1

    # Soft vinyl crackle for lofi
    if style == "lofi":
        for i in range(n_samples):
            if rng.random() < 0.0012:
                pop = rng.uniform(-0.08, 0.08)
                buf_l[i] += pop
                buf_r[i] += pop * 0.85

    # Simple stereo delay reverb tail (320ms)
    delay_samples = int(SAMPLE_RATE * 0.29)
    for i in range(delay_samples, n_samples):
        buf_l[i] += buf_r[i - delay_samples] * 0.22
        buf_r[i] += buf_l[i - delay_samples] * 0.20

    # Fade in/out & normalize
    fade_in = int(SAMPLE_RATE * 0.35)
    fade_out = int(SAMPLE_RATE * 1.4)
    peak = 0.01
    for i in range(n_samples):
        buf_l[i] = soft_clip(buf_l[i])
        buf_r[i] = soft_clip(buf_r[i])
        p = max(abs(buf_l[i]), abs(buf_r[i]))
        if p > peak:
            peak = p
    scale = 0.84 / peak

    out_path = os.path.join(AUDIO_DIR, filename)
    with wave.open(out_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for i in range(n_samples):
            env = 1.0
            if i < fade_in:
                env = i / fade_in
            elif i > n_samples - fade_out:
                env = max(0.0, (n_samples - i) / fade_out)
            lv = int(max(-1.0, min(1.0, buf_l[i] * scale * env)) * 32767)
            rv = int(max(-1.0, min(1.0, buf_r[i] * scale * env)) * 32767)
            frames.extend(struct.pack("<hh", lv, rv))
        wf.writeframes(bytes(frames))
    print(f"Generated audio: {filename} ({os.path.getsize(out_path) // 1024} KB)")


def write_svg_cover(filename, c1, c2, c3, shape="rings", badge="", title_mark=""):
    svg_shapes = ""
    if shape == "rings":
        svg_shapes = f'''
        <circle cx="300" cy="300" r="220" fill="none" stroke="{c3}" stroke-opacity="0.28" stroke-width="2"/>
        <circle cx="300" cy="300" r="165" fill="{c3}" fill-opacity="0.16"/>
        <circle cx="300" cy="300" r="110" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="3"/>
        <circle cx="300" cy="300" r="46" fill="{c1}" stroke="#ffffff" stroke-opacity="0.55" stroke-width="2"/>
        '''
    elif shape == "sun":
        svg_shapes = f'''
        <circle cx="300" cy="260" r="130" fill="{c3}" fill-opacity="0.88"/>
        <rect x="0" y="290" width="600" height="310" fill="{c1}" fill-opacity="0.72"/>
        <rect x="0" y="310" width="600" height="8" fill="{c3}" fill-opacity="0.65"/>
        <rect x="0" y="340" width="600" height="12" fill="{c3}" fill-opacity="0.48"/>
        <rect x="0" y="382" width="600" height="18" fill="{c3}" fill-opacity="0.32"/>
        <rect x="0" y="435" width="600" height="24" fill="{c3}" fill-opacity="0.2"/>
        '''
    elif shape == "waves":
        svg_shapes = f'''
        <path d="M0,360 C150,240 280,450 450,310 C520,255 570,280 600,260 L600,600 L0,600 Z" fill="{c3}" fill-opacity="0.34"/>
        <path d="M0,420 C180,320 320,510 500,370 C550,330 580,340 600,330 L600,600 L0,600 Z" fill="#ffffff" fill-opacity="0.14"/>
        <circle cx="430" cy="175" r="78" fill="{c3}" fill-opacity="0.5"/>
        '''
    elif shape == "bars":
        bars = []
        heights = [90, 170, 260, 140, 310, 220, 340, 190, 270, 150, 110]
        for i, h in enumerate(heights):
            x = 76 + i * 42
            y = 300 - h // 2
            bars.append(f'<rect x="{x}" y="{y}" width="24" height="{h}" rx="12" fill="#ffffff" fill-opacity="{0.22 + (i % 3) * 0.18:.2f}"/>')
        svg_shapes = "\n".join(bars)
    elif shape == "vinyl":
        svg_shapes = f'''
        <circle cx="300" cy="300" r="215" fill="#101010" fill-opacity="0.92"/>
        <circle cx="300" cy="300" r="185" fill="none" stroke="#ffffff" stroke-opacity="0.08" stroke-width="2"/>
        <circle cx="300" cy="300" r="155" fill="none" stroke="#ffffff" stroke-opacity="0.08" stroke-width="2"/>
        <circle cx="300" cy="300" r="125" fill="none" stroke="#ffffff" stroke-opacity="0.1" stroke-width="2"/>
        <circle cx="300" cy="300" r="76" fill="{c3}"/>
        <circle cx="300" cy="300" r="16" fill="#121212"/>
        '''
    elif shape == "prism":
        svg_shapes = f'''
        <polygon points="300,90 500,430 100,430" fill="{c3}" fill-opacity="0.24" stroke="#ffffff" stroke-opacity="0.6" stroke-width="3"/>
        <polygon points="300,155 445,400 155,400" fill="{c2}" fill-opacity="0.35" stroke="{c3}" stroke-opacity="0.8" stroke-width="2"/>
        <circle cx="300" cy="315" r="40" fill="#ffffff" fill-opacity="0.78"/>
        '''
    else:  # monogram / artist
        svg_shapes = f'''
        <circle cx="300" cy="300" r="200" fill="#ffffff" fill-opacity="0.09"/>
        <circle cx="300" cy="300" r="138" fill="{c3}" fill-opacity="0.36"/>
        '''

    label_svg = ""
    if title_mark:
        label_svg = f'<text x="300" y="328" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="112" fill="#ffffff" letter-spacing="-4">{title_mark}</text>'
    badge_svg = ""
    if badge:
        badge_svg = f'''
        <rect x="42" y="42" width="{len(badge)*13 + 34}" height="38" rx="19" fill="#000000" fill-opacity="0.38"/>
        <text x="59" y="67" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="16" fill="#ffffff" letter-spacing="1.5">{badge}</text>
        '''

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="{c1}"/>
      <stop offset="55%" stop-color="{c2}"/>
      <stop offset="100%" stop-color="#0b0b0d"/>
    </linearGradient>
    <radialGradient id="glow" cx="72%" cy="22%" r="65%">
      <stop offset="0%" stop-color="{c3}" stop-opacity="0.48"/>
      <stop offset="100%" stop-color="{c3}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="600" height="600" fill="url(#bg)"/>
  <rect width="600" height="600" fill="url(#glow)"/>
  {svg_shapes}
  {label_svg}
  {badge_svg}
</svg>'''
    out_path = os.path.join(COVER_DIR, filename)
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(svg)


def main():
    tracks = [
        # Lo-Fi
        ("track-01-lofi-rain.wav", 78, [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]],
         [(76, 2), (74, 1), (72, 1), (71, 2), (None, 1), (69, 1), (72, 2), (74, 2), (76, 2), (72, 2)], "lofi", 11),
        ("track-02-lofi-lamp.wav", 82, [[62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71], [57, 60, 64, 67]],
         [(74, 2), (72, 2), (69, 1), (72, 1), (74, 2), (76, 2), (72, 2), (67, 2), (None, 2)], "lofi", 12),
        # Synthwave
        ("track-03-synth-neon.wav", 118, [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]],
         [(69, 1), (72, 1), (76, 2), (74, 1), (72, 1), (71, 2), (69, 1), (72, 1), (79, 2), (76, 2)], "synthwave", 21),
        ("track-04-synth-city.wav", 122, [[52, 55, 59], [48, 52, 55], [55, 59, 62], [50, 54, 57]],
         [(76, 1), (74, 1), (71, 1), (74, 1), (79, 2), (76, 2), (74, 1), (71, 1), (67, 2), (71, 2)], "synthwave", 22),
        # Acoustic
        ("track-05-acoustic-porch.wav", 92, [[55, 59, 62, 67], [52, 55, 59, 64], [48, 52, 55, 60], [50, 54, 57, 62]],
         [(71, 2), (74, 1), (76, 1), (74, 2), (71, 2), (67, 2), (69, 2), (71, 2), (67, 2)], "acoustic", 31),
        ("track-06-acoustic-morning.wav", 88, [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]],
         [(72, 2), (76, 1), (79, 1), (76, 2), (74, 2), (72, 2), (69, 2), (72, 2), (None, 2)], "acoustic", 32),
        # House & Ambient
        ("track-07-house-pulse.wav", 120, [[57, 60, 64, 67], [53, 57, 60, 64], [50, 53, 57, 60], [52, 55, 59, 62]],
         [(76, 1), (None, 1), (72, 1), (74, 1), (76, 2), (79, 2), (76, 1), (74, 1), (72, 2), (69, 2)], "house", 41),
        ("track-08-ambient-space.wav", 72, [[60, 64, 67, 71, 74], [57, 60, 64, 67, 71], [53, 57, 60, 64, 69], [55, 59, 62, 67]],
         [(76, 4), (79, 4), (74, 4), (72, 4), (71, 4), (76, 4)], "ambient", 42),
        # Jazz & Bossa
        ("track-09-jazz-corner.wav", 96, [[50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59], [57, 60, 64, 67]],
         [(74, 2), (72, 1), (69, 1), (71, 2), (74, 2), (76, 3), (72, 1), (69, 2), (None, 2)], "jazz", 51),
        ("track-10-bossa-smile.wav", 108, [[53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62], [57, 60, 64, 67]],
         [(76, 2), (74, 1), (72, 2), (69, 1), (72, 2), (74, 2), (76, 2), (71, 2), (69, 2)], "bossa", 52),
        # City Pop & Dream Pop
        ("track-11-citypop-coast.wav", 112, [[53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62], [57, 60, 64, 67]],
         [(79, 1), (76, 1), (74, 2), (72, 1), (76, 1), (79, 2), (81, 2), (79, 1), (76, 1), (74, 2), (72, 2)], "citypop", 61),
        ("track-12-dreampop-train.wav", 104, [[55, 59, 62, 66], [52, 55, 59, 62], [48, 52, 55, 59], [50, 54, 57, 60]],
         [(74, 2), (71, 1), (74, 1), (78, 2), (76, 2), (74, 2), (71, 2), (67, 2), (69, 2)], "citypop", 62),
    ]
    for args in tracks:
        generate_track(*args)

    # Album covers
    write_svg_cover("album-1.svg", "#0f2027", "#203a43", "#2a9d8f", "rings", "LO-FI")
    write_svg_cover("album-2.svg", "#2e1065", "#6b21a8", "#f472b6", "sun", "SYNTH")
    write_svg_cover("album-3.svg", "#451a03", "#92400e", "#fbbf24", "waves", "AKUSTIK")
    write_svg_cover("album-4.svg", "#052e16", "#065f46", "#34d399", "bars", "ELEKTRONIK")
    write_svg_cover("album-5.svg", "#431407", "#9a3412", "#fb923c", "vinyl", "JAZZ")
    write_svg_cover("album-6.svg", "#172554", "#1d4ed8", "#38bdf8", "prism", "CITY POP")

    # Playlist covers
    write_svg_cover("playlist-1.svg", "#064e3b", "#14532d", "#1DB954", "bars", "FOKUS")
    write_svg_cover("playlist-2.svg", "#3b0764", "#7e22ce", "#e879f9", "sun", "MALAM")
    write_svg_cover("playlist-3.svg", "#7c2d12", "#b45309", "#fde68a", "vinyl", "KAFE")
    write_svg_cover("playlist-4.svg", "#1e3a8a", "#2563eb", "#60a5fa", "rings", "TOP HITS")

    # Artist avatars
    write_svg_cover("artist-1.svg", "#164e63", "#0f766e", "#5eead4", "avatar", "", "SA")
    write_svg_cover("artist-2.svg", "#4c1d95", "#be185d", "#f472b6", "avatar", "", "NJ")
    write_svg_cover("artist-3.svg", "#78350f", "#b45309", "#fcd34d", "avatar", "", "LH")
    write_svg_cover("artist-4.svg", "#064e3b", "#047857", "#6ee7b7", "avatar", "", "RR")
    write_svg_cover("artist-5.svg", "#7c2d12", "#c2410c", "#fdba74", "avatar", "", "KV")
    write_svg_cover("artist-6.svg", "#1e3a8a", "#0284c7", "#7dd3fc", "avatar", "", "AT")

    print("Generated all SVG covers in", COVER_DIR)


if __name__ == "__main__":
    main()
