const artboard = document.getElementById('artboard');
const find = id => artboard.querySelector(`[data-node-id="${id}"]`);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const pointerMotion = matchMedia('(hover: hover) and (pointer: fine)');
const media = window.portfolioMedia;
const dialog = document.getElementById('project-dialog');
const player = document.getElementById('project-player');
const mediaStatus = document.getElementById('media-status');
const projectSource = document.getElementById('project-source');
const galleryNavigation = dialog.querySelectorAll('.gallery-arrow');
let galleryIndex = null;
let scale = 1;
let opener;

function resizeArtboard() {
  scale = artboard.parentElement.clientWidth / 1440;
  artboard.style.setProperty('--art-scale', scale);
  if (layoutFolders()) requestScrollUpdate();
}

function youtubeId(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, '');
    const id = host === 'youtu.be' ? url.pathname.slice(1) :
      (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') ?
        url.searchParams.get('v') || url.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1] : '';
    return /^[\w-]{11}$/.test(id ?? '') ? id : null;
  } catch { return null; }
}

function vimeoEmbedUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, '');
    if (host !== 'vimeo.com' && host !== 'player.vimeo.com') return null;
    const match = url.pathname.match(/^\/(?:video\/)?(\d+)(?:\/([\w-]+))?\/?$/);
    if (!match) return null;
    const [, id, unlistedHash] = match;
    const embed = new URL('https://player.vimeo.com/video/' + id);
    const hash = unlistedHash || url.searchParams.get('h');
    if (hash) embed.searchParams.set('h', hash);
    embed.searchParams.set('autoplay', '1');
    embed.searchParams.set('playsinline', '1');
    return embed.href;
  } catch { return null; }
}

