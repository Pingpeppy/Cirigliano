#!/usr/bin/env python3
"""Voices A walk through Cirigliano with ElevenLabs.

Only Python's standard library is used. Text comes from lines.json beside this file.
It asks for your ElevenLabs API key once (hidden) and saves it in ~/.config/cirigliano-narration, then lists
the voices in your My Voices and asks which to use. Names or list numbers also work as options.

Commands:
  python3 narrate.py sample     the oval tower story: your English pick(s) in English, your Italian picks in Italian -> sample/
  python3 narrate.py key        only ask for the key and save it
  python3 narrate.py all        every clip -> audio/en, audio/it and audio/narration.json
                                                  clips whose text and settings haven't changed are skipped
Options: --model (default eleven_multilingual_v2; try eleven_v3 for a more dramatic read)
         --speed (default 0.95)  --stability (default 0.5, lower is more expressive)
"""
import argparse, getpass, hashlib, json, os, sys, time, urllib.error, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
API = 'https://api.elevenlabs.io/v1/text-to-speech/'
FORMAT = 'mp3_44100_64'
SAMPLE_STORY = 'stop5'                     # The oval tower

KEYFILE = os.path.expanduser('~/.config/cirigliano-narration/elevenlabs-key')
_key = None
def key():
    """From ELEVENLABS_API_KEY, else the saved key file, else asked once (hidden) and saved for next time."""
    global _key
    if _key:
        return _key
    _key = os.environ.get('ELEVENLABS_API_KEY', '').strip()
    if not _key and os.path.exists(KEYFILE):
        with open(KEYFILE) as f:
            _key = f.read().strip()
    if not _key:
        _key = getpass.getpass('Paste your ElevenLabs API key (it stays hidden), then press Enter: ').strip()
        if not _key:
            sys.exit('No key given.')
        os.makedirs(os.path.dirname(KEYFILE), exist_ok=True)
        fd = os.open(KEYFILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, 'w') as f:
            f.write(_key)
        print('Key saved in', KEYFILE, '(only your user can read it).')
    return _key

def my_voices():
    req = urllib.request.Request('https://api.elevenlabs.io/v1/voices', headers={'xi-api-key': key()})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return [(v['name'], v['voice_id']) for v in json.load(r)['voices']]
    except urllib.error.HTTPError as e:
        sys.exit(f'ElevenLabs said {e.code} when listing your voices:\n{e.read().decode(errors="replace")[:500]}')

def resolve(given, prompt):
    """Voice names or IDs, comma separated. With none given, list My Voices and ask."""
    voices = my_voices()
    if not given:
        for i, (n, _) in enumerate(voices, 1):
            print(f'  {i:2}. {n}')
        given = input(prompt).strip()
    out = []
    for g in [x.strip() for x in given.split(',') if x.strip()]:
        if g.isdigit() and 1 <= int(g) <= len(voices):
            out.append(voices[int(g) - 1]); continue
        hit = [v for v in voices if g.lower() in v[0].lower()] or [v for v in voices if v[1] == g]
        if len(hit) != 1:
            sys.exit(f'"{g}" matches {len(hit)} of your voices. Use its number from the list instead.')
        out.append(hit[0])
    if not out:
        sys.exit('No voice picked.')
    return out

