import { useCallback, useSyncExternalStore } from 'react'

export type Lang = 'tr' | 'en'

type Vars = Record<string, string | number>

const STORAGE_KEY = 'xen.lang'

const dict = {
  'app.loading': ['Xen Music yükleniyor...', 'Loading Xen Music...'],
  'app.bootError': ['Uygulama başlatılamadı: {error}', 'Failed to start: {error}'],
  'app.added': ['"{name}" eklendi · {count} şarkı', '"{name}" added · {count} songs'],
  'app.playlistDeleted': ['Liste silindi', 'Playlist deleted'],
  'app.trackDeleted': ['Şarkı silindi', 'Song deleted'],
  'app.queued': ['{count} şarkı indirme kuyruğuna alındı', '{count} songs queued for download'],
  'app.settingsSaved': ['Ayar güncellendi', 'Setting updated'],
  'app.dirUpdated': ['Müzik klasörü güncellendi', 'Music folder updated'],
  'app.reinstalling': ['yt-dlp yeniden kuruluyor...', 'Reinstalling yt-dlp...'],
  'app.ytdlpReady': ['yt-dlp hazır', 'yt-dlp ready'],
  'app.ytdlpFailed': ['yt-dlp kurulamadı', 'yt-dlp could not be installed'],
  'app.ytdlpMissing': ['yt-dlp hazır değil.', 'yt-dlp is not ready.'],
  'app.reinstall': ['Yeniden kur', 'Reinstall'],
  'app.newPlaylist': ['yeni liste', 'new playlist'],
  'app.addLink': ['Link ekle', 'Add link'],
  'app.searchPlaylist': ['Listede ara...', 'Search in playlist...'],
  'app.searchDownloads': ['İndirmelerde ara...', 'Search downloads...'],
  'app.searchLibrary': ['Kitaplığında ara...', 'Search your library...'],
  'app.playlistMissing': ['Liste bulunamadı', 'Playlist not found'],
  'app.playlistMissingDesc': ['Silinmiş olabilir.', 'It may have been deleted.'],
  'app.backHome': ['Ana sayfaya dön', 'Back to home'],
  'app.song': ['Şarkı', 'Song'],
  'app.deletePlaylistTitle': ['"{name}" silinsin mi?', 'Delete "{name}"?'],
  'app.deletePlaylistDesc': [
    'Liste kaldırılır, indirilen şarkı dosyaları kitaplıkta kalır.',
    'The playlist is removed; downloaded files stay in your library.'
  ],
  'app.deletePlaylistConfirm': ['Listeyi sil', 'Delete playlist'],
  'app.deleteTrackTitle': ['"{name}" silinsin mi?', 'Delete "{name}"?'],
  'app.deleteTrackDesc': [
    'Dosya diskten ve kitaplıktan kaldırılır. Bu işlem geri alınamaz.',
    'The file is removed from disk and library. This cannot be undone.'
  ],
  'app.deleteConfirm': ['Sil', 'Delete'],

  'nav.addPlaylist': ['Link ile liste ekle', 'Add playlist from link'],
  'nav.home': ['Ana sayfa', 'Home'],
  'nav.downloads': ['İndirmeler', 'Downloads'],
  'nav.settings': ['Ayarlar', 'Settings'],
  'nav.playlists': ['Listelerin', 'Your playlists'],
  'nav.noPlaylists': [
    'Henüz liste yok. Bir Spotify veya YouTube linki yapıştır.',
    'No playlists yet. Paste a Spotify or YouTube link.'
  ],
  'nav.playlistSub': ['{count} şarkı · {ready} indirildi', '{count} songs · {ready} downloaded'],
  'nav.ytdlpDownloading': ['yt-dlp indiriliyor {progress}%', 'Downloading yt-dlp {progress}%'],
  'nav.ytdlpMissing': ['yt-dlp hazır değil', 'yt-dlp not ready'],
  'nav.ytdlpPreparing': ['yt-dlp hazırlanıyor...', 'Preparing yt-dlp...'],
  'nav.storage': ['{count} indirilen şarkı · {size}', '{count} downloaded songs · {size}'],

  'home.eyebrow': ['// Reklamsız · Yerel · MP3 320', '// Ad-free · Local · MP3 320'],
  'home.title': ['Linkini yapıştır, müziği indir.', 'Paste a link, download the music.'],
  'home.desc': [
    'Spotify veya YouTube linkini bırak; Xen Music şarkıları bulur, en iyi ses kalitesiyle bilgisayarına indirir ve reklamsız çalar. Her şey senin diskinde kalır.',
    'Drop a Spotify or YouTube link; Xen Music finds the songs, downloads them to your computer at the best available quality and plays them ad-free. Everything stays on your disk.'
  ],
  'home.readLink': ['Linki oku', 'Read link'],
  'home.hintSpotify': ['Spotify liste / albüm / şarkı', 'Spotify playlist / album / track'],
  'home.hintYoutube': ['YouTube video / liste', 'YouTube video / playlist'],
  'home.hintAuto': ['Otomatik indirme', 'Automatic download'],
  'home.yourPlaylists': ['Listelerin', 'Your playlists'],
  'home.playlistCount': ['{count} liste', '{count} playlists'],
  'home.cardSub': ['{count} şarkı · {duration}', '{count} songs · {duration}'],
  'home.cardPending': [' · {count} bekliyor', ' · {count} pending'],
  'home.play': ['Çal', 'Play'],
  'home.howTitle': ['Nasıl çalışır?', 'How it works'],
  'home.howSub': [
    'Üç adımda kendi reklamsız kitaplığın',
    'Your own ad-free library in three steps'
  ],
  'home.step1': ['1. Linki yapıştır', '1. Paste a link'],
  'home.step1Desc': [
    'Herkese açık bir Spotify veya YouTube listesi/şarkısı linki ver. Xen Music şarkı listesini okur.',
    'Give a public Spotify or YouTube playlist/track link. Xen Music reads the track list.'
  ],
  'home.step2': ['2. Otomatik indir', '2. Download automatically'],
  'home.step2Desc': [
    "Her şarkı YouTube'da eşleştirilir, en iyi ses akışı alınır ve ffmpeg ile MP3 320'ye dönüştürülür.",
    'Each song is matched on YouTube, the best audio stream is fetched and converted to MP3 320 with ffmpeg.'
  ],
  'home.step3': ['3. Reklamsız çal', '3. Play ad-free'],
  'home.step3Desc': [
    'Dosyalar senin diskinde. İnternet olmadan, reklamsız, kesintisiz dinle. Klasörü istediğin yere taşıyabilirsin.',
    'Files live on your disk. Listen offline, ad-free and uninterrupted. You can move the folder anywhere.'
  ],

  'player.none': ['Bir şarkı seç', 'Pick a song'],
  'player.noneDesc': [
    'Kitaplığından veya bir listeden başlat',
    'Start from your library or a playlist'
  ],
  'player.shuffle': ['Karıştır', 'Shuffle'],
  'player.prev': ['Önceki', 'Previous'],
  'player.pause': ['Duraklat', 'Pause'],
  'player.play': ['Çal', 'Play'],
  'player.next': ['Sonraki', 'Next'],
  'player.repeatOne': ['Tek şarkı tekrarı', 'Repeat one'],
  'player.repeatAll': ['Tüm liste tekrarı', 'Repeat all'],
  'player.repeatOff': ['Tekrar kapalı', 'Repeat off'],
  'player.mute': ['Sesi kapat', 'Mute'],
  'player.unmute': ['Sesi aç', 'Unmute'],
  'player.volume': ['Ses seviyesi', 'Volume'],

  'playlist.youtubeList': ['// YouTube listesi', '// YouTube playlist'],
  'playlist.spotifyList': ['// Spotify listesi', '// Spotify playlist'],
  'playlist.save': ['Kaydet', 'Save'],
  'playlist.renameHint': ['Yeniden adlandırmak için çift tıkla', 'Double-click to rename'],
  'playlist.songCount': ['{count} şarkı', '{count} songs'],
  'playlist.downloaded': ['{ready}/{total} indirildi', '{ready}/{total} downloaded'],
  'playlist.openSource': ['Kaynağı aç ↗', 'Open source ↗'],
  'playlist.play': ['Çal', 'Play'],
  'playlist.allDownloaded': ['Hepsi indirildi', 'All downloaded'],
  'playlist.downloadRest': ['Kalanları indir ({count})', 'Download remaining ({count})'],
  'playlist.rename': ['Yeniden adlandır', 'Rename'],
  'playlist.delete': ['Listeyi sil', 'Delete playlist'],
  'playlist.empty': ['Bu liste boş', 'This playlist is empty'],
  'playlist.emptyDesc': [
    'Şarkıları listeden çıkardın. Yeni bir link ekleyerek devam edebilirsin.',
    'You removed the songs. Add a new link to continue.'
  ],
  'playlist.colSong': ['Şarkı', 'Song'],
  'playlist.colAlbum': ['Albüm', 'Album'],
  'playlist.colStatus': ['Durum', 'Status'],
  'playlist.colDuration': ['Süre', 'Time'],
  'playlist.noMatch': ['Aramanla eşleşen şarkı yok', 'No songs match your search'],
  'playlist.noMatchDesc': ['Başka bir kelime dene.', 'Try another word.'],
  'playlist.queueInfo': ['Çalma kuyruğunda {count} şarkı var.', '{count} songs in the queue.'],
  'playlist.notDownloaded': [
    'Şarkılar henüz indirilmedi. "Kalanları indir" ile başlatabilirsin; indirme biten şarkılar otomatik olarak çalınabilir olur.',
    'Songs are not downloaded yet. Start with "Download remaining"; finished songs become playable automatically.'
  ],

  'downloads.eyebrow': ['// Kitaplık', '// Library'],
  'downloads.title': ['İndirmeler', 'Downloads'],
  'downloads.songCount': ['{count} şarkı', '{count} songs'],
  'downloads.ready': ['{count} hazır', '{count} ready'],
  'downloads.pending': ['{count} bekleyen', '{count} pending'],
  'downloads.errors': ['{count} hata', '{count} errors'],
  'downloads.downloading': ['İndiriliyor...', 'Downloading...'],
  'downloads.downloadPending': ['Bekleyenleri indir ({count})', 'Download pending ({count})'],
  'downloads.filterAll': ['Tümü ({count})', 'All ({count})'],
  'downloads.filterBusy': [
    'Sırada / indiriliyor ({count})',
    'Queued / downloading ({count})'
  ],
  'downloads.filterReady': ['Hazır ({count})', 'Ready ({count})'],
  'downloads.filterError': ['Hatalı ({count})', 'Failed ({count})'],
  'downloads.empty': ['Burada bir şey yok', 'Nothing here'],
  'downloads.emptyDesc': [
    'Link ekleyerek indirme kuyruğunu doldurabilirsin.',
    'Add a link to fill the download queue.'
  ],

  'settings.eyebrow': ['// Uygulama', '// App'],
  'settings.title': ['Ayarlar', 'Settings'],
  'settings.summary': ['{count} şarkı · {size}', '{count} songs · {size}'],
  'settings.download': ['İndirme', 'Download'],
  'settings.musicFolder': ['Müzik klasörü', 'Music folder'],
  'settings.open': ['Aç', 'Open'],
  'settings.change': ['Değiştir', 'Change'],
  'settings.quality': ['Ses kalitesi', 'Audio quality'],
  'settings.qualityDesc': ['MP3 formatında sabit bit hızı', 'Constant bitrate in MP3'],
  'settings.autoDownload': ['Eklerken otomatik indir', 'Download automatically when adding'],
  'settings.autoDownloadDesc': [
    'Yeni liste eklediğinde tüm şarkılar arka planda indirilmeye başlar.',
    'When you add a playlist, all songs start downloading in the background.'
  ],
  'settings.tools': ['Araçlar', 'Tools'],
  'settings.readyVersion': ['Hazır · sürüm {version}', 'Ready · version {version}'],
  'settings.downloadingProgress': ['İndiriliyor... %{progress}', 'Downloading... {progress}%'],
  'settings.checking': ['Kontrol ediliyor...', 'Checking...'],
  'settings.ytdlpBroken': [
    'YouTube indirmeleri çalışmaz. Yeniden kurmayı dene.',
    'YouTube downloads will not work. Try reinstalling.'
  ],
  'settings.ffmpegReady': [
    'Hazır · MP3 dönüştürme ve etiketleme için kullanılıyor',
    'Ready · used for MP3 conversion and tagging'
  ],
  'settings.ffmpegMissing': [
    'Bulunamadı. MP3 dönüştürme çalışmayabilir.',
    'Not found. MP3 conversion may not work.'
  ],
  'settings.ready': ['Hazır', 'Ready'],
  'settings.missing': ['Eksik', 'Missing'],
  'settings.info': ['Bilgi', 'Info'],
  'settings.howTitle': ['Nasıl çalışır?', 'How it works'],
  'settings.howDesc': [
    "Xen Music şarkıları senin adına indirir. Spotify yalnızca şarkı bilgisini verir; ses dosyası YouTube'dan alınır ve MP3 olarak diske yazılır. İndirilen dosyalar üçüncü taraf platformların kullanım koşullarına tabidir; yalnızca kişisel kullanım için indir.",
    'Xen Music downloads songs on your behalf. Spotify only provides track metadata; the audio comes from YouTube and is written to disk as MP3. Downloaded files are subject to third-party platform terms; download for personal use only.'
  ],
  'settings.library': ['Kitaplık', 'Library'],
  'settings.libraryDesc': [
    '{playlists} liste · {tracks} şarkı kayıtlı',
    '{playlists} playlists · {tracks} songs saved'
  ],

  'add.title': ['Link ile liste ekle', 'Add playlist from link'],
  'add.review': ['Listeyi kontrol et', 'Review playlist'],
  'add.close': ['Kapat', 'Close'],
  'add.linkLabel': ['Spotify veya YouTube linki', 'Spotify or YouTube link'],
  'add.linkHint': [
    'Herkese açık Spotify liste/albüm/şarkı linkleri veya YouTube video/liste linkleri. Özel Spotify listeleri okunamaz.',
    'Public Spotify playlist/album/track links or YouTube video/playlist links. Private Spotify playlists cannot be read.'
  ],
  'add.needLink': ['Bir link yapıştır.', 'Paste a link.'],
  'add.reading': [
    'Link okunuyor, şarkılar getiriliyor...',
    'Reading link, fetching songs...'
  ],
  'add.single': ['Tek şarkı', 'Single track'],
  'add.trackSummary': ['{count} şarkı · {duration}', '{count} songs · {duration}'],
  'add.spotifyNote': [
    "Spotify ses dosyası vermez; her şarkı YouTube'da aranıp en iyi eşleşme MP3 320 olarak indirilecek.",
    'Spotify does not provide audio; each song is matched on YouTube and the best match is downloaded as MP3 320.'
  ],
  'add.truncated': [
    'Spotify bu listede yalnızca ilk 100 şarkıyı paylaşıyor. Kalanı için listeyi bölerek ekle.',
    'Spotify only exposes the first 100 songs of this playlist. Split the playlist to add the rest.'
  ],
  'add.nameLabel': ['Liste adı', 'Playlist name'],
  'add.namePlaceholder': ['Liste adı', 'Playlist name'],
  'add.songsSelected': ['Şarkılar ({selected}/{total})', 'Songs ({selected}/{total})'],
  'add.selectedSummary': [
    '{count} şarkı seçildi · {duration}',
    '{count} songs selected · {duration}'
  ],
  'add.clearSelection': ['Seçimi kaldır', 'Clear selection'],
  'add.selectAll': ['Tümünü seç', 'Select all'],
  'add.downloadNow': ['Hemen indir', 'Download now'],
  'add.downloadNowDesc': [
    'Kapalıysa şarkılar sadece listeye eklenir, sonra indirirsin.',
    'When off, songs are only added to the playlist; you download them later.'
  ],
  'add.back': ['Geri', 'Back'],
  'add.cancel': ['İptal', 'Cancel'],
  'add.adding': ['Ekleniyor...', 'Adding...'],
  'add.addPlaylist': ['Listeyi ekle', 'Add playlist'],
  'add.addPlaylistCount': ['Listeyi ekle ({count})', 'Add playlist ({count})'],
  'add.readingShort': ['Okunuyor...', 'Reading...'],
  'add.readLink': ['Linki oku', 'Read link'],

  'track.ready': ['Hazır', 'Ready'],
  'track.error': ['Hata', 'Error'],
  'track.queued': ['Sırada', 'Queued'],
  'track.searching': ['Aranıyor', 'Searching'],
  'track.processing': ['Dönüştürülüyor', 'Converting'],
  'track.progress': ['%{progress}', '{progress}%'],
  'track.play': ['Çal', 'Play'],
  'track.downloadPlay': ['İndir ve çal', 'Download and play'],
  'track.retry': ['Tekrar dene', 'Retry'],
  'track.cancel': ['İptal et', 'Cancel'],
  'track.download': ['İndir', 'Download'],
  'track.reveal': ['Klasörde göster', 'Show in folder'],
  'track.remove': ['Listeden çıkar', 'Remove from playlist'],
  'track.delete': ['Kitaplıktan sil', 'Delete from library'],

  'confirm.cancel': ['Vazgeç', 'Cancel'],
  'confirm.ok': ['Onayla', 'Confirm'],

  'time.zero': ['0 dk', '0 min'],
  'time.seconds': ['{count} sn', '{count} sec'],
  'time.minutes': ['{count} dk', '{count} min'],
  'time.hoursMinutes': ['{hours} sa {minutes} dk', '{hours} hr {minutes} min'],
  'time.hours': ['{hours} sa', '{hours} hr']
} as const

