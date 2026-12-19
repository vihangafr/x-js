'use strict';

const FX = 'https://api.fxtwitter.com';
const VX = 'https://api.vxtwitter.com';
const UA = 'Mozilla/5.0 (compatible; xdl.js; +https://vihangayt.com)';

class XdlError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'XdlError';
    this.status = status;
  }
}

async function getJson(url, { timeout = 15000, headers, retries = 2 } = {}) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      headers: { 'user-agent': UA, accept: 'application/json', ...headers },
      signal: AbortSignal.timeout(timeout),
    });
    let body = null;
    try { body = await res.json(); } catch { /* non-JSON error page */ }
    if (res.ok) return body;
    if ((res.status >= 500 || res.status === 429) && attempt < retries) {
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
      continue;
    }
    throw new XdlError((body && body.message) || `HTTP ${res.status}`, res.status);
  }
}

/** Extract { id, username } from a tweet URL, or accept a bare numeric id. */
function parseTweetUrl(input) {
  const s = String(input || '').trim();
  if (/^\d{1,25}$/.test(s)) return { id: s, username: null };
  const m = s.match(/^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter|fxtwitter|vxtwitter|fixupx)\.com\/(?:(\w{1,15})|i(?:\/web)?)\/status(?:es)?\/(\d{1,25})/i);
  if (!m) throw new XdlError('Invalid tweet URL or id: ' + s, 400);
  return { id: m[2], username: m[1] && m[1] !== 'i' ? m[1] : null };
}

