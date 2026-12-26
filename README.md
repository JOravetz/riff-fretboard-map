# Riff fretboard map

A single-page web app that plays a guitar tab file and shows it on a fretboard. Each note lights up as it plays, colored by its place in the scale and labeled with a suggested fretting finger. The app also shows where the hand sits on the neck, how a repeated riff lines up against the bar lines and drums, and which notes and positions a section uses most.

Everything runs in the browser. The tab file you open stays on your device and is not uploaded.

![The app showing its built-in sample riff](docs/screenshot.png)

## Contents

- [Features](#features)
- [Quick start](#quick-start)
- [Getting a tab file](#getting-a-tab-file)
- [Comparing with Soundslice](#comparing-with-soundslice)
- [Using the app](#using-the-app)
- [How it works](#how-it-works)
- [The fingering model](#the-fingering-model)
- [Best practices](#best-practices)
- [Testing and known limits](#testing-and-known-limits)
- [Project layout](#project-layout)
- [Credits and licenses](#credits-and-licenses)

## Features

| Feature | What it does |
| --- | --- |
| Fretboard | Lights up each note as it plays. Faint dots show every position the section uses, larger where a position is used more. |
| Suggested fingering | Puts a finger number on every note (1 index, 2 middle, 3 ring, 4 little, 0 open), chosen for least effort across the whole part. |
| Hand position | A dashed box marks the four frets under the hand and moves at each position shift. |
| Scale colors | Colors each note by its distance from a root note you can change (root, third, flat five, fifth, seventh, other). |
| Tab strip | Shows the tab with a moving cursor. Tap a note to jump to it. |
| Beat grid | Shows the part above the cymbal, snare and kick hits, with bar lines, and marks each start of the strongest repeated phrase. |
| Playback | Full band, one part with drums, one part alone, or silent. Speeds of 25%, 50%, 75% and 100%. Whole song or one section, with optional looping. |
| Your own recording | Plays an audio file you own and makes the fretboard follow it, after you match one or two notes by ear. |
| Statistics | Counts position shifts and lists the most-used hand positions and notes for the section. |

## Quick start

The app is static files, with no build step. It must be served by a web server. Opened directly from a folder (`file://`), the browser blocks the sound bank and the audio engine.

### Run it on your computer

```bash
git clone https://github.com/<your-account>/riff-fretboard-map.git
cd riff-fretboard-map
python3 -m http.server 8000
```

Then open `http://localhost:8000` in a browser.

### Host it with GitHub Pages

1. In the repository, open **Settings**, then **Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Choose the `main` branch and the `/ (root)` folder, then save.
4. Open the address GitHub shows after a minute or two.

GitHub Pages sites are public even when the repository is private, unless your plan supports private Pages. The repository holds no tab files or recordings, so nothing copyrighted is published.

## Getting a tab file

The app does not include any songs and does not download tabs. You supply the file.

- **Supported:** Guitar Pro 7 and 8 (`.gp`) is tested. Older Guitar Pro files (`.gp3`, `.gp4`, `.gp5`, `.gpx`) and MusicXML go through the same reader but have not been tested here.
- **Preferred format:** Guitar Pro. It stores the string and fret of every note, so nothing has to be guessed. MIDI stores only pitch and timing.
- **Where to get one:** export it from a tab editor you use (Guitar Pro, TuxGuitar, MuseScore), or use a tab site's own download button under that site's terms.
- **Check accuracy:** user-made tabs vary. Check a few bars by ear before relying on the analysis.

### Example: downloading a Guitar Pro file from a tab site

Most large tab sites follow the same pattern. The steps below name [Ultimate Guitar](https://www.ultimate-guitar.com), where the test file for this project was downloaded on an iPhone with a free account in December 2026. Sites change, so treat button names as a guide.

1. Search the site for the song and artist.
2. Choose a version whose type is **Guitar Pro**. Skip versions marked **Official** or **Pro**, which usually belong to a paid plan. Prefer the version with the most ratings.
3. Log in. A free account was enough.
4. Close any paid-plan offer without choosing a plan.
5. Scroll to the bottom of the tablature. The download button is there. On Ultimate Guitar it is **Download (gp)**, just above **Rating**. This is where it appeared in an iPhone browser.
6. If you cannot find the button, switch to the desktop version of the page and look in the same place.
7. Open the downloaded file in this app with **Open a tab file**.

Device notes:

| Device | Desktop version of the page, if needed | Where the file goes |
| --- | --- | --- |
| Computer | Already shown | The browser's **Downloads** folder |
| iPhone or iPad (Safari) | Tap the icon at the left end of the address bar, then **Request Desktop Website** | The **Files** app, under **Downloads** |
| Android (Chrome) | Open the browser menu and turn on **Desktop site** | The **Downloads** folder, or the **Files** app |

If the link opens the site's own app instead of the browser, paste the address into the browser, or use a computer.

Do this by hand with the site's own button and under the site's terms. Do not automate it or copy the tab off the page.

Keep tab files and recordings out of the repository. The `.gitignore` file excludes the common file types.

## Comparing with Soundslice

[Soundslice](https://www.soundslice.com) is a commercial tab player with its own fretboard view. Opening the same file there gives you a reference. During this project it settled a key question: Soundslice's built-in instruments sounded like the song and this app did not, which showed the fault was in this app's sound engine and not in the tab file.

These steps worked with a free account in December 2026, on an iPhone. Menus may change.

1. Create a free account at soundslice.com.
2. Import the same Guitar Pro file. Upload the Guitar Pro file itself, not a MusicXML export.
3. The file opens in the editor. Switch to the player:
   - On a phone, tap **•••** at the top left, then **Hide editor**.
   - On a larger screen, look for a **Viewing / Editing** switch at the top of the page.
4. Open the player settings with the slider icon at the bottom right, and turn on **Fretboard**. On a larger screen the fretboard button may sit in the control bar itself.
5. In the settings, under **Instruments**, show only the part you are studying.
6. Press **Play**.

If something looks wrong:

- **A gray fretboard with no notes on it** is the editor's note-entry tool, not the playback fretboard. Tap **Touch Input** to hide it, then switch to the player.
- **The fretboard stays empty at the start** when the chosen part rests or plays only muted notes in the opening bars. Move further into the song.
- **No sound on a phone:** on an iPhone, turn off Silent mode. On any phone, turn up the media volume and check that sound is not going to a Bluetooth device.

To hear the real recording in Soundslice, attach a YouTube video of the song and tap along on the downbeats to sync it. At the time of writing, the free plan included Guitar Pro import and YouTube sync, while MP3 upload and automatic syncing were paid. Check the [plans page](https://www.soundslice.com/plans/) for current terms.

**What to compare**

| Check | What a difference means |
| --- | --- |
| Notes and frets shown | The two readers disagree about the file. Report the bar number. |
| Timing and tempo | A tempo change or repeat is being handled differently. |
| Sound of each part | A sound bank or mix problem in this app. Solo the part in both to confirm. |
| Fretboard positions | Should be identical, since both show the tab's own strings and frets. |

What this app adds beyond that reference: suggested fingering, the hand-position box, scale colors, the beat grid with riff starts, and position statistics.

## Using the app

1. Tap **Open a tab file** and choose your file. The browser remembers it for next time.
2. Wait for the Play button to finish loading sounds. The sound bank is about 14 MB.
3. Choose a **Part** and press **Play**. The app opens on the whole song with looping off.
4. To practice one part, choose it under **Section** and turn **Loop** on. Lower **Speed** as needed.
5. Use **Previous note** and **Next note** to step through slowly.

Other controls:

- **Hear:** full band, this part and drums, this part only, no sound, or your own recording.
- **Colors measured from:** the root note for the colors. The app estimates it from the notes, and you can change it.
- **Number on each note:** the finger to use, or the scale degree.
- **Beat grid:** drag it sideways to move through the song.

### Playing a real recording

A tab played on sampled instruments is a practice track. It will not sound like the record. To hear the real song:

1. Under **Play the real recording**, choose an audio file you own.
2. Step the fretboard to a note you will recognize, such as the first note of a riff.
3. Play the recording and tap **Match this note now** when you hear that note.
4. Press the main **Play** button. Add a second match later in the song if the two drift apart.

### No sound

- **iPhone or iPad:** turn off Silent mode. Web audio is muted by the Silent switch.
- **Any phone:** turn up the media volume, and check that sound is not going to a Bluetooth device.
- **Any device:** wait until the Play button has finished loading sounds, and check that **Hear** is not set to **No sound**.

## How it works

| Step | What happens |
| --- | --- |
| Read | [alphaTab](https://alphatab.net) reads the tab file and builds a score. |
| Convert | `fromScore` turns the score into plain note lists per part: time, length, string, fret, pitch, bend, slide and hammer-on flags. |
| Play | alphaTab's player plays the score through the FluidR3 Mono sound bank. The app reads the player's position and moves the fretboard, beat grid and tab cursor to match. |
| Mix | The app rebalances the parts. In this sound bank the overdriven guitars measured about 22 dB quieter than the drums, which buried the riff. Guitars are raised and drums and bass lowered (see `applyHear`). |
| Finger | `fingering` assigns a finger to every fretted note in the part (see below). |
| Analyze | `motif` finds the strongest repeated phrase and where each repeat starts in the bar. `handsOf` lists hand positions. `guessRoot` estimates the root note. |
| Draw | Two canvases, the fretboard and the beat grid, are redrawn on every animation frame while playing. |
| Remember | The last tab file and recording are stored in the browser (IndexedDB). Nothing is sent to a server. |

All app code is in `index.html`, written as plain script with no framework or build step.

## The fingering model

The tab's strings and frets are kept as written. The app only chooses which finger plays each note. It scores every reasonable choice and picks the sequence with the lowest total cost over the whole part, so a choice early in a phrase takes later notes into account.

| Rule | Cost |
| --- | --- |
| Finger used | Index 0, middle 0, ring 0.1, little 0.4 |
| Stretch outside the four frets under the hand | 1.2 for the index reaching back, 1.6 for the little finger reaching up |
| Bend of a half step or more | Ring 0, middle 0.4, little 1.2, index 1.5 |
| Position shift | Distance in frets plus 0.8, multiplied by 1 if the notes are under 0.4 s apart, 0.6 if 0.4 to 1 s, and 0.3 if over 1 s |
| Slide | 0.1 if the same finger plays both notes, 4 extra otherwise |
| Hammer-on or pull-off | 5 extra if both notes use the same finger, 2 extra if the hand shifts |
| Barre | 0.3 for the index plus 0.1 per string spanned, 0.5 for other fingers, which may cover at most three neighboring strings |
| Same finger rolling to a neighboring string at the same fret, in fast passages | 0.3 |

Chords are checked for a playable shape: a higher finger never sits on a lower fret, and a barre is rejected if an open string or a lower fret must sound between its strings.

These numbers are starting values chosen by reasoning, not measured from players. Adjust them in `shapes` and `fingering` to suit your hand. For example, raise the little-finger cost to get more three-finger blues fingering.

## Best practices

These came out of building the app, including several approaches that failed first.

**Sound**

- Use a proven playback engine and a recorded sound bank. Two hand-written sound generators were tried first (computed string tones, then a small set of samples). Both produced correct pitches and timing but did not sound like a band.
- Measure the mix. Do not assume a sound bank is balanced. Rendering each part alone and comparing levels showed the guitars about 22 dB under the drums.
- Treat sampled playback as a practice track. Only the real recording sounds like the record, so offer a way to follow a recording the person owns.

**Data**

- Take the notes from a file the person supplies. Do not copy tabs off websites. That conflicts with most sites' terms and with copyright.
- Prefer Guitar Pro files over MIDI, because they carry string and fret.
- Keep copyrighted tabs and recordings out of the repository and out of any hosted copy.
- Keep the person's file on their device.

**Defaults and wording**

- Open on the whole song from bar 1 with looping off. An earlier version opened on one looping section, which looked like a fault.
- Say plainly what is computed advice. The fingering, hand positions and root note are worked out by the app, not taken from the transcriber or the original player.
- State what analysis depends on. Where a riff starts "in the bar" depends on how the transcriber drew the bar lines.

**Testing**

- Check results against known facts: every note's pitch against its string and fret, and the song's length against the published length.
- Test on the real device. Desktop browsers at phone size do not show problems such as a phone's silent setting muting web audio.
- When someone reports that it "does not work", find out which part and in what way (no sound, wrong notes, wrong tone, stops early) before changing anything.

## Testing and known limits

**Checked**

- One Guitar Pro 8 file with six parts and 192 bars: every fretted note's pitch equals its string tuning plus fret, and the computed length matches the published length of the song.
- Playback speed, looping, section changes, stepping, tapping the tab and the four listening modes, in desktop Chromium at phone size.
- Recording sync held within about 11 ms in a test with a synthetic recording.
- The app has also been used on an iPhone with the listed file.

**Limits**

- Fingering was reviewed by reading the output, not by playing it.
- Files with repeats or alternate endings are supported in code but not tested.
- Mix levels are tuned for this sound bank and for overdriven and distortion guitars. Other instruments keep the levels from the tab file.
- The vocal line plays on whatever instrument the tab file assigns, often a wind instrument.
- The first load downloads about 16 MB.
- Automatic alignment with a recording is not included. You match notes by ear.

## Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | The whole app: layout, styles and script |
| `alphaTab.min.js` | alphaTab 1.9.0, which reads tab files, draws the tab and plays it |
| `FluidR3Mono_GM.sf3` | General MIDI sound bank, about 14 MB |
| `font/Bravura.woff2` | Music font used by alphaTab |
| `licenses/` | License texts for the three bundled components |
| `docs/screenshot.png` | Screenshot used in this file |

The page loads its text fonts from Google Fonts and falls back to system fonts when offline.

## Credits and licenses

| Component | Author | License |
| --- | --- | --- |
| [alphaTab](https://alphatab.net) | Daniel Kuschny and contributors | MPL 2.0 |
| FluidR3 Mono GM sound bank | Frank Wen (original), Michael Cowgill (mono version), with instruments by Ethan Winer and Michael Schorsch | MIT |
| Bravura music font | Steinberg | SIL Open Font License 1.1 |

Full texts are in `licenses/`. No license has been chosen yet for the app's own code in `index.html`. Add a `LICENSE` file before inviting others to reuse it.

Song tabs and recordings belong to their owners and are not part of this project.
