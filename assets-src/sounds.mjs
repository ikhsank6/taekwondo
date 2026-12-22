// Makes the game's sounds with ElevenLabs. Needs ffmpeg and an API key in .env.local, see README.md.
// Run from the project root: node --env-file=.env.local assets-src/sounds.mjs [name ...]
// Only missing files are made. Name one to replace it, e.g. "kihap-2".
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, copyFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = fileURLToPath(new URL('../src/audio/sounds/', import.meta.url))
const API = 'https://api.elevenlabs.io'

/** The referee speaks Korean, as in a real match. */
const CALLS = {
  junbi: '준비!',
  sijak: '시작!',
  kalyeo: '갈려!',
  hongseung: '홍, 승!',
  cheongseung: '청, 승!',
}

const HALL = 'indoor sports hall, close microphone, no music, no voices'
const YELL = 'single short sharp martial arts kihap yell from a young adult athlete, taekwondo sparring, no music, no reverb tail'
/** `seconds` is what the API is asked for, half a second at least. */
const EFFECTS = {
  'swing-1': { seconds: 0.5, text: 'single fast whoosh of a kick cutting the air, cotton uniform snap, dry, no impact' },
  'swing-2': { seconds: 0.5, text: 'single quick light air swish of a leg kick, dry, no impact' },
  'body-1': { seconds: 0.7, text: `single hard kick landing on a padded foam chest protector, deep punchy thud with a slap, ${HALL}` },
  'body-2': { seconds: 0.7, text: `single powerful slap of a foot on a padded taekwondo body protector, ${HALL}` },
  'head-1': { seconds: 0.7, text: `single sharp kick hitting a foam helmet, bright hard smack, ${HALL}` },
  'block-1': { seconds: 0.5, text: `single forearm blocking a kick, dull short muffled smack, ${HALL}` },
  'step-1': { seconds: 0.5, text: 'single soft barefoot step on a foam sports mat, very short, dry' },
  'step-2': { seconds: 0.5, text: 'single light foot shuffle on a rubber gym mat, very short, dry' },
  'kihap-1': { seconds: 0.8, text: YELL },
  'kihap-2': { seconds: 0.8, text: `${YELL}, higher and more explosive` },
  'kihap-3': { seconds: 0.8, text: `${YELL}, lower and rougher` },
  point: { seconds: 0.6, text: 'single clean electronic scoreboard beep confirming a point, sports scoring system, dry' },
  tick: { seconds: 0.5, text: 'single short dry countdown clock beep, sports timer' },
  bell: { seconds: 2, text: 'electronic sports hall buzzer ending a round, one long blast, slight hall reverb' },
  'cheer-1': { seconds: 2, text: 'small indoor sports crowd bursting into a short cheer and applause, then fading out' },
  'cheer-2': { seconds: 2, text: 'indoor sports audience reacting with an excited ooh and quick applause, then fading out' },
  crowd: { seconds: 15, loop: true, text: 'steady quiet murmur of an audience in an indoor sports arena, distant, even level, no announcer, no music, no whistles' },
}

const key = process.env.ELEVENLABS_API_KEY
if (!key) throw new Error('ELEVENLABS_API_KEY belum diisi. Lihat bagian Suara di assets-src/README.md.')

async function request(path, body) {
  const response = await fetch(API + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`ElevenLabs ${response.status}: ${await response.text()}`)
  return response
}

let voice = process.env.ELEVENLABS_VOICE_ID
async function speak(text) {
  if (!voice) {
    const { voices } = await (await request('/v2/voices?gender=male&page_size=1')).json()
    if (!voices.length) throw new Error('Akun ini belum punya suara. Isi ELEVENLABS_VOICE_ID.')
    voice = voices[0].voice_id
    console.log(`Suara wasit: ${voices[0].name} (${voice})`)
  }
  return request(`/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    text, model_id: 'eleven_v4', language_code: 'ko',
  })
}

const effect = ({ text, seconds, loop = false }) =>
  request('/v1/sound-generation?output_format=mp3_44100_128', {
    text, loop, duration_seconds: seconds, prompt_influence: 0.6, model_id: 'eleven_text_to_sound_v3',
  })

const ffmpeg = (...args) => execFileSync('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...args], { stdio: 'pipe' })

/** Silence before a hit would be heard as lag, and every file has to peak at the same level. */
function finish(source, target, loop) {
  const wav = `${source}.wav`
  const trim = loop ? 'anull' : 'silenceremove=start_periods=1:start_threshold=-40dB'
  ffmpeg('-i', source, '-af', trim, '-ac', '1', wav)
  const report = execFileSync('sh', ['-c', 'ffmpeg -hide_banner -nostdin -i "$1" -af volumedetect -f null - 2>&1', 'sh', wav], { encoding: 'utf8' })
  const peak = Number(/max_volume: (-?[\d.]+) dB/.exec(report)?.[1])
  if (!Number.isFinite(peak)) throw new Error(`${target}: hasilnya kosong, coba buat ulang`)
  const partial = `${source}.out.mp3`
  ffmpeg('-i', wav, '-af', `volume=${-1 - peak}dB`, '-b:a', '80k', '-map_metadata', '-1', partial)
  copyFileSync(partial, target)
}

const jobs = { ...CALLS, ...EFFECTS }
const named = process.argv.slice(2)
const unknown = named.filter((name) => !Object.hasOwn(jobs, name))
if (unknown.length) throw new Error(`Tidak dikenal: ${unknown.join(', ')}. Pilihan: ${Object.keys(jobs).join(', ')}`)

mkdirSync(OUT, { recursive: true })
const work = mkdtempSync(join(tmpdir(), 'kyorugi-'))
try {
  for (const [name, job] of Object.entries(jobs)) {
    const target = join(OUT, `${name}.mp3`)
    if (named.length ? !named.includes(name) : existsSync(target)) continue
    const response = typeof job === 'string' ? await speak(job) : await effect(job)
    const source = join(work, `${name}.mp3`)
    writeFileSync(source, Buffer.from(await response.arrayBuffer()))
    finish(source, target, job.loop)
    console.log(`${name}.mp3`)
  }
} finally {
  rmSync(work, { recursive: true, force: true })
}
