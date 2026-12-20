"""Pack the outside music tracks for the game.

Each track in assets-src/music (not kept in the repo) is evened out in
loudness, encoded as MP3, scrambled, and written to public/music/<id>.txt
as base64 text, so neither the repo nor the site holds a playable audio
file. The game unscrambles it in the browser before decoding. This keeps
the music from being grabbed as a file; it is not encryption.

Run from the project root:  python3 tools/pack_music.py
"""

import base64
import os
import struct
import subprocess
import sys
import tempfile
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets-src', 'music')
OUT = os.path.join(ROOT, 'public', 'music')

# id, source file, loudness target (LUFS). The menus sit a little lower.
# All five are by Juhani Junkala (CC0): "5 Chiptunes (Action)" and
# "4 Chiptunes (Adventure)" from opengameart.org, the OGGs turned to WAV.
TRACKS = [
    ('theme', 'ending.wav', -16),
    ('menu', 'stage-select.wav', -18),
    ('lunch', 'stage-1.wav', -16),
    ('recess', 'stage-2.wav', -16),
    ('clear', 'title-screen.wav', -16),
]

MAGIC = b'PJPM'
# Must match KEY in src/audio/tracks.ts.
KEY = b'tsubu-soft-1999-picnic-2000-pip!'


def scramble(data: bytes) -> bytes:
    k = len(KEY)
    return bytes(b ^ KEY[i % k] ^ (i * 31 & 0xFF) for i, b in enumerate(data))


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    for tid, name, lufs in TRACKS:
        src = os.path.join(SRC, name)
        if not os.path.exists(src):
            sys.exit(f'missing {src}')
        with wave.open(src) as w:
            rate, frames = w.getframerate(), w.getnframes()
        with tempfile.TemporaryDirectory() as tmp:
            mp3 = os.path.join(tmp, 'out.mp3')
            subprocess.run(
                [
                    'ffmpeg', '-v', 'error', '-y', '-i', src,
                    '-af', f'loudnorm=I={lufs}:TP=-1.5:LRA=11',
                    '-ar', str(rate),
                    '-c:a', 'libmp3lame', '-b:a', '96k', mp3,
                ],
                check=True,
            )
            data = open(mp3, 'rb').read()
        head = MAGIC + struct.pack('<II', frames, rate)
        path = os.path.join(OUT, f'{tid}.txt')
        with open(path, 'w') as f:
            f.write(base64.b64encode(head + scramble(data)).decode('ascii'))
        print(f'{tid}: {name} -> {os.path.relpath(path, ROOT)} ({len(data) // 1024} KB)')


if __name__ == '__main__':
    main()
