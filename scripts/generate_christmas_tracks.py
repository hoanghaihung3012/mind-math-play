"""Generate the fallback original synth arrangement for O Christmas Tree."""

from __future__ import annotations

import math
import random
import struct
import wave
from pathlib import Path

SAMPLE_RATE = 22050
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "audio"

TRACKS = {
    "jingle-bells.wav": {
        "bpm": 150,
        "melody": [
            64, 64, 64, 64, 64, 64, 64, 67, 60, 62, 64,
            65, 65, 65, 65, 65, 64, 64, 64, 64, 64, 62, 62, 64, 62, 67,
        ],
        "durations": [
            .5, .5, 1, .5, .5, 1, .5, .5, .75, .25, 2,
            .5, .5, .75, .25, .5, .5, .5, .25, .25, .5, .5, .5, .5, 1, 2,
        ],
        "chords": [(48, [0, 4, 7]), (53, [0, 4, 7]), (55, [0, 4, 7])],
        "brightness": 1.05,
        "repeats": 3,
    },
    "deck-the-halls.wav": {
        "bpm": 150,
        "melody": [
            67, 65, 64, 62, 60, 62, 64, 60, 62, 64, 65, 67, 64, 65, 67, 69,
            67, 65, 64, 62, 60, 62, 64, 60, 65, 64, 62, 60,
        ],
        "durations": [
            1, .5, .5, 1, 1, 1, 1, .5, .5, .5, .5, 1, .5, .5, .5, .5,
            1, .5, .5, 1, 1, 1, 1, .5, .5, .5, .5, 2,
        ],
        "chords": [(48, [0, 4, 7]), (55, [0, 4, 7]), (53, [0, 4, 7])],
        "brightness": .82,
        "repeats": 3,
    },
    "o-christmas-tree.wav": {
        "bpm": 120,
        "melody": [
            60, 64, 64, 64, 65, 67, 67, 67, 67, 65, 64, 65, 62, 62,
            62, 64, 65, 65, 65, 65, 64, 62, 64, 60,
        ],
        "durations": [
            .5, 1, .5, 1, .5, 1.5, .5, 1, .5, .5, .5, .5, 1.5, .5,
            .5, 1, .5, 1, .5, .5, .5, .5, 1, 2,
        ],
        "chords": [(48, [0, 4, 7]), (53, [0, 4, 7]), (55, [0, 4, 7]), (50, [0, 4, 7])],
        "brightness": .68,
        "repeats": 3,
    },
}


def frequency(midi: int) -> float:
    return 440 * 2 ** ((midi - 69) / 12)


def add_note(buffer: list[float], start: float, midi: int, length: float, brightness: float) -> None:
    begin = int(start * SAMPLE_RATE)
    count = int((length + .22) * SAMPLE_RATE)
    for index in range(count):
        position = begin + index
        if position >= len(buffer):
            break
        time = index / SAMPLE_RATE
        attack = min(1, time / .006)
        release = max(0, 1 - max(0, time - length * .78) / .12)
        envelope = attack * release * math.exp(-time * (2.1 if brightness < 1 else 2.5))
        phase = 2 * math.pi * frequency(midi) * time
        tone = (
            math.sin(phase)
            + .29 * brightness * math.sin(phase * 2)
            + .11 * brightness * math.sin(phase * 3)
        )
        bell = .14 * math.sin(phase * 2.71) * math.exp(-time * 5)
        buffer[position] += (tone + bell) * envelope * .22


def add_kick(buffer: list[float], start: float) -> None:
    random.seed(int(start * 10000) + 7)
    begin = int(start * SAMPLE_RATE)
    count = int(.18 * SAMPLE_RATE)
    phase = 0.0
    for index in range(count):
        time = index / SAMPLE_RATE
        phase += 2 * math.pi * (92 - 55 * min(1, time / .07)) / SAMPLE_RATE
        value = math.sin(phase) * math.exp(-time * 24)
        buffer[begin + index] += (value + random.uniform(-1, 1) * math.exp(-time * 90) * .1) * .17


def add_jingle(buffer: list[float], start: float) -> None:
    random.seed(int(start * 10000) + 31)
    begin = int(start * SAMPLE_RATE)
    count = int(.12 * SAMPLE_RATE)
    partials = [random.uniform(4800, 8200) for _ in range(7)]
    for index in range(count):
        time = index / SAMPLE_RATE
        noise = sum(math.sin(2 * math.pi * frequency * time + partial * .3) for partial, frequency in enumerate(partials)) / len(partials)
        buffer[begin + index] += noise * math.exp(-time * 34) * .09


def generate(name: str, config: dict) -> None:
    beat = 60 / config["bpm"]
    duration = sum(config["durations"]) * beat * config["repeats"] + 1
    buffer = [0.0] * int(duration * SAMPLE_RATE)
    cursor = 0.0
    total_beats = duration / beat
    for repeat in range(config["repeats"]):
        for midi, length in zip(config["melody"], config["durations"]):
            variation = (0, 0, 12)[repeat % 3] if repeat else 0
            add_note(buffer, cursor, midi + variation, max(.1, length * beat * .86), config["brightness"])
            cursor += length * beat

    chord_bars = 4 * beat
    for bar in range(math.ceil(duration / chord_bars)):
        root, intervals = config["chords"][bar % len(config["chords"])]
        start = bar * chord_bars
        for eighth in range(8):
            bass_midi = root - 12 + (12 if eighth % 2 else 0)
            add_note(buffer, start + eighth * beat / 2, bass_midi, beat * .32, .46)
            if eighth % 2 == 1:
                for interval in intervals:
                    add_note(buffer, start + eighth * beat / 2, root + 12 + interval, beat * .2, .52)

    for beat_index in range(math.floor(total_beats)):
        time = beat_index * beat
        add_kick(buffer, time)
        add_jingle(buffer, time + beat / 2)

    peak = max(abs(value) for value in buffer) or 1
    pcm = bytearray()
    for index, value in enumerate(buffer):
        fade = min(1, index / (SAMPLE_RATE * .02), (len(buffer) - index) / (SAMPLE_RATE * .35))
        sample = max(-1, min(1, math.tanh(value / peak * 1.15) * .9 * fade))
        stereo = int(sample * 32767)
        pcm.extend(struct.pack("<hh", stereo, stereo))

    OUT.mkdir(exist_ok=True)
    with wave.open(str(OUT / name), "wb") as output:
        output.setnchannels(2)
        output.setsampwidth(2)
        output.setframerate(SAMPLE_RATE)
        output.writeframes(pcm)
    print(f"{name}: {duration:.2f}s, {config['bpm']} BPM")


if __name__ == "__main__":
    for track_name, settings in (("o-christmas-tree.wav", TRACKS["o-christmas-tree.wav"]),):
        generate(track_name, settings)
