
const input = document.querySelector('#post-url');
const button = document.querySelector('#download-btn');
const statusEl = document.querySelector('#status');
const results = document.querySelector('#results');

document.querySelector('#year').textContent = new Date().getFullYear();

function setStatus(message, kind = 'error') {
  statusEl.textContent = message;
  statusEl.style.color =
    kind === 'success' ? '#9be4c4' : '#ffc2d8';
}

function clearResults() {
  results.hidden = true;
  results.replaceChildren();
}

function validateInstagramUrl(value) {
  let url;

  try {
    url = new URL(value);
  } catch {
    throw new Error('Please enter a valid Instagram URL.');
  }

  if (!['https:', 'http:'].includes(url.protocol)) {
    throw new Error('Please use a valid Instagram web link.');
  }

  if (!['instagram.com', 'www.instagram.com'].includes(
    url.hostname.toLowerCase()
  )) {
    throw new Error('Only Instagram links are accepted.');
  }

  if (url.username || url.password) {
    throw new Error('Invalid Instagram URL.');
  }

  const match = url.pathname.match(
    /^\/(p|reel|reels|tv)\/([A-Za-z0-9_-]+)\/?$/
  );

  if (!match) {
    throw new Error(
      'Use a valid Instagram post, Reel or video link.'
    );
  }

  return `https://www.instagram.com/${match[1]}/${match[2]}/`;
}

button.addEventListener('click', async () => {
  clearResults();

  let permalink;

  try {
    permalink = validateInstagramUrl(input.value.trim());
  } catch (error) {
    setStatus(error.message);
    return;
  }

  button.disabled = true;
  button.querySelector('span').textContent = 'Checking...';

  setStatus('Checking your Instagram link...', 'success');

  try {
    const response = await fetch('/api/resolve', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ url: permalink })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || 'Media retrieval is currently unavailable.'
      );
    }

    if (!Array.isArray(data.items) || data.items.length === 0) {
      throw new Error('No downloadable media was returned.');
    }

    setStatus('Media found. Choose a file to download.', 'success');

    data.items.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = 'media-item';

      const label = document.createElement('span');
      label.textContent =
        `${index + 1}. ${item.type === 'VIDEO' ? 'Video' : 'Image'} file`;

      const link = document.createElement('a');
      link.href = item.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.download =
        item.filename || `instadownload-${index + 1}`;
      link.textContent = 'Download ↗';

      row.append(label, link);
      results.append(row);
    });

    results.hidden = false;

  } catch (error) {
    setStatus(
      error.message || 'Unable to process your request.'
    );
  } finally {
    button.disabled = false;
    button.querySelector('span').textContent = 'Find media';
  }
});

input.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    button.click();
  }
});
