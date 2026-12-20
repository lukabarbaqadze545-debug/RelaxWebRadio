const relaxTracks = {
  waves: { title: 'წყნარი ტალღები', artwork: 'relax', start: 0, end: 10 },
  drift: { title: 'ნელი დინება', artwork: 'passage', start: 10, end: 20 },
  horizon: { title: 'შორეული ჰორიზონტი', artwork: 'studio', start: 20, end: 29.4 }
} as const
type RelaxTrackId = keyof typeof relaxTracks

const sleepMinutes = [15, 30, 45, 60] as const
const relaxMotion = matchMedia('(prefers-reduced-motion: reduce)')
let relaxTrack: RelaxTrackId = 'waves'
let relaxStartPending = false
let relaxSleepDeadline = 0
let relaxSleepTimeout: number | undefined
let relaxAudioContext: AudioContext | undefined
let relaxAnalyser: AnalyserNode | undefined
let relaxBins: Uint8Array<ArrayBuffer> | undefined
let relaxMeterTimeout: number | undefined
let relaxCanvas: HTMLCanvasElement | undefined
let relaxCanvasVisible = false
let relaxCanvasObserver: IntersectionObserver | undefined
let relaxMediaTrack: RelaxTrackId | undefined

function isRelaxTrack(value: unknown): value is RelaxTrackId {
  return typeof value === 'string' && Object.hasOwn(relaxTracks, value)
}

function loadRelaxLibrary(key: string): RelaxTrackId[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(value) ? [...new Set(value.filter(isRelaxTrack))] : []
  } catch { return [] }
}

const relaxFavouriteKey = 'relax-radio:favourites:v1'
const relaxRecentKey = 'relax-radio:recent:v1'
let relaxFavourites = loadRelaxLibrary(relaxFavouriteKey)
let relaxRecent = loadRelaxLibrary(relaxRecentKey)
function saveRelaxList(key: string, tracks: RelaxTrackId[]) {
  try { localStorage.setItem(key, JSON.stringify(tracks)) } catch { /* Keep the selection for this session. */ }
}

function relaxLibrary() {
  const list = (ids: RelaxTrackId[], empty: string) => ids.length ? '<ul>' + ids.map(id =>
    '<li><button type="button" class="text-link" data-relax-track="' + id + '">' +
    icon('play', 15) + relaxTracks[id].title + '</button></li>').join('') + '</ul>' : '<p>' + empty + '</p>'
  return '<section class="relax-library-list"><h3>ბოლოს მოსმენილი</h3>' + list(relaxRecent, 'მოსმენილი ფრაგმენტები აქ გამოჩნდება.') +
    '</section><section class="relax-library-list"><h3>რჩეული</h3>' + list(relaxFavourites, 'რჩეულში დამატებული ფრაგმენტები აქ გამოჩნდება.') + '</section>'
}
function refreshRelaxLibrary() {
  root.querySelectorAll('[data-relax-library]').forEach(list => { list.innerHTML = relaxLibrary() })
}
function rememberRelaxTrack() {
  relaxRecent = [relaxTrack, ...relaxRecent.filter(id => id !== relaxTrack)]
  saveRelaxList(relaxRecentKey, relaxRecent)
  refreshRelaxLibrary()
}
function toggleRelaxFavourite() {
  relaxFavourites = relaxFavourites.includes(relaxTrack) ?
    relaxFavourites.filter(id => id !== relaxTrack) : [...relaxFavourites, relaxTrack]
  saveRelaxList(relaxFavouriteKey, relaxFavourites)
  refreshRelaxLibrary()
  updateRelaxPlayer()
}

function checkRelaxSleep() {
  if (!relaxSleepDeadline || Date.now() < relaxSleepDeadline) return
  setRelaxSleep(0)
  if (audioBrand === 'relax') {
    audioIntent++
    audioStarting = false
    audio.pause()
    showNotice('ტაიმერმა დაკვრა შეაჩერა.')
  }
  updatePlayer()
}
function setRelaxSleep(minutes: number) {
  if (minutes !== 0 && !sleepMinutes.some(value => value === minutes)) return
  window.clearTimeout(relaxSleepTimeout)
  relaxSleepDeadline = minutes ? Date.now() + minutes * 60000 : 0
  if (minutes) relaxSleepTimeout = window.setTimeout(checkRelaxSleep, minutes * 60000)
  updateRelaxPlayer()
}

function selectRelaxTrack(id: RelaxTrackId) {
  relaxTrack = id
  relaxStartPending = true
  seekRelaxStart()
}
function seekRelaxStart() {
  if (!relaxStartPending || audioBrand !== 'relax' || !audio.readyState) return
  audio.currentTime = relaxTracks[relaxTrack].start
  relaxStartPending = false
}
function controlRelaxRange() {
  if (audioBrand !== 'relax' || audio.paused || audio.seeking || relaxStartPending) return
  const { start, end } = relaxTracks[relaxTrack]
  if (audio.currentTime >= end || audio.currentTime < start - .1) audio.currentTime = start
  const progress = Math.max(0, Math.min(end - start, audio.currentTime - start))
  document.querySelectorAll<HTMLProgressElement>('[data-relax-progress]').forEach(bar => { bar.value = progress })
}