function cleanUsername(input) {
  const s = String(input || '').trim()
    .replace(/^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\//i, '')
    .replace(/^@/, '').split(/[/?#]/)[0];
  if (!/^\w{1,15}$/.test(s)) throw new XdlError('Invalid username: ' + input, 400);
  return s;
}

function normalizeFxVideo(v) {
  const mp4 = (v.variants || [])
    .filter((x) => /mp4/.test(x.content_type || ''))
    .map((x) => ({ url: x.url, bitrate: x.bitrate || 0 }))
    .sort((a, b) => b.bitrate - a.bitrate);
  const hls = (v.variants || []).find((x) => /mpegurl/i.test(x.content_type || ''));
  return {
    type: v.type,
    url: mp4.length ? mp4[0].url : v.url,
    thumbnail: v.thumbnail_url,
    duration: v.duration,
    width: v.width,
    height: v.height,
    mp4Variants: mp4,
    hls: hls ? hls.url : null,
  };
}

function normalizeFxUser(u) {
  return {
    id: u.id,
    username: u.screen_name,
    name: u.name,
    url: u.url,
    description: u.description,
    location: u.location || null,
    website: (u.website && (u.website.url || u.website)) || null,
    followers: u.followers,
    following: u.following,
    tweets: u.statuses ?? u.tweets ?? null,
    likes: u.likes ?? null,
    mediaCount: u.media_count ?? null,
    joined: u.joined || null,
    protected: Boolean(u.protected),
    verified: u.verification ? Boolean(u.verification.verified) : null,
    avatar: u.avatar_url ? u.avatar_url.replace(/_(?:normal|\d+x\d+)\./, '_400x400.') : null,
    banner: u.banner_url || null,
  };
}

function normalizeFxTweet(t) {
  const media = t.media || {};
  return {
    id: t.id,
    url: t.url,
    text: t.text,
    lang: t.lang || null,
    createdAt: t.created_at,
    createdTimestamp: t.created_timestamp,
    likes: t.likes,
    reposts: t.reposts,
    replies: t.replies,
    quotes: t.quotes ?? null,
    views: t.views ?? null,
    bookmarks: t.bookmarks ?? null,
    replyingTo: t.replying_to || null,
    possiblySensitive: Boolean(t.possibly_sensitive),
    author: t.author ? normalizeFxUser(t.author) : null,
    media: {
      photos: (media.photos || []).map((p) => ({ url: p.url, width: p.width, height: p.height, altText: p.altText || null })),
      videos: (media.videos || []).map(normalizeFxVideo),
    },
    quote: t.quote ? normalizeFxTweet(t.quote) : null,
    poll: t.poll || null,
    communityNote: t.community_note || null,
  };
}

function normalizeVxTweet(t) {
  const photos = [];
  const videos = [];
  for (const m of t.media_extended || []) {
    if (m.type === 'image') {
      photos.push({ url: m.url, width: m.size && m.size.width, height: m.size && m.size.height, altText: m.altText || null });
    } else if (m.type === 'video' || m.type === 'gif') {
      videos.push({
        type: m.type === 'gif' ? 'gif' : 'video',
        url: m.url,
        thumbnail: m.thumbnail_url,
        duration: m.duration_millis ? m.duration_millis / 1000 : null,
        width: m.size && m.size.width,
        height: m.size && m.size.height,
        mp4Variants: [{ url: m.url, bitrate: 0 }],
        hls: null,
      });
    }
  }
  return {
    id: t.tweetID,
    url: t.tweetURL,
    text: t.text,
    lang: t.lang || null,
    createdAt: t.date,
    createdTimestamp: t.date_epoch,
    likes: t.likes,
    reposts: t.retweets,
    replies: t.replies,
    quotes: null,
    views: null,
    bookmarks: null,
    replyingTo: t.replyingTo || null,
    possiblySensitive: Boolean(t.possibly_sensitive),
    author: {
      id: null,
      username: t.user_screen_name,
      name: t.user_name,
      url: 'https://x.com/' + t.user_screen_name,
      description: null,
      location: null,
      website: null,
      followers: null,
      following: null,
      tweets: null,
      likes: null,
      mediaCount: null,
      joined: null,
      protected: false,
      verified: null,
      avatar: t.user_profile_image_url ? t.user_profile_image_url.replace(/_(?:normal|\d+x\d+)\./, '_400x400.') : null,
      banner: null,
    },
    media: { photos, videos },
    quote: null,
    poll: t.pollData || null,
    communityNote: t.communityNote || null,
  };
}

/** Fetch one tweet (text, stats, author, media). */
async function getTweet(urlOrId, options = {}) {
  if (options.provider === 'vxtwitter') {
    const p = parseTweetUrl(urlOrId);
    return normalizeVxTweet(await getJson(`${VX}/${p.username || 'i'}/status/${p.id}`, options));
  }
  const { id, username } = parseTweetUrl(urlOrId);
  const who = username || 'i';
  try {
    const r = await getJson(`${FX}/${who}/status/${id}`, options);
    if (!r.tweet) throw new XdlError('Tweet not found', 404);
    return normalizeFxTweet(r.tweet);
  } catch (err) {
    if (err.status === 400) throw err;
    const r = await getJson(`${VX}/${who}/status/${id}`, options);
    return normalizeVxTweet(r);
  }
}

/** All photos and videos attached to a tweet. */
async function getMedia(urlOrId, options) {
  const t = await getTweet(urlOrId, options);
  return { tweetId: t.id, photos: t.media.photos, videos: t.media.videos };
}

/** Highest-bitrate MP4 of the tweet's first video or GIF. */
async function getVideo(urlOrId, options) {
  const t = await getTweet(urlOrId, options);
  const v = t.media.videos[0];
  if (!v) throw new XdlError('This tweet has no video', 404);
  return { tweetId: t.id, ...v };
}

/** Public profile data. */
async function getUser(username, options = {}) {
  const name = cleanUsername(username);
  const viaVx = async () => {
    const u = await getJson(`${VX}/${name}`, options);
    return normalizeFxUser({
      id: String(u.id),
      screen_name: u.screen_name,
      name: u.name,
      url: 'https://x.com/' + u.screen_name,
      description: u.description,
      location: u.location,
      followers: u.followers_count,
      following: u.following_count,
      statuses: u.tweet_count,
      joined: u.created_at,
      protected: u.protected,
      avatar_url: u.profile_image_url,
      banner_url: u.profile_banner_url,
    });
  };
  if (options.provider === 'vxtwitter') return viaVx();
  try {
    const r = await getJson(`${FX}/${name}`, options);
    if (!r.user) throw new XdlError('User not found', 404);
    return normalizeFxUser(r.user);
  } catch (err) {
    if (err.status === 400) throw err;
    return viaVx();
  }
}

/** Recent tweets of a user. Pass the returned `cursor` back to page further. */
async function getUserTweets(username, options = {}) {
  const name = cleanUsername(username);
  const { count = 20, cursor, withReplies = false, ...rest } = options;
  const q = new URLSearchParams({ count: String(Math.min(Math.max(count, 1), 100)) });
  if (cursor) q.set('cursor', cursor);
  const path = withReplies ? 'with_replies' : 'statuses';
  const r = await getJson(`${FX}/2/profile/${name}/${path}?${q}`, rest);
  return {
    tweets: (r.results || []).map(normalizeFxTweet),
    cursor: (r.cursor && r.cursor.bottom) || null,
  };
}

/** A tweet with the conversation the API exposes around it. */
async function getThread(urlOrId, options = {}) {
  const { id } = parseTweetUrl(urlOrId);
  const r = await getJson(`${FX}/2/thread/${id}`, options);
  if (!r.status) throw new XdlError('Tweet not found', 404);
  return {
    tweet: normalizeFxTweet(r.status),
    thread: (r.thread || []).map(normalizeFxTweet),
    author: r.author ? normalizeFxUser(r.author) : null,
  };
}

/** Full-size avatar and banner URLs for a user. */
async function getProfileImages(username, options) {
  const u = await getUser(username, options);
  return {
    username: u.username,
    avatar: u.avatar,
    avatarOriginal: u.avatar ? u.avatar.replace('_400x400.', '.') : null,
    banner: u.banner,
  };
}

/** Text of a tweet only. */
async function getTweetText(urlOrId, options) {
  return (await getTweet(urlOrId, options)).text;
}

module.exports = {
  getTweet,
  getMedia,
  getVideo,
  getUser,
  getUserTweets,
  getThread,
  getProfileImages,
  getTweetText,
  parseTweetUrl,
  XdlError,
};
