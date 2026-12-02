async function preparePortfolio() {
  const page = document.querySelector('main');
  const progress = document.getElementById('loading-progress');
  const percent = document.getElementById('loading-percent');
  page.setAttribute('aria-busy', 'true');
  page.inert = true;

  try {
    const assets = [...document.querySelectorAll('img')].map(image => image.decode());
    for (const element of page.querySelectorAll('[style*="mask-image"]')) {
      const url = getComputedStyle(element).maskImage.match(/^url\(["']?(.*?)["']?\)$/)?.[1];
      if (!url) continue;
      const mask = new Image();
      mask.src = url;
      assets.push(mask.decode());
    }
    assets.push(document.fonts.ready);
    if (document.readyState !== 'complete') {
      assets.push(new Promise(resolve => window.addEventListener('load', resolve, { once:true })));
    }

    let complete = 0;
    await Promise.allSettled(assets.map(asset => asset.finally(() => {
      const value = Math.floor(++complete / assets.length * 100);
      progress.value = value;
      percent.value = value + '%';
    })));
  } finally {
    page.inert = false;
    page.removeAttribute('aria-busy');
    document.documentElement.classList.remove('loading');
    document.dispatchEvent(new Event('portfolio-ready'));
  }
}

preparePortfolio();
