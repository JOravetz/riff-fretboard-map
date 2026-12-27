# /// script
# requires-python = ">=3.11"
# dependencies = ["pyguitarpro>=0.9", "mido>=1.3"]
# ///
"""Make test cases for the note-by-note fit: a made-up tab and recordings of it with known changes.

Each case is a Guitar Pro file, a WAV file rendered with FluidSynth, and the true onset of every note.
The recordings run 3% slower than the tab and start after 1.5 seconds of silence.

Run:  uv run tests/make_cases.py        (writes tests/out/)
Needs the fluidsynth program and a General MIDI sound bank.
"""
import json
import random
import subprocess
import sys
from pathlib import Path

import guitarpro as gp
import mido

OUT = Path(__file__).resolve().parent / "out"
BANKS = ["/usr/share/sounds/sf2/FluidR3_GM.sf2", "/usr/share/soundfonts/FluidR3_GM.sf2"]
BPM, BARS, LEAD, RATE = 100, 24, 1.5, 0.97
# (string, fret, midi): E minor pentatonic, strings numbered 1 = thin e
POOL = [(6, 0, 40), (6, 3, 43), (5, 0, 45), (5, 2, 47), (4, 0, 50), (4, 2, 52), (3, 0, 55), (3, 2, 57),
        (2, 0, 59), (2, 3, 62), (1, 0, 64), (1, 3, 67)]
OPEN = {1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40}


def piece(seed=7):
    """A random walk on the scale: a list of bars, each a list of (duration value, note or None)."""
    rng, at, bars = random.Random(seed), 5, []
    for _ in range(BARS):
        bar = []
        for _ in range(4):
            shape = rng.choices([[8, 8], [16, 16, 16, 16], [8, 16, 16], [4], [-8, 8]], [55, 15, 12, 10, 8])[0]
            for v in shape:
                if v < 0:
                    bar.append((-v, None))
                    continue
                step = rng.choice([-3, -2, -1, 1, 2, 3]) if rng.random() > 0.1 else 0
                at = min(len(POOL) - 1, max(0, at + step))
                bar.append((v, POOL[at]))
        bars.append(bar)
    return bars


def events(bars):
    out, q = [], 0.0
    for bar in bars:
        for v, note in bar:
            if note:
                out.append({"q": round(q, 6), "len": 4 / v, "string": note[0], "fret": note[1], "midi": note[2]})
            q += 4 / v
    return out


def write_tab(bars, path, changed=None, second=None):
    """changed maps an event index to a semitone offset written into the tab only.
    second is the bars of a second guitar, written 12 frets higher on its own track."""
    song = gp.Song()
    song.title, song.tempo = "Test piece", BPM
    track = song.tracks[0]
    track.name = "Guitar"
    track.channel.instrument = 27
    for n in range(2, BARS + 1):
        header = gp.MeasureHeader(number=n, start=960 + (n - 1) * 3840)
        song.measureHeaders.append(header)
        track.measures.append(gp.Measure(track, header))
    fill(track, bars, changed, 0)
    if second:
        two = gp.Track(song, number=2, name="Guitar 2")
        two.channel = gp.MidiChannel(channel=2, effectChannel=3, instrument=27)
        two.measures = [gp.Measure(two, h) for h in song.measureHeaders]
        song.tracks.append(two)
        fill(two, second, None, 12)
    gp.write(song, str(path))


def fill(track, bars, changed, up):
    i = 0
    for bar, measure in zip(bars, track.measures):
        voice = measure.voices[0]
        voice.beats = []
        for v, note in bar:
            beat = gp.Beat(voice, duration=gp.Duration(value=v))
            if note is None:
                beat.status = gp.BeatStatus.rest
            else:
                string, fret = note[0], note[1] + up
                if changed and i in changed:
                    fret = note[2] + changed[i] - OPEN[string]
                    assert 0 <= fret <= 12, (i, fret)
                beat.status = gp.BeatStatus.normal
                beat.notes.append(gp.Note(beat, value=fret, string=string, type=gp.NoteType.normal))
                i += 1
            voice.beats.append(beat)


