{
  const mobileViewport = matchMedia('(max-width:767px)');
  const mobile = document.querySelector('.mobile-portfolio');
  const moved = [];
  const section = name => mobile.querySelector('.mobile-' + name);

  function place(node, destination) {
    const marker = document.createComment('');
    node.before(marker);
    moved.push({ node, marker, destination });
  }

  for (const selector of ['.layer-6','.layer-246','.layer-243','.layer-242','.hero-background','.layer-251']) {
    place(artboard.querySelector(selector), section('hero'));
  }
  const photograph = find('62:19').querySelector('img').cloneNode();
  photograph.className = 'mobile-portrait';
  photograph.alt = 'Viktoryia Zhuk';
  photograph.sizes = '(max-width:767px) 46vw, 220px';
  const portraitFrame = document.createElement('div');
  portraitFrame.className = 'mobile-portrait-frame';
  const portraitCaption = document.createElement('span');
  portraitCaption.className = 'mobile-portrait-caption';
  portraitCaption.textContent = find('62:29').textContent.trim();
  portraitFrame.append(photograph, portraitCaption);
  section('about').prepend(portraitFrame);

  function copyHeading(source, id) {
    const heading = document.createElement('h2');
    heading.textContent = source.textContent.trim();
    if (id) heading.id = id;
    return heading;
  }

  const aboutTitle = document.getElementById('about');
  const educationTitle = find('71:66');
  const workTitle = copyHeading(aboutTitle, 'mobile-about');
  const coursesTitle = copyHeading(educationTitle, 'mobile-education');
  const workCopy = find('71:70');
  const courseCopy = find('71:65');
  section('about').append(workTitle, coursesTitle);
  place(workCopy, section('experience'));
  place(courseCopy, section('education'));
  workTitle.after(section('experience'));
  coursesTitle.after(section('education'));
  for (const el of find('120:8').querySelectorAll('br')) {
    el.after(' ');
  }

  place(artboard.querySelector('.layer-252'), section('showcase'));
  place(showreel, section('showcase'));
  place(folderRunway, section('works'));

  for (const { layer, poster } of photos) {
    const target = layer.querySelector('.photo-hit');
    const thumbnail = poster.cloneNode();
    thumbnail.className = 'mobile-thumbnail';
    thumbnail.loading = 'lazy';
    thumbnail.alt = '';
    target.append(thumbnail);
    place(target, section('gallery'));
  }
  place(find('258:24'), section('socials'));
  place(envelopeSection, section('socials'));
  const contactHeading = document.getElementById('contact');
  const smile = document.createElement('span');
  smile.className = 'contact-smile';
  smile.textContent = ':)';
  smile.setAttribute('aria-hidden', 'true');
  contactHeading.append(smile);
  place(contactHeading, section('contact'));
  place(contacts, section('contact'));
  for (const row of contacts.children) {
    const icon = row.querySelector('img').cloneNode();
    icon.className = 'mobile-contact-icon';
    row.append(icon);
  }

  const desktopLinks = [
    [artboard.querySelector('[href="#work-anchor"]'), '#work-anchor', '#mobile-work'],
    [artboard.querySelector('[href="#about"]'), '#about', '#mobile-about']
  ];

  function switchLayout() {
    const isMobile = mobileViewport.matches;
    document.documentElement.classList.toggle('mobile-layout', isMobile);
    for (const { node, marker, destination } of moved) {
      if (isMobile) destination.append(node);
      else marker.after(node);
    }
    for (const [link, desktopHref, mobileHref] of desktopLinks) {
      link.href = isMobile ? mobileHref : desktopHref;
    }
    resizeArtboard();
    requestScrollUpdate();

    const id = location.hash.slice(1);
    const anchor = { about:'mobile-about', 'work-anchor':'mobile-work', work:'mobile-work' }[id];
    if (isMobile && anchor && document.readyState === 'interactive') {
      requestAnimationFrame(() => document.getElementById(anchor).scrollIntoView({ behavior:'instant' }));
    }
  }

  const title = artboard.querySelector('.layer-243 h1');
  function alignHeroBadge() {
    if (!mobileViewport.matches) return;
    const width = title.getBoundingClientRect().width;
    section('hero').style.setProperty('--hero-title-width', width + 'px');
  }
  switchLayout();
  requestAnimationFrame(alignHeroBadge);
  document.fonts.ready.then(alignHeroBadge);
  new ResizeObserver(alignHeroBadge).observe(title);
  window.addEventListener('resize', alignHeroBadge, { passive:true });
  mobileViewport.addEventListener('change', () => {
    switchLayout();
    requestAnimationFrame(alignHeroBadge);
  });
}
