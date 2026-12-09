// What an admin places on a book page in the Edit workspace (saved in book_pages.overlays), shared by the browser
// and the API: the templates, their validation, and how the reader shows them.
//
//   video-button  { x, y, label, icon, bg, fg, title, videos: [{ title, url }] }   a button that opens its videos
//   qr            { x, y, w, h, title, videos: [{ title, url }] }                  a printed QR code, made clickable
//   audio         { x, y, w, h, text, lang, assetId? }                             touching it says the text (or plays the recording)
//   activity      { x, y, w, h, kind, title, button: { x, y } }                     tracing / colouring / writing on that part of the page
//
// Positions are percentages of the page, so the overlays stay on their place at any size.

export const OVERLAY_TYPES = ['video-button', 'qr', 'audio', 'activity'];
export const ACTIVITY_KINDS = { tracing: 'Tracing', colouring: 'Colouring', writing: 'Writing' };
export const BUTTON_ICONS = ['▶️', '📖', '🎵', '🔤', '✏️', '🍎', '👪', '🎨', '📚', '⭐'];
export const MAX_OVERLAYS = 200;
export const MAX_VIDEOS = 20;

const HEX = /^#[0-9a-f]{6}$/i;
const clean = (value, max) => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : '';
const round = value => Math.round(value * 100) / 100;

export function youtubeId(value) {
  try {
    const url = new URL(value);
    if (!/^(www\.|m\.)?(youtube\.com|youtu\.be)$/.test(url.hostname)) return null;
    const id = url.hostname.endsWith('youtu.be') ? url.pathname.slice(1).split('/')[0]
      : url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/(?:embed|shorts)\/([\w-]{11})/)?.[1];
    return /^[\w-]{11}$/.test(id || '') ? id : null;
  } catch { return null; }
}
export function validVideoUrl(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password && value.length <= 500;
  } catch { return false; }
}

function point(errors, where, value, name = '') {
  const x = Number(value?.x), y = Number(value?.y);
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > 100 || y > 100) errors.push(`${where}: the ${name || 'position'} must be inside the page.`);
  return { x: round(Math.min(100, Math.max(0, x || 0))), y: round(Math.min(100, Math.max(0, y || 0))) };
}
function box(errors, where, value) {
  const { x, y } = point(errors, where, value);
  const w = Number(value?.w), h = Number(value?.h);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w < 0.5 || h < 0.5 || x + w > 100.01 || y + h > 100.01) errors.push(`${where}: the area must be at least 0.5% and stay inside the page.`);
  return { x, y, w: round(Math.min(100 - x, Math.max(0.5, w || 0))), h: round(Math.min(100 - y, Math.max(0.5, h || 0))) };
}
function videos(errors, where, list, youtubeOnly) {
  if (!Array.isArray(list) || !list.length || list.length > MAX_VIDEOS) { errors.push(`${where}: add 1 to ${MAX_VIDEOS} video links.`); return []; }
  return list.map((video, index) => {
    const title = clean(video?.title, 120), url = clean(video?.url, 500);
    if (!title) errors.push(`${where}: give video ${index + 1} a short title (for example “Story of Letter A”).`);
    if (youtubeOnly ? !youtubeId(url) : !validVideoUrl(url)) errors.push(`${where}: video ${index + 1} needs ${youtubeOnly ? 'a YouTube link' : 'an http(s) link'}.`);
    return { title, url };
  });
}

// Checks and normalises a page's overlays; returns { overlays, errors }.
export function normalizeOverlays(input) {
  const errors = [];
  if (!Array.isArray(input)) return { overlays: [], errors: ['Overlays must be a list.'] };
  if (input.length > MAX_OVERLAYS) return { overlays: [], errors: [`A page can hold up to ${MAX_OVERLAYS} overlays.`] };
  const ids = new Set();
  const overlays = input.map((item, index) => {
    const where = `Item ${index + 1}`;
    const id = clean(item?.id, 64);
    if (!/^[a-zA-Z0-9-]{6,64}$/.test(id) || ids.has(id)) errors.push(`${where}: invalid id.`);
    ids.add(id);
    switch (item?.type) {
      case 'video-button': {
        const label = clean(item.label, 40);
        if (!label) errors.push(`${where}: enter the button text.`);
        const bg = HEX.test(item.bg || '') ? item.bg.toLowerCase() : '#ffbf47', fg = HEX.test(item.fg || '') ? item.fg.toLowerCase() : '#17323a';
        return { id, type: 'video-button', ...point(errors, where, item), label, icon: BUTTON_ICONS.includes(item.icon) ? item.icon : '▶️', bg, fg,
          title: clean(item.title, 120) || label, videos: videos(errors, where, item.videos, false) };
      }
      case 'qr':
        return { id, type: 'qr', ...box(errors, where, item), title: clean(item.title, 120) || 'Watch this', videos: videos(errors, where, item.videos, true) };
      case 'audio': {
        const text = clean(item.text, 500), assetId = typeof item.assetId === 'string' && /^[0-9a-f-]{36}$/i.test(item.assetId) ? item.assetId : undefined;
        if (!text && !assetId) errors.push(`${where}: enter the word or sentence to say, or upload a recording.`);
        return { id, type: 'audio', ...box(errors, where, item), text, lang: item.lang === 'ur' ? 'ur' : 'en', ...(assetId ? { assetId } : {}) };
      }
      case 'activity': {
        const kind = Object.hasOwn(ACTIVITY_KINDS, item.kind) ? item.kind : null;
        if (!kind) errors.push(`${where}: choose tracing, colouring or writing.`);
        return { id, type: 'activity', ...box(errors, where, item), kind: kind || 'writing', title: clean(item.title, 120) || ACTIVITY_KINDS[kind] || 'Activity',
          button: point(errors, where, item.button, 'button') };
      }
      default:
        errors.push(`${where}: unknown type.`);
        return null;
    }
  }).filter(Boolean);
  return { overlays, errors };
}

// How the reader (app.js) shows a page's overlays: video buttons and activities join the page's own activities,
// QR and audio regions are hot areas on the page. assetUrl(id) gives an uploaded recording's address.
export function overlaysForReader(overlays = [], assetUrl = id => id) {
  const acts = [], qrRegions = [], say = [];
  for (const item of overlays) {
    if (item.type === 'video-button') acts.push({ type: 'videos', label: item.label, icon: item.icon, title: item.title, colors: { bg: item.bg, fg: item.fg }, button: { x: item.x, y: item.y }, videos: item.videos.map(video => ({ title: video.title, src: video.url })) });
    if (item.type === 'activity') acts.push({ type: 'question', kind: item.kind === 'colouring' ? 'colour' : 'write', title: item.title, label: ACTIVITY_KINDS[item.kind], button: item.button, crop: { x: item.x, y: item.y, w: item.w, h: item.h } });
    if (item.type === 'qr') qrRegions.push({ box: [item.x, item.y, item.w, item.h], title: item.title, videos: item.videos.map(video => ({ title: video.title, src: video.url })) });
    if (item.type === 'audio') say.push({ name: item.text, x: item.x, y: item.y, w: item.w, h: item.h, lang: item.lang, ...(item.assetId ? { audio: assetUrl(item.assetId) } : {}) });
  }
  return { acts, qrRegions, say };
}