function clearPlayer() {
  const video = player.querySelector('video');
  if (video) {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
  player.replaceChildren();
}

function startVideo(videoUrl, poster, title) {
  const id = youtubeId(videoUrl);
  const embedUrl = id ? 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1' : vimeoEmbedUrl(videoUrl);
  const element = document.createElement(embedUrl ? 'iframe' : 'video');
  if (embedUrl) {
    element.title = title;
    element.src = embedUrl;
    element.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    element.allowFullscreen = true;
  } else {
    element.controls = true;
    element.playsInline = true;
    element.preload = 'none';
    element.poster = poster;
    element.setAttribute('aria-label', title);
    element.addEventListener('loadedmetadata', () => {
      if (player.firstElementChild === element) {
        dialog.classList.toggle('portrait-player', element.videoHeight > element.videoWidth);
      }
    }, { once:true });
  }
  player.replaceChildren(element);
  if (embedUrl) return;
  element.src = videoUrl;
  element.play().catch(() => {});
}

function presentProject({ title, poster, video, link, playOnOpen = false }) {
  clearPlayer();
  document.getElementById('dialog-title').textContent = title;
  mediaStatus.hidden = Boolean(video || link);
  projectSource.hidden = !link;
  if (link) projectSource.href = link;
  else projectSource.removeAttribute('href');
  dialog.classList.toggle('gallery-cover', galleryIndex !== null && !video);
  dialog.classList.toggle('portrait-player', Boolean(youtubeId(video) && /\/shorts\//.test(video)));
  const posterUrl = poster.currentSrc || poster.src;
  if (playOnOpen && video) {
    startVideo(video, posterUrl, title);
    return;
  }

  const preview = document.createElement('img');
  preview.src = posterUrl;
  preview.alt = title;
  player.append(preview);
  if (!video) return;

  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'video-play';
  play.textContent = '▶';
  play.setAttribute('aria-label', 'Play ' + title);
  play.addEventListener('click', () => startVideo(video, posterUrl, title), { once:true });
  player.append(play);
}

function presentGalleryItem() {
  const { title, poster, key } = photos[galleryIndex];
  presentProject({ title, poster, ...media.projects[key] });
}

function openProject(trigger, project, index = null) {
  opener = trigger;
  galleryIndex = index;
  dialog.classList.toggle('gallery-player', index !== null);
  galleryNavigation.forEach(button => { button.hidden = index === null; });
  if (index === null) presentProject(project);
  else presentGalleryItem();
  dialog.showModal();
}

function navigateGallery(direction) {
  if (galleryIndex === null) return;
  galleryIndex = (galleryIndex + direction + photos.length) % photos.length;
  presentGalleryItem();
}

galleryNavigation.forEach(button => {
  button.addEventListener('click', () => navigateGallery(Number(button.dataset.direction)));
});

dialog.addEventListener('keydown', event => {
  if (galleryIndex === null || event.target.tagName === 'VIDEO' || event.altKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    navigateGallery(event.key === 'ArrowLeft' ? -1 : 1);
  }
});

document.getElementById('close-project').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => {
  galleryIndex = null;
  clearPlayer();
  opener?.focus({ preventScroll:true });
});

function hitTarget(className, title, callback, href) {
  const target = document.createElement(href ? 'a' : 'button');
  target.className = className;
  target.setAttribute('aria-label', title);
  if (href) {
    target.href = href;
    target.target = '_blank';
    target.rel = 'noopener noreferrer';
  } else {
    target.type = 'button';
    target.addEventListener('click', () => callback(target));
  }
  return target;
}

const workAnchor = document.createElement('div');
workAnchor.id = 'work-anchor';
artboard.append(workAnchor);
artboard.querySelector('[href="#work"]').href = '#work-anchor';

const showreel = document.getElementById('showreel');
const showreelPoster = showreel.querySelector('img');
for (const link of document.querySelectorAll('a[href="#showreel"]')) {
  link.addEventListener('click', event => {
    event.preventDefault();
    const bounds = showreel.getBoundingClientRect();
    const mobile = matchMedia('(max-width:767px)').matches;
    const visibleViewport = window.visualViewport;
    const viewportHeight = mobile ? (visibleViewport?.height ?? window.innerHeight) : window.innerHeight;
    const viewportOffset = mobile ? (visibleViewport?.offsetTop ?? 0) : 0;
    const targetPosition = mobile ? viewportOffset + viewportHeight * 0.58 : viewportHeight / 2;
    const top = window.scrollY + bounds.top + bounds.height / 2 - targetPosition;
    history.replaceState(history.state, '', '#showreel');
    window.scrollTo({ top:Math.max(0, top), behavior:reducedMotion.matches ? 'auto' : 'smooth' });
  });
}
function openShowreel(trigger) {
  openProject(trigger, { title:'Showreel', poster:showreelPoster, video:media.showreel, playOnOpen:true });
}
const playShowreel = hitTarget('showreel-hit', 'Play showreel', openShowreel);
const playIcon = document.createElement('span');
playIcon.className = 'play';
playIcon.setAttribute('aria-hidden','true');
playIcon.textContent = '▶';
playShowreel.append(playIcon);
showreel.append(playShowreel);

const folderData = [
  { layers:['86:49','113:14','86:61'], cover:'113:14', artTop:3077, artLeft:28, height:940.42, title:'Sweater Knitting' },
  { layers:['86:48','113:6','86:59'], cover:'113:6', artTop:3970.45, artLeft:21.29, height:935.63, title:'Dreame' },
  { layers:['113:11','273:16','86:57'], cover:'273:16', artTop:4368.28, artLeft:28, height:893.45, title:'Liforme' },
  // The fourth mask includes transparent padding above the visible tab.
  { layers:['175:16','86:56','113:17'], cover:'113:17', artTop:4624, artLeft:28, height:956, title:'1664' }
];
const folderRunway = document.createElement('div');
folderRunway.className = 'folder-runway';
const folderStage = document.createElement('div');
folderStage.className = 'folder-stage';
const folderWindow = document.createElement('div');
folderWindow.className = 'folder-window';
folderStage.append(document.getElementById('folder-decoration').content.cloneNode(true), folderWindow);
folderRunway.append(folderStage);
artboard.after(folderRunway);
const folders = folderData.map(({layers, cover, title, ...bounds}, index) => {
  const stack = document.createElement('div');
  stack.className = 'folder-layer';
  layers.forEach(id => stack.append(find(id)));
  const artwork = stack.querySelector(`[data-node-id="${cover}"]`);
  const poster = artwork.querySelector('img');
  folderWindow.append(stack);
  const folderMedia = media.folders[index];
  const hit = hitTarget('folder-hit', 'Open ' + title, trigger => {
    openProject(trigger, { title, poster, ...folderMedia });
  }, folderMedia.link);
  const style = getComputedStyle(artwork);
  for (const property of ['left','top','width','height']) hit.style[property] = style[property];
  stack.append(hit);
  // Keep the composited artwork close to its own origin instead of thousands
  // of Figma pixels below it. The fourth cover has a display:contents wrapper.
  const positionedLayers = [...stack.querySelectorAll(':scope > *, :scope > .layer-230 > .layer-231')]
    .filter(layer => getComputedStyle(layer).display !== 'contents');
  const positions = positionedLayers.map(layer => parseFloat(getComputedStyle(layer).top));
  positionedLayers.forEach((layer, i) => { layer.style.top = `${positions[i] - bounds.artTop}px`; });
  return { stack, hit, ...bounds, index, state: {} };
});

// Artwork positions are in Figma units. The sticky section uses viewport pixels.
const folderArtworkWidth = 1362.223;
const afterFoldersStart = 5560;
const lastFolder = folders.length - 1;
const visualViewport = window.visualViewport;
const backdropFade = 48;
let folderLayout;
let folderExtra = 0;
let scrollFrame = 0;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function easeFolderSlide(progress) {
  return progress * progress * (3 - 2 * progress);
}

function layoutFolders() {
  const width = document.body.clientWidth;
  const previousCenter = folderLayout?.center ?? 0;
  const viewportHeight = width < 768 ? window.innerHeight : Math.round((parseFloat(getComputedStyle(folderStage).top) + previousCenter) * 2);
  if (folderLayout?.width === width && folderLayout.scale === scale &&
      folderLayout.viewportHeight === viewportHeight) return false;

  const gap = clamp(width * 0.024, 8, Math.min(44, viewportHeight * 0.06));
  const padding = clamp(viewportHeight * 0.025, 8, 24);
  const maxHeight = Math.max(...folders.map(folder => folder.height));
  const availableHeight = Math.max(1, viewportHeight - 2 * padding - 2 * gap - 1);
  const sideGutters = width < 768 ? 24 : 0;
  const fit = Math.min((width - sideGutters) / folderArtworkWidth, availableHeight / maxHeight);
  const heights = folders.map(({height}) => height * fit);

  // Keep the third folder in place and give the fourth the same bottom edge.
  const previousTops = heights.slice(0, lastFolder).map(height => -height / 2);
  const fourthTop = heights[lastFolder - 1] / 2 - heights[lastFolder];
  const top = Math.min(fourthTop, ...previousTops.map((value, index) => value - index * gap));
  const restingTops = [...previousTops, fourthTop].map(value => value - top);
  const stageHeight = Math.ceil(Math.max(...heights.slice(0, lastFolder)) / 2 - top);
  const center = stageHeight / 2;
  const stickyTop = width < 768 ? 0 : viewportHeight / 2 - center;
  const step = width < 768 ? clamp(viewportHeight * .19, 110, 180) : clamp(viewportHeight * .36, 180, 400);
  const release = step * (lastFolder + 0.16);
  const pinStart = (folders[0].artTop - 32) * scale;
  const runwayHeight = stageHeight + release;
  const galleryGap = clamp(32 * scale, 12, 40);
  folderExtra = (pinStart + runwayHeight + galleryGap) / scale - afterFoldersStart;
  folderLayout = { width, scale, center, stickyTop, viewportHeight, restingTops, fit, gap, step, release, mobile:width < 768 };
  folderRunway.style.width = `${width}px`;
  folderRunway.style.top = `${pinStart}px`;
  folderRunway.style.height = `${runwayHeight}px`;
  folderStage.style.height = `${stageHeight}px`;
  folderStage.style.setProperty('--folder-center', `${center}px`);
  folderStage.style.setProperty('--art-scale', scale);
  artboard.style.setProperty('--folder-extra', `${folderExtra}px`);
  return true;
}

function requestScrollUpdate() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateFolders);
}

