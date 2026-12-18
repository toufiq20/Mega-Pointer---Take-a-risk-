// Mobile helpers: drawer button, fullscreen, landscape lock, rotate hint, service worker.
(function () {
  const b = document.body;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone) b.classList.add('mp-standalone');

  const drawer = document.createElement('button');
  drawer.id = 'mpDrawerBtn'; drawer.type = 'button'; drawer.textContent = '☰'; drawer.title = 'Players & settings';
  drawer.onclick = e => { e.stopPropagation(); b.classList.toggle('drawer'); };
  b.append(drawer);
  // tapping outside the drawer closes it
  document.addEventListener('pointerdown', e => {
    if (b.classList.contains('drawer') && !e.target.closest('aside') && e.target !== drawer) b.classList.remove('drawer');
  }, true);
  // opening settings from the drawer: close it so the dialog is visible
  document.addEventListener('click', e => { if (e.target.closest('#settings')) b.classList.remove('drawer'); });

  const root = document.documentElement;
  async function lockLandscape() { try { await screen.orientation.lock('landscape'); } catch {} }
  const fs = document.createElement('button');
  fs.id = 'mpFsBtn'; fs.type = 'button'; fs.textContent = '⛶'; fs.title = 'Fullscreen';
  fs.onclick = async e => {
    e.stopPropagation();
    try { if (document.fullscreenElement) await document.exitFullscreen(); else { await (root.requestFullscreen || root.webkitRequestFullscreen).call(root); lockLandscape(); } } catch {}
  };
  b.append(fs);
  document.addEventListener('fullscreenchange', () => b.classList.toggle('mp-fs', !!document.fullscreenElement));

  const rot = document.createElement('div');
  rot.id = 'mpRotate';
  rot.innerHTML = '<div class="ico">📱</div><div><b>Turn your phone sideways</b><br>Mega Pointer plays best in landscape.</div>';
  const go = document.createElement('button'); go.textContent = 'Go fullscreen & lock landscape';
  go.onclick = async () => { try { await (root.requestFullscreen || root.webkitRequestFullscreen).call(root); } catch {} lockLandscape(); };
  rot.append(go); b.append(rot);

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