def speak(text, voice, a, prev='', nxt=''):
    body = {'text': text, 'model_id': a.model,
            'voice_settings': {'stability': a.stability, 'similarity_boost': 0.75, 'style': 0,
                               'use_speaker_boost': True, 'speed': a.speed}}
    if prev: body['previous_text'] = prev
    if nxt: body['next_text'] = nxt
    data = json.dumps(body).encode()
    url = API + urllib.parse.quote(voice) + '?output_format=' + FORMAT
    for attempt in range(5):
        req = urllib.request.Request(url, data=data, method='POST',
                                     headers={'xi-api-key': key(), 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors='replace')
            if e.code in (429, 500, 502, 503, 504) and attempt < 4:
                time.sleep(2 ** attempt)
                continue
            sys.exit(f'ElevenLabs said {e.code} for voice {voice}:\n{msg[:800]}')
        except urllib.error.URLError as e:
            if attempt < 4:
                time.sleep(2 ** attempt)
                continue
            sys.exit(f'Could not reach ElevenLabs: {e}')

def story_clips(lines, voice, a):
    """Each line on its own, told what comes before and after so the read flows."""
    for i, t in enumerate(lines):
        yield i, t, speak(t, voice, a, ' '.join(lines[:i])[-400:], ' '.join(lines[i + 1:])[:400])

def load():
    with open(os.path.join(HERE, 'lines.json'), encoding='utf-8') as f:
        return json.load(f)['stories']

def chars(stories):
    return sum(len(t) for s in stories for l in ('en', 'it') for t in s[l])

def sample(args):
    story = next(s for s in load() if s['id'] == SAMPLE_STORY)
    out = os.path.join(HERE, 'sample')
    os.makedirs(out, exist_ok=True)
    en = resolve(args.voices, 'Number of the English voice (or several, with commas): ')
    it = resolve(args.voices_it, 'Numbers of the voices to try in Italian, with commas: ')
    runs = [(v, 'en') for v in en] + [(v, 'it') for v in it]
    for v, lang in runs:
        # one request per line, joined into one file (MP3 frames play back to back)
        audio = b''.join(c for _, _, c in story_clips(story[lang], v[1], args))
        safe = ''.join(ch for ch in v[0] if ch.isalnum() or ch in ' -_').strip().replace(' ', '-')[:40]
        path = os.path.join(out, f'oval-tower-{lang}-{safe}.mp3')
        with open(path, 'wb') as f:
            f.write(audio)
        print('wrote', os.path.relpath(path, HERE))
    print(f'Done. About {sum(sum(len(t) for t in story[l]) for _, l in runs):,} credits used.')

def all_clips(args):
    stories = load()
    n = chars(stories)
    print(f'{sum(len(s["en"]) for s in stories) * 2} clips, {n:,} characters (about the same number of credits; Starter has 30,000 a month).')
    if not args.yes and input('Go ahead? [y/N] ').strip().lower() != 'y':
        return
    en = resolve(args.voice, 'Number of the English voice: ')[0]
    it = resolve(args.voice_it, 'Number of the Italian voice: ')[0]
    args.voice, args.voice_it = en[1], it[1]
    print(f'English: {en[0]}   Italian: {it[0]}')
    root = os.path.join(HERE, 'audio')
    mpath = os.path.join(root, 'narration.json')
    old = {}
    if os.path.exists(mpath):
        with open(mpath, encoding='utf-8') as f:
            old = json.load(f).get('hash', {})
    manifest = {'voice': {'en': args.voice, 'it': args.voice_it or args.voice}, 'model': args.model, 'speed': args.speed, 'stability': args.stability, 'clips': {'en': {}, 'it': {}}, 'hash': {}}
    done = skipped = 0
    for lang in ('en', 'it'):
        voice = args.voice_it if lang == 'it' and args.voice_it else args.voice
        os.makedirs(os.path.join(root, lang), exist_ok=True)
        for s in stories:
            files = []
            lines = s[lang]
            for i, text in enumerate(lines):
                name = f'{s["id"]}-{i}.mp3'
                rel = f'{lang}/{name}'
                h = hashlib.sha1(f'{voice}|{args.model}|{args.speed}|{args.stability}|{text}'.encode()).hexdigest()[:12]
                manifest['hash'][rel] = h
                files.append(name)
                path = os.path.join(root, lang, name)
                if old.get(rel) == h and os.path.exists(path):
                    skipped += 1
                    continue
                with open(path, 'wb') as f:
                    f.write(speak(text, voice, args, ' '.join(lines[:i])[-400:], ' '.join(lines[i + 1:])[:400]))
                done += 1
                print('wrote', rel)
                time.sleep(0.15)
            manifest['clips'][lang][s['id']] = files
    with open(mpath, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=1)
    size = sum(os.path.getsize(os.path.join(dp, x)) for dp, _, fs in os.walk(root) for x in fs)
    print(f'Done: {done} new, {skipped} unchanged, {size / 1e6:.1f} MB in audio/.')

p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
sub = p.add_subparsers(dest='cmd', required=True)
a = sub.add_parser('sample'); a.add_argument('--voices'); a.add_argument('--voices-it')
b = sub.add_parser('all'); b.add_argument('--voice'); b.add_argument('--voice-it'); b.add_argument('--yes', action='store_true')
for x in (a, b):
    x.add_argument('--model', default='eleven_multilingual_v2')
    x.add_argument('--speed', type=float, default=0.95)
    x.add_argument('--stability', type=float, default=0.5)
sub.add_parser('key', help='only ask for the API key and save it')
args = p.parse_args()
if args.cmd == 'key':
    if os.path.exists(KEYFILE): os.remove(KEYFILE)
    os.environ.pop('ELEVENLABS_API_KEY', None); key(); print('Key ready.')
else:
    sample(args) if args.cmd == 'sample' else all_clips(args)