function updateFolders() {
  scrollFrame = 0;
  if (!folderLayout) return;

  const { stickyTop, restingTops, fit, gap, step, release, mobile } = folderLayout;
  const distance = stickyTop - folderRunway.getBoundingClientRect().top;
  const held = distance >= 0 && distance < release;
  const phase = clamp(distance / step, 0, lastFolder);
  let entry = window.innerHeight - stickyTop;
  let stageBounds, screenTop, screenBottom;
  if (!mobile) {
    stageBounds = folderStage.getBoundingClientRect();
    screenTop = visualViewport?.offsetTop ?? 0;
    screenBottom = screenTop + (visualViewport?.height ?? window.innerHeight);
    entry = screenBottom - stageBounds.top;
  }
  folderStage.classList.toggle('folders-held', held);
  if (!mobile) {
    const backdrop = clamp(1 + Math.min(distance, release - distance, 0) / backdropFade, 0, 1);
    folderStage.style.setProperty('--folder-backdrop', backdrop);
    folderStage.style.setProperty('--folder-window-top', `${backdrop ? screenTop - stageBounds.top : 0}px`);
    folderStage.style.setProperty('--folder-window-bottom', `${backdrop ? stageBounds.bottom - screenBottom : 0}px`);
  }

  const active = Math.floor(phase);
  const slide = easeFolderSlide(phase - active);
  // Tuck the tabs into the stack only once the incoming folder is mostly in place.
  const tuck = easeFolderSlide(clamp((slide - 0.7) / 0.3, 0, 1));
  const stackFront = Math.min(active, lastFolder - 1);
  const settledTop = restingTops[stackFront];
  const incomingTop = restingTops[Math.min(active + 1, lastFolder)];
  const stackTop = active < lastFolder - 1
    ? settledTop + (incomingTop - settledTop - gap) * tuck
    : settledTop;

  for (const { stack, hit, artLeft, index, state } of folders) {
    const current = index === active;
    const next = held && index === active + 1 && !reducedMotion.matches;
    const visible = index <= active || next;
    const front = current || next;
    const clickable = current || (next && slide > 0.7);
    if (state.visible !== visible) stack.style.visibility = visible ? 'visible' : 'hidden';
    if (state.front !== front) stack.classList.toggle('folder-in-front', front);
    if (state.current !== current) hit.tabIndex = current ? 0 : -1;
    if (state.clickable !== clickable) hit.style.pointerEvents = clickable ? 'auto' : 'none';
    Object.assign(state, { visible, front, current, clickable });
    if (!visible) continue;

    const top = mobile
      ? restingTops[index]
      : next
        ? entry + (incomingTop - entry) * slide
        : index === lastFolder ? restingTops[index] : stackTop - (stackFront - index) * gap;
    const left = -(artLeft + folderArtworkWidth / 2) * fit;
    const horizontalEntry = mobile && next ? (folderLayout.width / 2 + folderArtworkWidth * fit / 2 + 24) * (1 - slide) : 0;
    const transform = `translate3d(${left + horizontalEntry}px, ${top}px, 0) scale(${fit})`;
    if (state.transform !== transform) {
      stack.style.transform = transform;
      state.transform = transform;
    }
  }
}