function relaxMeter() {
  return '<div class="relax-meter" aria-hidden="true"><canvas width="240" height="38" data-relax-canvas></canvas>' +
    '<span class="relax-meter-fallback">' + waveform() + '</span></div>'
}
async function enableRelaxAnalysis() {
  if (!['http:', 'https:'].includes(location.protocol) || typeof AudioContext === 'undefined' || relaxMotion.matches) return
  try {
    relaxAudioContext ??= new AudioContext()
    if (relaxAudioContext.state !== 'running') await relaxAudioContext.resume()
    if (!relaxAnalyser) {
      const analyser = relaxAudioContext.createAnalyser()
      analyser.fftSize = 256
      const source = relaxAudioContext.createMediaElementSource(audio)
      source.connect(analyser)
      analyser.connect(relaxAudioContext.destination)
      relaxBins = new Uint8Array(analyser.frequencyBinCount)
      relaxAnalyser = analyser
    }
    updateRelaxMeter()
  } catch { /* The shared audio element still provides playback and a decorative meter. */ }
}
function updateRelaxMeter() {
  const canvas = modal.open ? modal.querySelector<HTMLCanvasElement>('[data-relax-canvas]') :
    root.querySelector<HTMLCanvasElement>('[data-relax-canvas]')
  if ((canvas ?? undefined) !== relaxCanvas) {
    relaxCanvasObserver?.disconnect()
    relaxCanvas = canvas ?? undefined
    relaxCanvasVisible = false
    if (canvas && typeof IntersectionObserver !== 'undefined') {
      relaxCanvasObserver ??= new IntersectionObserver(([entry]) => {
        if (entry.target !== relaxCanvas) return
        relaxCanvasVisible = entry.isIntersecting
        updateRelaxMeter()
      })
      relaxCanvasObserver.observe(canvas)
    } else relaxCanvasVisible = Boolean(canvas)
  }
  const playing = audioBrand === 'relax' && !audio.paused && audio.readyState >= 2
  document.body.classList.toggle('relax-listening', playing)
  canvas?.parentElement?.classList.toggle('real-meter', playing && Boolean(relaxAnalyser) && !relaxMotion.matches)
  if (!canDrawRelaxMeter()) {
    window.clearTimeout(relaxMeterTimeout)
    relaxMeterTimeout = undefined
  } else if (relaxMeterTimeout === undefined) drawRelaxMeter()
}
function canDrawRelaxMeter() {
  return relaxCanvasVisible && !relaxMotion.matches && !document.hidden &&
    audioBrand === 'relax' && !audio.paused && audio.readyState >= 2 && Boolean(relaxAnalyser)
}
function drawRelaxMeter() {
  relaxMeterTimeout = undefined
  if (!canDrawRelaxMeter() || !relaxCanvas || !relaxAnalyser || !relaxBins) return
  const context = relaxCanvas.getContext('2d')
  if (!context) return
  relaxAnalyser.getByteFrequencyData(relaxBins)
  context.clearRect(0, 0, relaxCanvas.width, relaxCanvas.height)
  context.fillStyle = '#c8b8ff'
  for (let i = 0; i < 20; i++) {
    const height = 2 + (relaxBins[i + 1] / 255) * 32
    context.fillRect(3 + i * 12, (38 - height) / 2, 3, height)
  }
  relaxMeterTimeout = window.setTimeout(drawRelaxMeter, 75)
}

function installRelaxMediaSession() {
  if (!('mediaSession' in navigator)) return
  const session = navigator.mediaSession
  try {
    if (relaxMediaTrack !== relaxTrack && typeof MediaMetadata !== 'undefined') {
      const track = relaxTracks[relaxTrack]
      session.metadata = new MediaMetadata({ title: track.title, album: 'Relax Web Radio · დემო ფრაგმენტი',
        artwork: [{ src: image(track.artwork), type: 'image/webp' }] })
      session.setActionHandler('play', () => { if (audio.paused) void togglePlay() })
      session.setActionHandler('pause', () => { if (!audio.paused || audioStarting) void togglePlay() })
      relaxMediaTrack = relaxTrack
    }
    session.playbackState = audio.paused ? 'paused' : 'playing'
  } catch { /* Some browsers implement only parts of Media Session. */ }
}

function endRelaxSession() {
  window.clearTimeout(relaxSleepTimeout)
  relaxSleepDeadline = 0
  if (relaxMediaTrack && 'mediaSession' in navigator) {
    const session = navigator.mediaSession
    session.metadata = null
    session.playbackState = 'none'
    session.setActionHandler('play', null)
    session.setActionHandler('pause', null)
    relaxMediaTrack = undefined
  }
}

