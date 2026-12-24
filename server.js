
require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '10kb' }));

app.use('/api/', rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false
}));

app.use(express.static(path.join(__dirname, 'public')));

function normalizeInstagramUrl(input) {
  let url;

  try {
    url = new URL(input);
  } catch {
    throw new Error('Please enter a valid Instagram URL.');
  }

  if (
    !['instagram.com', 'www.instagram.com'].includes(
      url.hostname.toLowerCase()
    )
  ) {
    throw new Error('Only Instagram links are supported.');
  }

  if (url.username || url.password) {
    throw new Error('Invalid URL.');
  }

  const match = url.pathname.match(
    /^\/(p|reel|reels|tv)\/([A-Za-z0-9_-]+)\/?$/
  );

  if (!match) {
    throw new Error('Please enter a valid Instagram post or Reel URL.');
  }

  return `https://www.instagram.com/${match[1]}/${match[2]}/`;
}

// Provider integration will be added after its authorization
// and API documentation have been verified.
app.post('/api/resolve', async (req, res) => {
  try {
    const permalink = normalizeInstagramUrl(
      String(req.body?.url || '').trim()
    );

    res.status(503).json({
      error: 'Media retrieval is not configured yet. Please try again later.',
      permalink
    });
  } catch (error) {
    res.status(400).json({
      error: error.message || 'Something went wrong.'
    });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'InstaDownload'
  });
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`InstaDownload running on port ${PORT}`);
});