def render(ev, shifts, vels, path, program=27, drums=False, second=None):
    """Write the events as MIDI with each onset moved by shifts[i] seconds, then render it to WAV.
    second is (events, shifts, velocities) of a second guitar."""
    spq, tick = 60 / BPM / RATE, 0.5 / 960
    msgs = []
    for ch, (ev, shifts, vels) in enumerate([(ev, shifts, vels)] + ([second] if second else [])):
      for i, e in enumerate(ev):
          t = LEAD + e["q"] * spq + shifts[i]
          nxt = LEAD + ev[i + 1]["q"] * spq + shifts[i + 1] if i + 1 < len(ev) else t + 1.0
          off = max(t + 0.06, min(t + e["len"] * spq, nxt) - 0.012)
          e["t"] = t
          msgs += [(t, 1, mido.Message("note_on", channel=ch, note=e["midi"], velocity=vels[i])),
                   (off, 0, mido.Message("note_off", channel=ch, note=e["midi"]))]
    if drums:
        for b in range(BARS * 8):
            t = LEAD + b / 2 * spq
            hits = [(42, 70)] + ([(36, 110)] if b % 4 == 0 else []) + ([(38, 105)] if b % 4 == 2 else [])
            for key, vel in hits:
                msgs += [(t, 1, mido.Message("note_on", channel=9, note=key, velocity=vel)),
                         (t + 0.1, 0, mido.Message("note_off", channel=9, note=key))]
    mid, tr, now = mido.MidiFile(ticks_per_beat=960), mido.MidiTrack(), 0
    mid.tracks.append(tr)
    tr.append(mido.MetaMessage("set_tempo", tempo=500000))
    tr.append(mido.Message("program_change", channel=0, program=program))
    tr.append(mido.Message("program_change", channel=1, program=program))
    for t, _, m in sorted(msgs, key=lambda x: (x[0], x[1])):
        k = round(t / tick)
        tr.append(m.copy(time=k - now))
        now = k
    midi = path.with_suffix(".mid")
    mid.save(midi)
    bank = next((b for b in BANKS if Path(b).exists()), None)
    if not bank:
        sys.exit("No General MIDI sound bank found. Install fluid-soundfont-gm.")
    subprocess.run(["fluidsynth", "-ni", "-g", "0.7", "-r", "44100", "-F", str(path), bank, str(midi)],
                   check=True, capture_output=True)
    midi.unlink()


def main():
    OUT.mkdir(exist_ok=True)
    bars = piece()
    base = events(bars)
    n, rng = len(base), random.Random(11)
    frac = [round(e["q"] % 1, 3) for e in base]
    flat, even = [0.0] * n, [90] * n
    write_tab(bars, OUT / "piece.gp5")
    # three single notes that the tab writes at another pitch than the recording plays
    wrong, used = {}, set()
    for i in range(10, n - 10):
        if len(wrong) == 3:
            break
        d = [1, -2, 2][len(wrong)]
        near = {base[j]["midi"] for j in (i - 1, i + 1)}
        fret = base[i]["midi"] + d - OPEN[base[i]["string"]]
        if base[i]["len"] >= 0.5 and base[i]["midi"] not in near and base[i]["midi"] + d not in near \
                and 0 <= fret <= 12 and all(abs(i - u) > 12 for u in used):
            wrong[i] = d
            used.add(i)
    write_tab(bars, OUT / "piece-wrong.gp5", wrong)
    cases = {
        "straight": dict(shift=flat, vel=even),
        "swing": dict(shift=[0.030 if f == 0.5 else 0.0 for f in frac], vel=even),
        "random": dict(shift=[max(-0.04, min(0.04, rng.gauss(0, 0.018))) for _ in range(n)], vel=even),
        "push": dict(shift=[-0.030 if e["q"] % 4 == 0 else 0.0 for e in base],
                     vel=[118 if e["q"] % 4 in (1, 3) else 80 for e in base]),
        "random-drums": dict(shift=None, vel=even, drums=True),
        "random-overdrive": dict(shift=None, vel=even, program=29),
        "wrong": dict(shift=flat, vel=even, tab="piece-wrong.gp5", wrong=wrong),
    }
    # two guitars at once: the first swings its offbeats, the second, an octave higher, pushes its downbeats
    bars2 = piece(21)
    base2 = [dict(e, midi=e["midi"] + 12) for e in events(bars2)]
    write_tab(bars, OUT / "piece-duo.gp5", second=bars2)
    cases["duo"] = dict(shift=cases["swing"]["shift"], vel=even, tab="piece-duo.gp5",
                        second=(base2, [-0.030 if e["q"] % 4 == 0 else 0.0 for e in base2], [90] * len(base2)))
    truth = {}
    for name, c in cases.items():
        shift = c["shift"] or cases["random"]["shift"]
        ev = [dict(e) for e in base]
        render(ev, shift, c["vel"], OUT / f"{name}.wav", c.get("program", 27), c.get("drums", False), c.get("second"))
        truth[name] = {"tab": c.get("tab", "piece.gp5"), "wav": f"{name}.wav",
                       "wrong": {str(k): v for k, v in c.get("wrong", {}).items()},
                       "events": [{"q": e["q"], "midi": e["midi"], "t": round(e["t"], 5), "shift": shift[i], "vel": c["vel"][i]}
                                  for i, e in enumerate(ev)]}
        if c.get("second"):
            ev2, sh2, _ = c["second"]
            truth[name]["second"] = [{"q": e["q"], "midi": e["midi"], "t": round(e["t"], 5), "shift": sh2[i]} for i, e in enumerate(ev2)]
        print(f"{name:>18}: {len(ev)} notes")
    (OUT / "truth.json").write_text(json.dumps(truth))


if __name__ == "__main__":
    main()