export type MessageKey = keyof typeof dict

const listeners = new Set<() => void>()

function detect(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'tr' || stored === 'en') return stored
  } catch {
    /* storage unavailable */
  }
  const locale = typeof navigator === 'undefined' ? '' : navigator.language
  return locale.toLowerCase().startsWith('tr') ? 'tr' : 'en'
}

let current: Lang = detect()

export function getLang(): Lang {
  return current
}

export function setLang(next: Lang): void {
  if (next === current) return
  current = next
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    /* storage unavailable */
  }
  if (typeof document !== 'undefined') document.documentElement.lang = next
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function translate(lang: Lang, key: MessageKey, vars?: Vars): string {
  const entry = dict[key]
  let text: string = entry ? entry[lang === 'en' ? 1 : 0] : key
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.split(`{${name}}`).join(String(value))
    }
  }
  return text
}

/** Current-language lookup for callbacks that must not depend on render identity. */
export function msg(key: MessageKey, vars?: Vars): string {
  return translate(current, key, vars)
}

export interface I18n {
  lang: Lang
  setLang: (next: Lang) => void
  t: (key: MessageKey, vars?: Vars) => string
}

export function useI18n(): I18n {
  const lang = useSyncExternalStore(subscribe, getLang, getLang)
  const t = useCallback((key: MessageKey, vars?: Vars) => translate(lang, key, vars), [lang])
  return { lang, setLang, t }
}

if (typeof document !== 'undefined') document.documentElement.lang = current
