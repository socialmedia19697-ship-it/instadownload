require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '10kb' }));
app.use('/api/', rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false }));
app.use(express.static(path.join(__dirname, 'public')));

function normalizeInstagramUrl(input) {
  let url;
  try { url = new URL(input); } catch { throw new Error('Enter a valid Instagram URL.'); }
  if (!['instagram.com', 'www.instagram.com'].includes(url.hostname.toLowerCase())) {
    throw new Error('Only instagram.com links are accepted.');
  }
  if (url.username || url.password) throw new Error('Invalid URL.');
  const match = url.pathname.match(/^\/(p|reel|reels|tv)\/([A-Za-z0-9_-]+)\/?$/);
  if (!match) throw new Error('Use a post, Reel or video URL such as instagram.com/reel/SHORTCODE/.');
  return `https://www.instagram.com/${match[1]}/${match[2]}/`;
}

function requireMetaConfig() {
  const { IG_USER_ID, IG_ACCESS_TOKEN, GRAPH_API_VERSION } = process.env;
  if (!IG_USER_ID || !IG_ACCESS_TOKEN || !GRAPH_API_VERSION || GRAPH_API_VERSION.includes('XX')) {
    const err = new Error('The website is not connected to Meta yet. Add IG_USER_ID, IG_ACCESS_TOKEN and GRAPH_API_VERSION in your hosting environment.');
    err.status = 503;
    throw err;
  }
  return { IG_USER_ID, IG_ACCESS_TOKEN, GRAPH_API_VERSION };
}

async function graphGet(url) {
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error) {
    const message = data?.error?.message || 'Meta could not return this media.';
    const err = new Error(message);
    err.status = response.status || 502;
    throw err;
  }
  return data;
}

app.post('/api/resolve', async (req, res) => {
  try {
    const permalink = normalizeInstagramUrl(String(req.body?.url || '').trim());
    const { IG_USER_ID, IG_ACCESS_TOKEN, GRAPH_API_VERSION } = requireMetaConfig();
    const fields = 'id,caption,media_type,media_url,permalink,children{id,media_type,media_url}';
    let next = `https://graph.instagram.com/${GRAPH_API_VERSION}/${encodeURIComponent(IG_USER_ID)}/media?fields=${encodeURIComponent(fields)}&limit=100&access_token=${encodeURIComponent(IG_ACCESS_TOKEN)}`;
    let found = null;
    // Search only media returned for the account that authorized this app.
    for (let page = 0; next && page < 5; page++) {
      const data = await graphGet(next);
      found = (data.data || []).find(item => {
        try { return normalizeInstagramUrl(item.permalink) === permalink; } catch { return false; }
      });
      if (found) break;
      next = data.paging?.next || null;
    }
    if (!found) return res.status(404).json({ error: 'This post was not found in the connected account’s authorized media. This starter does not download arbitrary public posts.' });
    const items = [];
    if (found.media_type === 'CAROUSEL_ALBUM' && found.children?.data?.length) {
      found.children.data.forEach((child, index) => {
        if (child.media_url) items.push({ id: child.id, type: child.media_type, url: child.media_url, filename: `instadownload-${child.media_type === 'VIDEO' ? 'video' : 'image'}-${index + 1}` });
      });
    } else if (found.media_url) {
      items.push({ id: found.id, type: found.media_type, url: found.media_url, filename: `instadownload-${found.media_type === 'VIDEO' ? 'video' : 'image'}` });
    }
    if (!items.length) return res.status(404).json({ error: 'Meta did not provide a downloadable media URL for this post. The media may be unsupported or unavailable through the API.' });
    res.json({ permalink, mediaType: found.media_type, items });
  } catch (error) {
    res.status(error.status || 400).json({ error: error.message || 'Something went wrong.' });
  }
});

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'InstaDownload' }));
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.listen(PORT, () => console.log(`InstaDownload running on http://localhost:${PORT}`));
