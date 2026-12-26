# Riff fretboard map

Riff fretboard map is a single-page web app that plays a guitar tab file and shows it on a fretboard. Each note lights up as it plays, colored by its place in the scale and labeled with a suggested fretting finger. The app also shows where your hand sits on the neck, how a repeated riff lines up with the bar lines and drums, and which notes and positions a section uses most.

The app runs entirely in your browser. The tab file that you open stays on your device.

![The app playing its built-in sample riff, with a finger number on the active note](docs/screenshot.png)

## Contents

- [Features](#features)
- [Quickstart](#quickstart)
- [Get a tab file](#get-a-tab-file)
- [Use the app](#use-the-app)
- [Compare with Soundslice](#compare-with-soundslice)
- [How the app works](#how-the-app-works)
- [Fingering model](#fingering-model)
- [Best practices](#best-practices)
- [Testing and known limitations](#testing-and-known-limitations)
- [Project layout](#project-layout)
- [Credits and licenses](#credits-and-licenses)

## Features

The following table lists what the app shows and does:

| Feature | Description |
| --- | --- |
| Fretboard | Lights up each note as it plays. Faint dots mark every position that the section uses. A larger dot means that the position is used more often. |
| Suggested fingering | Labels every note with a finger: 1 index, 2 middle, 3 ring, 4 little, and 0 for an open string. The app chooses fingers for the least effort across the whole part. |
| Hand position | Outlines the four frets under your hand with a dashed box. The box moves at each position shift. |
| Scale colors | Colors each note by its distance from a root note that you can change. |
| Tab strip | Shows the tab with a moving cursor. To jump to a note, select it. |
| Beat grid | Shows the part together with the cymbal, snare, and kick hits and the bar lines. Marks each start of the most repeated phrase. |
| Playback | Plays the full band, one part with drums, one part alone, or no sound, at 25%, 50%, 75%, or 100% speed. Plays the whole song or one section, with optional looping. |
| Recording sync | Plays an audio file that you own and moves the fretboard in time with it. |
| Statistics | Counts position shifts and lists the most used hand positions and notes in the section. |

## Quickstart

The app consists of static files and has no build step. You must serve the files from a web server. If you open `index.html` directly from a folder, the browser blocks the sound bank and the audio engine.

### Run the app on your computer

To serve the app from your computer, do the following:

1. Clone the repository and start a web server:

   ```bash
   git clone https://github.com/YOUR_ACCOUNT/riff-fretboard-map.git
   cd riff-fretboard-map
   python3 -m http.server 8000
   ```

   Replace `YOUR_ACCOUNT` with the GitHub account that owns the repository.

2. In a browser, go to `http://localhost:8000`.

### Host the app with GitHub Pages

To publish the app at a web address, do the following:

1. In the repository on GitHub, go to **Settings** > **Pages**.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Select the `main` branch and the `/ (root)` folder, and then select **Save**.
4. After about two minutes, go to the address that GitHub shows on the same page.

A GitHub Pages site is public even if the repository is private, unless your GitHub plan supports private sites. The repository contains no tab files or recordings.

## Get a tab file

The app doesn't include songs and doesn't download tabs. You supply the file.

The app reads the following formats:

- **Guitar Pro 7 and 8 (`.gp`)**: tested.
- **Guitar Pro 3 through 6 (`.gp3`, `.gp4`, `.gp5`, `.gpx`) and MusicXML**: read by the same library, but not tested with this app.

Use a Guitar Pro file when you can. A Guitar Pro file stores the string and fret of every note. A MIDI file stores only pitch and timing, so the app would have to guess the positions.

You can export a Guitar Pro file from a tab editor such as Guitar Pro, TuxGuitar, or MuseScore, or you can download one from a tab site.

### Download a Guitar Pro file from a tab site

Most large tab sites follow the same pattern. This procedure uses [Ultimate Guitar](https://www.ultimate-guitar.com) as the example. The procedure was verified with a free account in December 2026.

To download a file, do the following:

1. On the tab site, search for the song and the artist.
2. In the results, select a version whose type is **Guitar Pro**. Don't select versions marked **Official** or **Pro**, because these usually require a paid plan. If there are several versions, select the one with the most ratings.
3. Log in to your account.
4. If the site shows an offer for a paid plan, close the offer.
5. At the end of the tablature, select the download button. On Ultimate Guitar, the button is **Download (gp)**, and it precedes the **Rating** section.
6. Optional: If the page doesn't show a download button, switch to the desktop version of the page, and then repeat the previous step.

The following table shows how to switch to the desktop version of a page and where the browser saves the file:

| Device | Switch to the desktop version | Location of the downloaded file |
| --- | --- | --- |
| Computer | Not needed | The **Downloads** folder |
| iPhone or iPad with Safari | At the left end of the address bar, tap the page menu, and then tap **Request Desktop Website** | The **Files** app, in **Downloads** |
| Android device with Chrome | In the browser menu, turn on **Desktop site** | The **Downloads** folder or the **Files** app |

If the link opens the tab site's own app, paste the address into your browser instead.

Download the file yourself with the site's download button, and follow the site's terms. Don't automate the download, and don't copy the tab from the page.

Tabs written by users vary in accuracy. Before you rely on the analysis, listen to a few bars and compare them with the song.

Keep tab files and recordings out of the repository. The `.gitignore` file excludes the common file types.

## Use the app

To play a tab file, do the following:

1. Select **Open a tab file**, and then choose your file. The browser stores the file so that the app can reopen it on your next visit.
2. Wait until the playback button reads **Play**. The first visit downloads a sound bank of about 14 MB.
3. In the **Part** list, select the instrument that you want to study.
4. Select **Play**. The app plays the whole song from the first bar.

The following table describes the other controls:

| Control | Description |
| --- | --- |
| **Section** | Limits playback to one section of the song. |
| **Loop** | Repeats the selected section or the whole song. |
| **Speed** | Slows playback to 75%, 50%, or 25%. |
| **Previous note** and **Next note** | Move through the part one note at a time. |
| **Hear** | Selects what you hear: the full band, the part with drums, the part alone, no sound, or your recording. |
| **Colors measured from** | Sets the root note for the colors. The app estimates the root from the notes. |
| **Number on each note** | Shows either the finger to use or the scale degree. |
| Beat grid | To move through the song, drag the grid sideways. |

### Play a real recording

Playback uses sampled instruments, so it's a practice track and doesn't sound like the original record. To hear the original, use an audio file that you own.

To make the fretboard follow a recording, do the following:

1. Under **Play the real recording**, select **Choose an audio file**, and then choose the file.
2. To move the fretboard to a note that you can recognize in the recording, such as the first note of a riff, select **Next note** until the fretboard shows that note.
3. Start the recording in the audio player. When you hear the note, select **Match this note now**.
4. Select **Play**. The app plays your recording, and the fretboard follows it.
5. Optional: If the fretboard and the recording drift apart later in the song, repeat steps 2 and 3 at a later note.

### Troubleshoot missing sound

If you don't hear anything, check the following:

- On an iPhone or iPad, turn off Silent mode. Silent mode mutes audio from web pages.
- On any phone, turn up the media volume, and make sure that the sound isn't going to a Bluetooth device.
- Make sure that the playback button reads **Play** or **Pause**, which means that the sounds have loaded.
- Make sure that **Hear** isn't set to **No sound**.

## Compare with Soundslice

[Soundslice](https://www.soundslice.com) is a commercial tab player that has its own fretboard view. When you open the same file in Soundslice, you get a reference for the notes, the timing, and the sound:

- If both players sound wrong, the tab file is at fault.
- If only this app sounds wrong, the fault is in this app.

This procedure was verified with a free Soundslice account in December 2026.

To view the file in the Soundslice player, do the following:

1. Create a Soundslice account, and then log in.
2. Import the Guitar Pro file. Import the file itself, not a MusicXML export of it.
3. If the file opens in the editor, switch to the player:
   - On a phone, select the **•••** menu, and then select **Hide editor**.
   - On a larger screen, set the **Viewing / Editing** switch to **Viewing**.
4. To show the fretboard, open the player settings, and then turn on **Fretboard**.
5. In the player settings, under **Instruments**, show only the part that you want to study.
6. Select **Play**.

If the fretboard doesn't show notes, check the following:

- If the fretboard is gray and you're in the editor, you're looking at the note entry tool. To hide it, select **Touch Input**, and then switch to the player.
- If the part rests or plays only muted notes at the start of the song, the fretboard stays empty until the first fretted note. Move to a later bar.

To hear the original recording in Soundslice, attach a YouTube video of the song, and then sync it by tapping on the downbeats. As of December 2026, the free plan includes Guitar Pro import and YouTube sync. MP3 upload and automatic syncing require a paid plan. For the latest terms, see the [Soundslice plans page](https://www.soundslice.com/plans/).

The following table lists what to compare and what a difference means:

| Compare | If the two players differ |
| --- | --- |
| Notes and frets | The two players read the file differently. Note the bar number. |
| Timing and tempo | The players handle a tempo change or a repeat differently. |
| Sound of each part | The sound bank or the mix in this app is at fault. To confirm, play the part alone in both players. |
| Fretboard positions | Positions must match, because both players show the strings and frets from the tab. |

## How the app works

All of the app's code is in `index.html`, written as plain JavaScript with no framework.

The following table describes each stage:

| Stage | Description |
| --- | --- |
| Read | The [alphaTab](https://alphatab.net) library reads the tab file and builds a score. |
| Convert | The `fromScore` function converts the score into a list of notes for each part. Each note has a time, a length, a string, a fret, a pitch, and flags for bends, slides, and hammer-ons. |
| Play | The alphaTab player plays the score through the FluidR3 Mono sound bank. The app reads the player's position and moves the fretboard, the beat grid, and the tab cursor to match. |
| Mix | The `applyHear` function balances the parts. In this sound bank, overdriven guitars are about 22 dB quieter than the drums, so the function raises the guitars and lowers the drums and bass. |
| Finger | The `fingering` function assigns a finger to every fretted note. For details, see [Fingering model](#fingering-model). |
| Analyze | The `motif` function finds the most repeated phrase and where each repeat starts in the bar. The `handsOf` function lists hand positions. The `guessRoot` function estimates the root note. |
| Draw | The app redraws the fretboard and the beat grid on every animation frame during playback. |
| Store | The browser stores the last tab file and recording in IndexedDB. The app doesn't send them to a server. |

## Fingering model

The app keeps the strings and frets from the tab and chooses only the finger for each note. It assigns a cost to every candidate fingering and selects the sequence with the lowest total cost across the whole part. Because the app evaluates the whole sequence, an early choice accounts for the notes that follow.

The following table lists the costs:

| Rule | Cost |
| --- | --- |
| Finger | Index 0, middle 0, ring 0.1, little 0.4 |
| Stretch outside the four frets under the hand | 1.2 when the index finger reaches back, 1.6 when the little finger reaches forward |
| Bend of a half step or more | Ring 0, middle 0.4, little 1.2, index 1.5 |
| Position shift | The distance in frets plus 0.8, multiplied by a factor for the time between the notes: 1 for less than 0.4 seconds, 0.6 for 0.4 to 1 second, and 0.3 for more than 1 second |
| Slide | 0.1 if one finger plays both notes. Otherwise, the shift cost plus 4. |
| Hammer-on or pull-off | An added 5 if one finger plays both notes, and an added 2 if the hand shifts |
| Barre | With the index finger, 0.3 plus 0.1 for each string spanned. With another finger, 0.5, and the barre can cover no more than three adjacent strings. |
| Roll of one finger to an adjacent string at the same fret, in a fast passage | 0.3 |

The app also rejects chord shapes that you can't play:

- A higher-numbered finger can't fret a lower fret than a lower-numbered finger.
- A barre can't span a string that must sound open or at a lower fret.

The costs are starting values, not measurements taken from players. To suit your hand, change the values in the `shapes` and `fingering` functions. For example, to get more three-finger blues fingering, raise the cost of the little finger.

## Best practices

Follow these guidelines when you extend the app or build a similar one.

### Sound

- Use an established playback engine and a recorded sound bank. A custom tone generator or a small sample set can play the correct pitches and timing and still not sound like a band.
- Measure the mix. To find out whether a sound bank is balanced, render each part alone and compare the levels.
- Treat sampled playback as a practice track. Only the original recording sounds like the record, so give people a way to sync a recording that they own.

### Data

- Read the notes from a file that the person supplies. Don't copy tabs from websites, because copying conflicts with most sites' terms and with copyright.
- Prefer Guitar Pro files to MIDI files, because Guitar Pro files store the string and fret.
- Keep copyrighted tabs and recordings out of the repository and out of any hosted copy of the app.
- Keep the person's file on their device.

### Defaults and wording

- Open on the whole song from the first bar, with looping off. An app that opens on one looping section appears to be broken.
- Identify computed results as computed. The app calculates the fingering, the hand positions, and the root note. They don't come from the transcriber or from the original player.
- State what an analysis depends on. For example, where a riff starts in the bar depends on where the transcriber placed the bar lines.

### Testing

- Check results against known facts. For example, compare each note's pitch with its string and fret, and compare the song's length with the published length.
- Test on the target device. A desktop browser set to a phone-sized window doesn't reproduce problems such as a phone's silent setting muting web audio.
- Before you change code in response to a problem report, identify the symptom: no sound, wrong notes, wrong tone, or playback that stops early.

## Testing and known limitations

The following behavior is verified:

- With one Guitar Pro 8 file that has six parts and 192 bars, every fretted note's pitch equals its string tuning plus its fret, and the computed song length matches the published length.
- In desktop Chromium at a phone-sized window, playback speed, looping, section changes, single-note movement, tab selection, and the listening modes work.
- With a synthetic recording, recording sync stays within about 11 milliseconds.
- On an iPhone, the app opens a file and plays it.

The app has the following limitations:

- Players haven't validated the fingering output.
- Files that contain repeats or alternate endings aren't tested.
- The mix is tuned for the FluidR3 Mono sound bank and for overdriven and distortion guitars. Other instruments keep the levels from the tab file.
- The vocal line plays on the instrument that the tab file assigns, which is often a wind instrument.
- The first visit downloads about 16 MB.
- The app doesn't align a recording automatically. You match notes by listening.

## Project layout

The following table describes the files in the repository:

| Path | Description |
| --- | --- |
| `index.html` | The app: layout, styles, and script |
| `alphaTab.min.js` | alphaTab 1.9.0, which reads tab files, draws the tab, and plays it |
| `FluidR3Mono_GM.sf3` | The General MIDI sound bank, about 14 MB |
| `font/Bravura.woff2` | The music font that alphaTab uses |
| `licenses/` | License texts for the bundled components |
| `docs/screenshot.png` | The screenshot in this document |

The page loads its text fonts from Google Fonts. If the fonts aren't available, the page uses system fonts.

## Credits and licenses

The repository bundles the following components:

| Component | Author | License |
| --- | --- | --- |
| [alphaTab](https://alphatab.net) | Daniel Kuschny and contributors | MPL 2.0 |
| FluidR3 Mono GM sound bank | Frank Wen (original) and Michael Cowgill (mono version), with instruments by Ethan Winer and Michael Schorsch | MIT |
| Bravura music font | Steinberg | SIL Open Font License 1.1 |

The full license texts are in the `licenses/` folder.

The app's own code in `index.html` has no license. Before you invite others to reuse the code, add a `LICENSE` file.

Song tabs and recordings belong to their owners and aren't part of this repository.
