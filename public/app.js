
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

button.addEventListener('click', async () => {
  clearResults();

  const url = input.value.trim();

  if (!url) {
    setStatus('Please paste an Instagram post or Reel link.');
    return;
  }

  button.disabled = true;
  button.querySelector('span').textContent = 'Checking...';

  setStatus('Validating your Instagram link...', 'success');

  try {
    const response = await fetch('/api/resolve', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ url })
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
      link.download = item.filename || `instadownload-${index + 1}`;
      link.textContent = 'Download ↗';

      row.append(label, link);
      results.append(row);
    });

    results.hidden = false;

  } catch (error) {
    setStatus(error.message || 'Something went wrong.');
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
