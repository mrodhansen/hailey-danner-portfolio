// Loaded in <head> on every page, so the right theme is on the page before anything is drawn.
// The owner picks the theme in /manage/. The portfolio server stores that choice.
(function () {
  'use strict';

  // The portfolio server only accepts theme names from its own fixed list
  // (index, broadsheet, night, gallery, sagebrush, wire, capitol), so each
  // theme here is stored under one of those names. "key" is the name this
  // site uses; "serverId" is the name the server stores.
  var THEMES = [
    {
      key: 'street',
      serverId: 'index',
      name: '8th Street',
      note: 'Bold. Blocks of charcoal, gray and tan with big headlines.',
    },
    {
      key: 'syllabus',
      serverId: 'wire',
      name: 'Syllabus',
      note: 'Simple and clean. A white page, thin lines and a dated list of stories.',
    },
    {
      key: 'fall',
      serverId: 'sagebrush',
      name: 'Fall Semester',
      note: 'Warm and cozy. Cream paper, brick red, soft type and photo cards.',
    },
  ];

  var root = document.documentElement;
  var slugMeta = document.querySelector('meta[name="portfolio-slug"]');
  var slug = slugMeta ? slugMeta.getAttribute('content') || 'default' : 'default';
  // The last theme the server reported, so a returning visitor sees it at once.
  var CACHE_KEY = 'portfolio:theme-cache:' + slug;
  // Set while this browser tab is trying a theme out. Nobody else is affected.
  var PREVIEW_KEY = 'portfolio:theme-preview:' + slug;

  function byKey(key) {
    for (var i = 0; i < THEMES.length; i += 1) {
      if (THEMES[i].key === key) return THEMES[i];
    }
    return null;
  }

  function byServerId(serverId) {
    for (var i = 0; i < THEMES.length; i += 1) {
      if (THEMES[i].serverId === serverId) return THEMES[i];
    }
    return null;
  }

  // Browsers can refuse storage (private windows, blocked cookies). The theme
  // then comes from the page itself and from the server, without the shortcut.
  function read(storageName, key) {
    try {
      return window[storageName].getItem(key);
    } catch (err) {
      return null;
    }
  }

  function write(storageName, key, value) {
    try {
      if (value === null) window[storageName].removeItem(key);
      else window[storageName].setItem(key, value);
    } catch (err) {
      // Nothing to do: the theme still applies for this page view.
    }
  }

  // The theme build.py wrote into the page: the one shown when nothing else is known.
  var builtIn = byKey(root.getAttribute('data-theme')) || THEMES[0];

  function show(theme) {
    root.setAttribute('data-theme', theme.key);
    var meta = document.querySelector('meta[name="theme-color"]');
    var color = getComputedStyle(root).getPropertyValue('--theme-color').trim();
    if (meta && color) meta.setAttribute('content', color);
  }

  // ?theme=syllabus starts a preview in this tab. ?theme=off ends it.
  var params = new URLSearchParams(window.location.search);
  var asked = params.get('theme');
  if (asked !== null) {
    write('sessionStorage', PREVIEW_KEY, byKey(asked) ? asked : null);
    params.delete('theme');
    var query = params.toString();
    window.history.replaceState(null, '', window.location.pathname + (query ? '?' + query : '') + window.location.hash);
  }

  var preview = byKey(read('sessionStorage', PREVIEW_KEY));
  show(preview || byKey(read('localStorage', CACHE_KEY)) || builtIn);

  // Called with the theme name the server sent. Remembers it, and shows it
  // unless this tab is previewing a different theme.
  function applySaved(serverId) {
    var theme = byServerId(serverId);
    if (!theme) {
      console.warn('The server sent a theme this site does not have: ' + serverId + '. Showing ' + builtIn.name + '.');
      theme = builtIn;
    }
    write('localStorage', CACHE_KEY, theme.key);
    if (!preview) show(theme);
    return theme;
  }

  function showPreviewBar() {
    if (!preview || !document.body) return;
    root.classList.add('is-previewing');

    var bar = document.createElement('div');
    bar.className = 'preview-bar';
    bar.setAttribute('role', 'status');

    var text = document.createElement('span');
    text.textContent = 'Previewing the “' + preview.name + '” theme. Only this tab sees it.';
    bar.appendChild(text);

    var stop = document.createElement('button');
    stop.type = 'button';
    stop.textContent = 'Stop previewing';
    stop.addEventListener('click', function () {
      write('sessionStorage', PREVIEW_KEY, null);
      window.location.reload();
    });
    bar.appendChild(stop);

    document.body.appendChild(bar);

    // The page's bottom padding, and the Manage page's save bar and short messages, sit along
    // the bottom of the window too. They read the bar's height from here to stay clear of it.
    function shareHeight() {
      root.style.setProperty('--preview-bar-height', bar.offsetHeight + 'px');
    }
    shareHeight();
    window.addEventListener('resize', shareHeight);
  }

  document.addEventListener('DOMContentLoaded', showPreviewBar);

  window.PortfolioTheme = {
    THEMES: THEMES,
    builtIn: builtIn,
    byServerId: byServerId,
    applySaved: applySaved,
  };
})();