const photos = [
  { group:'81:106', artwork:'118:21', key:'bank', title:'Belarusbank' },
  { group:'81:110', artwork:'180:237', extra:'180:240', key:'lighthouse', title:'Vei Brand' },
  { group:'81:97', artwork:'151:2', extra:'180:236', key:'stitch', title:'Stitch' },
  { group:'82:118', artwork:'118:23', key:'uneek', title:'Uneek' },
  { group:'81:114', artwork:'118:34', key:'sitronics', title:'A100' },
  { group:'85:180', artwork:'282:3', key:'flex', title:'Dinosaur' },
  { group:'85:176', artwork:'118:28', key:'mts', title:'MTS' },
  { group:'85:184', artwork:'118:22', key:'vfx', title:'VFX' },
  { group:'85:188', artwork:'118:25', key:'avtocrat', title:'Avtocrat' },
  { group:'85:192', artwork:'118:35', key:'darida', title:'Darida' }
].map((project, index) => {
  const group = find(project.group);
  const artwork = find(project.artwork);
  const extra = project.extra ? find(project.extra) : null;
  const bounds = artwork.getBoundingClientRect();
  const origin = artboard.getBoundingClientRect();
  const left = (bounds.left - origin.left) / scale;
  const top = (bounds.top - origin.top) / scale;
  const width = bounds.width / scale;
  const height = bounds.height / scale;
  const layer = document.createElement('div');
  layer.className = 'photo-layer';
  layer.style.transformOrigin = `${left + width / 2}px ${top - 26}px`;
  group.before(layer);
  layer.append(group);
  if (extra) layer.append(extra);
  const poster = artwork.querySelector('img');
  const hit = hitTarget('photo-hit', 'Open ' + project.title, trigger => {
    openProject(trigger, null, index);
  }, media.projects[project.key].link);
  Object.assign(hit.style,{
    left:`${left + width * .09}px`, top:`${top + height * .08}px`,
    width:`${width * .82}px`, height:`${height * .84}px`
  });
  layer.append(hit);
  return { layer, left, top, width, height, poster, key:project.key, title:project.title, strength:0 };
});

let pointer = null;
let photoFrame = 0;
function animatePhotos(now) {
  photoFrame = 0;
  if (reducedMotion.matches || !pointerMotion.matches) {
    photos.forEach(photo => photo.layer.style.removeProperty('--swing'));
    return;
  }
  const root = artboard.getBoundingClientRect();
  let closest = Infinity;
  if (pointer) {
    for (const photo of photos) {
      const dx = pointer.x - root.left - (photo.left + photo.width / 2) * scale;
      const dy = pointer.y - root.top - (photo.top + photo.height / 2 + folderExtra) * scale;
      photo.distance = Math.hypot(dx, dy);
      closest = Math.min(closest, photo.distance);
    }
  }
  let moving = false;
  for (const photo of photos) {
    const radius = Math.max(90, 280 * scale);
    const influence = closest < radius * .72 ? Math.max(0, 1 - photo.distance / radius) : 0;
    photo.strength += (influence - photo.strength) * .14;
    if (photo.strength > .002) moving = true;
    const angle = Math.sin(now / 210 + photo.left / 160) * 5.5 * photo.strength;
    photo.layer.style.setProperty('--swing', `${angle.toFixed(2)}deg`);
  }
  if (moving) photoFrame = requestAnimationFrame(animatePhotos);
}