function relaxArtwork(eager = false) {
  return '<img class="relax-artwork" data-relax-art src="' + image(relaxTracks[relaxTrack].artwork) +
    '" alt="" width="400" height="400" ' + (eager ? 'fetchpriority="high"' : 'decoding="async"') + '>'
}
function relaxControls() {
  return '<div class="relax-controls"><button type="button" class="play-main" data-play aria-label="დემოს მოსმენა">' +
    icon('play', 25) + '</button><button type="button" class="button button-outline" data-relax-favourite aria-pressed="false">' +
    icon('heart', 18) + '<span>რჩეულში დამატება</span></button></div>'
}
function relaxVolume() {
  return '<div class="volume"><button class="bare" type="button" data-mute aria-label="ხმის გამორთვა">' +
    icon('volume', 20) + '</button><input type="range" min="0" max="100" data-relax-volume aria-label="ხმის დონე"></div>'
}
function relaxSleepControl() {
  return '<div class="relax-sleep"><label>ძილის ტაიმერი<select data-relax-sleep>' + option(0, 'გამორთულია') +
    sleepMinutes.map(minutes => option(minutes, minutes + ' წუთი')).join('') + '</select></label><p data-relax-sleep-status></p></div>'
}
function relaxDock() {
  return '<aside class="relax-dock" aria-label="Relax Web Radio პლეერი"><div class="shell relax-dock-inner">' +
    '<button type="button" class="play-main" data-play aria-label="დემოს მოსმენა">' + icon('play', 25) + '</button>' +
    relaxArtwork() + '<div class="relax-track"><strong data-relax-title>' + relaxTracks[relaxTrack].title +
    '</strong><span data-relax-status>დემო აუდიო</span></div>' + relaxVolume() +
    '<button type="button" class="bare" data-relax-expand aria-label="პლეერის სრულ ეკრანზე გახსნა">' + icon('expand', 20) + '</button>' +
    '</div></aside>'
}
function openRelaxPlayer() {
  openModal('<div class="relax-full"><header>' + modalClose() + '<p class="eyebrow">Relax Web Radio · დემო</p>' +
    '<h2 id="modal-title" tabindex="-1">მოსმენის რეჟიმი</h2></header><div class="relax-full-grid">' + relaxArtwork() +
    '<div class="relax-full-controls"><strong class="relax-playing-title" data-relax-title></strong><p data-relax-status role="status"></p>' +
    relaxMeter() + '<progress data-relax-progress aria-label="ფრაგმენტის მიმდინარეობა"></progress>' +
    relaxControls() + relaxVolume() + relaxSleepControl() + '</div></div></div>')
  modal.querySelector<HTMLElement>('#modal-title')?.focus()
  updatePlayer()
}

function updateRelaxPlayer() {
  const track = relaxTracks[relaxTrack]
  const when = relaxSleepDeadline ? new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(relaxSleepDeadline) : ''
  const status = audioBrand === 'relax' && audio.error ? 'აუდიო ვერ ჩაიტვირთა. სცადე ხელახლა.' :
    audioBrand === 'relax' && (audioStarting || (!audio.paused && audio.readyState < 3)) ? 'აუდიო იტვირთება…' :
      audioBrand === 'relax' && !audio.paused ? 'დემო აუდიო · უკრავს' : 'დემო აუდიო'
  document.querySelectorAll<HTMLElement>('[data-relax-title]').forEach(el => { if (el.textContent !== track.title) el.textContent = track.title })
  document.querySelectorAll<HTMLElement>('[data-relax-status]').forEach(el => { if (el.textContent !== status) el.textContent = status })
  document.querySelectorAll<HTMLImageElement>('[data-relax-art]').forEach(el => {
    const artwork = image(track.artwork)
    if (el.getAttribute('src') !== artwork) el.src = artwork
  })
  document.querySelectorAll<HTMLButtonElement>('[data-relax-favourite]').forEach(button => {
    const saved = relaxFavourites.includes(relaxTrack)
    button.setAttribute('aria-pressed', String(saved))
    button.querySelector('span')!.textContent = saved ? 'რჩეულშია' : 'რჩეულში დამატება'
  })
  document.querySelectorAll<HTMLSelectElement>('[data-relax-sleep]').forEach(select => {
    if (!when) select.value = '0'
    select.querySelector('[data-active-timer]')?.remove()
    if (when) {
      const active = new Option('შეჩერება ' + when + '-ზე', 'active', true, true)
      active.disabled = true
      active.dataset.activeTimer = ''
      select.add(active)
      select.value = 'active'
    }
  })
  document.querySelectorAll<HTMLElement>('[data-relax-sleep-status]').forEach(el => {
    el.textContent = when ? 'ავტომატური შეჩერება დაგეგმილია.' : ''
  })
  document.querySelectorAll<HTMLProgressElement>('[data-relax-progress]').forEach(bar => {
    bar.max = track.end - track.start
    bar.value = audioBrand === 'relax' ? Math.max(0, audio.currentTime - track.start) : 0
  })
  if (selectedBrand === 'relax' && audioBrand === 'relax' && audio.readyState >= 1) installRelaxMediaSession()
  updateRelaxMeter()
}
