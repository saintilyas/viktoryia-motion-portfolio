{
  const video = document.querySelector('.hero-background video');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  let inView = !('IntersectionObserver' in window);

  function updateBackdrop() {
    if (reducedMotion.matches) {
      video.pause();
      video.hidden = true;
      if (video.hasAttribute('src')) {
        video.removeAttribute('src');
        video.load();
      }
      return;
    }

    if (!video.hasAttribute('src')) video.src = video.dataset.src;
    if (root.classList.contains('loading')) return;
    if (!inView || document.hidden) {
      video.pause();
      return;
    }

    video.muted = true;
    video.hidden = false;
    video.play().catch(() => { video.hidden = true; });
  }

  video.addEventListener('error', () => { video.hidden = true; });
  document.addEventListener('portfolio-ready', updateBackdrop, { once:true });
  document.addEventListener('visibilitychange', updateBackdrop);
  reducedMotion.addEventListener('change', updateBackdrop);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updateBackdrop();
    });
    observer.observe(video.parentElement);
  }
  updateBackdrop();
}