function updatePointer(event) {
  if (document.documentElement.classList.contains('mobile-layout') || !pointerMotion.matches || reducedMotion.matches) return;
  const y = (event.clientY - artboard.getBoundingClientRect().top) / scale;
  pointer = y > afterFoldersStart + folderExtra && y < 7110 + folderExtra ? {x:event.clientX,y:event.clientY} : null;
  if (!photoFrame) photoFrame = requestAnimationFrame(animatePhotos);
}

// Keep the artwork below the folder stack in its original relative positions.
const afterFolders = document.createElement('div');
afterFolders.className = 'after-folders';
for (const layer of [...artboard.children]) {
  if (Number.parseFloat(getComputedStyle(layer).top) >= afterFoldersStart) {
    afterFolders.append(layer);
  }
}
artboard.append(afterFolders);

const contactItems = [
  { name:'Telegram', background:'183:246', icon:'184:257', label:'184:260' },
  { name:'Instagram', background:'184:264', icon:'184:254', label:'184:261' },
  { name:'Behance', background:'184:266', icon:'184:256', label:'184:262' },
  { name:'Email', background:'184:268', icon:'184:258', label:'184:263' }
];
const contacts = document.createElement('div');
contacts.className = 'contact-rows';
afterFolders.append(contacts);
const contactGlow = document.getElementById('contact-glow');
contactItems.forEach(({ name, background, icon, label }, index) => {
  const art = find(background);
  const opensForm = name === 'Email';
  const target = document.createElement(opensForm ? 'button' : 'a');
  target.className = 'contact-hit';
  target.setAttribute('aria-label', name);
  const style = getComputedStyle(art);
  for (const property of ['left','top','width','height']) target.style[property] = style[property];
  const url = media.contacts[name];
  if (opensForm) {
    target.type = 'button';
    target.dataset.contactEmail = '';
    target.setAttribute('aria-haspopup', 'dialog');
    target.setAttribute('aria-controls', 'contact-dialog');
  } else if (url) {
    target.href = url;
    target.target = '_blank';
    target.rel = 'noopener noreferrer';
  } else {
    target.setAttribute('aria-disabled','true');
  }
  if (opensForm || url) target.append(contactGlow.content.cloneNode(true));
  const row = document.createElement('div');
  row.className = 'contact-row';
  row.style.setProperty('--arrival-delay', `${index * 135}ms`);
  row.append(art, find(icon), find(label), target);
  contacts.append(row);
});

window.addEventListener('scroll', () => {
  requestScrollUpdate();
  if (pointer && !photoFrame) photoFrame = requestAnimationFrame(animatePhotos);
}, { passive:true });
function updateDesktopViewport() {
  if (!folderLayout?.mobile) requestScrollUpdate();
}
visualViewport?.addEventListener('resize', updateDesktopViewport, { passive:true });
visualViewport?.addEventListener('scroll', updateDesktopViewport, { passive:true });
artboard.addEventListener('pointermove', updatePointer, { passive:true });
artboard.addEventListener('pointerleave', () => { pointer = null; });
reducedMotion.addEventListener('change', () => {
  requestScrollUpdate();
  if (!photoFrame) photoFrame = requestAnimationFrame(animatePhotos);
});

new ResizeObserver(resizeArtboard).observe(artboard.parentElement);
window.addEventListener('resize', resizeArtboard, { passive:true });
resizeArtboard();

const envelopeSection = find('258:22');
if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  const revealTargets = new Map([
    [envelopeSection, { section:envelopeSection, className:'envelopes' }],
    [find(contactItems[0].background), { section:contacts, className:'contacts' }]
  ]);
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      const { section, className } = revealTargets.get(target);
      section.classList.add(className + '-visible');
      observer.unobserve(target);
    }
  }, { rootMargin:'0px 0px -12% 0px', threshold:0.15 });
  for (const [target, { section, className }] of revealTargets) {
    section.classList.add(className + '-animated');
    observer.observe(target);
  }
}
