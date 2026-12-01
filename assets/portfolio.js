// Redraws the public pages from the portfolio server.
// build.py writes the same markup into the static pages, so every element
// built here has a twin there. Change both together.
(function () {
  'use strict';

  var AP_MONTHS = [
    'Jan.', 'Feb.', 'March', 'April', 'May', 'June',
    'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.',
  ];

  // How many closing lines the home page shows under "The last word".
  var VOICE_COUNT = 6;
  var QUOTE_MARKS = ['“', '"'];

  // Photo widths asked of the image service. build.py asks for the same ones,
  // so the photos the static page already loaded are reused here.
  var LEAD_PHOTO_WIDTH = 1200;
  var ROW_PHOTO_WIDTH = 800;
  var STORY_PHOTO_WIDTH = 1600;

  function getMeta(name) {
    var el = document.querySelector('meta[name="' + name + '"]');
    return el ? (el.getAttribute('content') || '').trim() : '';
  }

  var apiBase = getMeta('portfolio-api').replace(/\/+$/, '');
  var slug = getMeta('portfolio-slug');
  if (!apiBase || !slug) return;

  function byId(id) {
    return document.getElementById(id);
  }

  function setText(id, text) {
    var el = byId(id);
    if (el) el.textContent = text;
  }

  function make(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  // An arrow icon. kind is '', 'left', 'down' or 'out' (leaves the site).
  function arrow(kind) {
    var span = make('span', kind ? 'arrow arrow-' + kind : 'arrow');
    span.setAttribute('aria-hidden', 'true');
    return span;
  }

  function resolveApiUrl(url) {
    if (!url) return '';
    if (/^https?:\/\//i.test(url)) return url;
    if (url.charAt(0) === '/') return apiBase + url;
    return apiBase + '/' + url;
  }

  // Photos hosted by The Arbiter come through i0.wp.com, which resizes to the
  // width named in ?w=. Uploaded photos are served as they are.
  function photoUrl(url, width) {
    var resolved = resolveApiUrl(url);
    if (!/^https:\/\/i[0-3]\.wp\.com\//.test(resolved)) return resolved;
    return resolved.replace(/([?&]w=)\d+/, '$1' + width);
  }

  function isIsoDate(iso) {
    return Boolean(iso) && /^\d{4}-\d{2}-\d{2}$/.test(iso);
  }

  function apMonthDay(iso) {
    if (!isIsoDate(iso)) return iso || '';
    var label = AP_MONTHS[Number(iso.slice(5, 7)) - 1];
    if (!label) return iso;
    return label + ' ' + Number(iso.slice(8, 10));
  }

  function apDate(iso) {
    if (!isIsoDate(iso)) return iso || '';
    return apMonthDay(iso) + ', ' + Number(iso.slice(0, 4));
  }

  function pad2(number) {
    return String(number).padStart(2, '0');
  }

  function formatBytes(bytes) {
    var n = Number(bytes) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return Math.round(n / 1024) + ' KB';
    return (n / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function joinNames(names) {
    if (!names || names.length === 0) return '';
    if (names.length === 1) return names[0];
    return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  }

  function isSafeHttpUrl(raw) {
    try {
      var u = new URL(raw);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch (err) {
      return false;
    }
  }

  function hasQuote(text) {
    return QUOTE_MARKS.some(function (mark) {
      return text.indexOf(mark) !== -1;
    });
  }

  function opensOnQuote(text) {
    return QUOTE_MARKS.indexOf(text.charAt(0)) !== -1;
  }

  function appendSafeNodes(target, sourceNode) {
    for (var i = 0; i < sourceNode.childNodes.length; i += 1) {
      var child = sourceNode.childNodes[i];
      if (child.nodeType === Node.TEXT_NODE) {
        target.appendChild(document.createTextNode(child.nodeValue || ''));
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        var tag = child.tagName.toLowerCase();
        if (tag === 'a') {
          var href = child.getAttribute('href') || '';
          if (isSafeHttpUrl(href)) {
            var a = document.createElement('a');
            a.href = href;
            a.target = '_blank';
            a.rel = 'noopener';
            appendSafeNodes(a, child);
            target.appendChild(a);
          } else {
            appendSafeNodes(target, child);
          }
        } else if (tag === 'em' || tag === 'strong') {
          var el = document.createElement(tag);
          appendSafeNodes(el, child);
          target.appendChild(el);
        } else {
          appendSafeNodes(target, child);
        }
      }
    }
  }

  function renderParagraph(rawHtml) {
    var p = document.createElement('p');
    var doc = new DOMParser().parseFromString('<div>' + rawHtml + '</div>', 'text/html');
    var wrapper = doc.body.firstChild;
    if (wrapper) {
      appendSafeNodes(p, wrapper);
    } else {
      p.textContent = rawHtml;
    }
    return p;
  }

  // A paragraph that opens on a quote is marked as someone else talking, and
  // a closing paragraph with a quote in it is set apart as the last word.
  function renderStoryText(target, paragraphs) {
    target.textContent = '';
    paragraphs.forEach(function (rawHtml, index) {
      var p = renderParagraph(rawHtml);
      var text = p.textContent.trim();
      if (index === paragraphs.length - 1 && hasQuote(text)) {
        p.className = 'kicker';
      } else if (opensOnQuote(text)) {
        p.className = 'says';
      }
      target.appendChild(p);
    });
  }

  function storyPosition(number, total) {
    return 'No. ' + pad2(number) + ' of ' + total;
  }

  function applyPortfolioChrome(portfolio, totalArticles, totalDocuments) {
    if (window.PortfolioTheme) window.PortfolioTheme.applySaved(portfolio.theme);

    var mark = document.querySelector('.site-header .mark');
    if (mark) mark.textContent = portfolio.name;

    var navWorkCount = byId('nav-work-count');
    if (navWorkCount && typeof totalArticles === 'number') {
      navWorkCount.textContent = String(totalArticles);
    }

    var navDocsLink = byId('nav-documents');
    if (navDocsLink && typeof totalDocuments === 'number') {
      navDocsLink.hidden = totalDocuments === 0;
      setText('nav-documents-count', String(totalDocuments));
    }

    var navOut = document.querySelector('.nav a.out');
    if (navOut) {
      if (portfolio.authorUrl && isSafeHttpUrl(portfolio.authorUrl)) {
        navOut.href = portfolio.authorUrl;
        navOut.hidden = false;
      } else {
        navOut.hidden = true;
      }
    }

    setText('footer-copy', '© ' + new Date().getFullYear() + ' ' + portfolio.name);
    if (portfolio.footerNote) setText('footer-note', portfolio.footerNote);
  }

  function renderSign(portfolio, totalDocuments) {
    var authorLink = byId('hero-author-link');
    if (authorLink) {
      if (portfolio.authorUrl && isSafeHttpUrl(portfolio.authorUrl)) {
        authorLink.href = portfolio.authorUrl;
        authorLink.hidden = false;
        setText('hero-author-label', portfolio.authorLinkLabel || 'External profile');
      } else {
        authorLink.hidden = true;
      }
    }
    var docsLink = byId('sign-documents');
    if (docsLink) docsLink.hidden = totalDocuments === 0;
  }

  function renderStats(articles) {
    var statsEl = byId('hero-stats');
    if (!statsEl) return;

    var totalWords = articles.reduce(function (sum, a) {
      return sum + (Number(a.wordCount) || 0);
    }, 0);
    var items = [
      { label: articles.length === 1 ? 'Published article' : 'Published articles', value: String(articles.length) },
      { label: 'Words published', value: totalWords.toLocaleString('en-US') },
    ];
    if (articles.length > 0) {
      var first = articles[articles.length - 1].date || '';
      var latest = articles[0].date || '';
      items.push({ label: 'First byline, ' + first.slice(0, 4), value: apMonthDay(first) });
      items.push({ label: 'Latest byline, ' + latest.slice(0, 4), value: apMonthDay(latest) });
    }

    statsEl.textContent = '';
    items.forEach(function (item) {
      var box = make('div', 'stat');
      box.appendChild(make('dt', 'label', item.label));
      box.appendChild(make('dd', '', item.value));
      statsEl.appendChild(box);
    });
  }

  function renderFilters(articles) {
    var filtersEl = document.querySelector('.filters');
    if (!filtersEl) return;

    var sections = [];
    var seen = {};
    articles.forEach(function (a) {
      var name = (a.section || '').trim();
      var key = name.toLowerCase();
      if (name && !seen[key]) {
        seen[key] = true;
        sections.push(name);
      }
    });

    filtersEl.textContent = '';
    filtersEl.hidden = sections.length <= 1;
    if (sections.length <= 1) return;

    function addButton(label, filter, count, pressed) {
      var btn = make('button');
      btn.type = 'button';
      btn.setAttribute('data-filter', filter);
      btn.setAttribute('aria-pressed', String(pressed));
      btn.appendChild(document.createTextNode(label + ' '));
      btn.appendChild(make('span', 'n', String(count)));
      filtersEl.appendChild(btn);
    }

    addButton('All', 'all', articles.length, true);
    sections.forEach(function (name) {
      var key = name.toLowerCase();
      var count = articles.filter(function (a) {
        return (a.section || '').trim().toLowerCase() === key;
      }).length;
      addButton(name, key, count, false);
    });
  }

  function renderStories(articles, portfolio) {
    var listEl = document.querySelector('ol.stories');
    if (!listEl) return;
    listEl.textContent = '';

    if (articles.length === 0) {
      listEl.appendChild(make('li', 'empty-note', 'No articles published yet.'));
      return;
    }

    articles.forEach(function (article, index) {
      var nn = pad2(article.number);
      var hasImage = Boolean(article.imageUrl);
      var li = make('li', 'story' + (hasImage ? '' : ' no-image'));
      li.id = 's' + nn;
      li.setAttribute('data-section', (article.section || '').trim().toLowerCase());

      var no = make('p', 'story-no');
      no.appendChild(make('span', 'sr-only', 'Story '));
      no.appendChild(document.createTextNode(nn));
      li.appendChild(no);

      if (hasImage) {
        var figure = make('figure', 'story-media');
        var imgBox = make('div', 'story-img');
        var img = document.createElement('img');
        img.src = photoUrl(article.imageUrl, index === 0 ? LEAD_PHOTO_WIDTH : ROW_PHOTO_WIDTH);
        img.alt = article.imageAlt || article.title;
        img.loading = 'lazy';
        img.addEventListener('error', function () {
          imgBox.classList.add('broken');
        });
        imgBox.appendChild(img);
        figure.appendChild(imgBox);
        if (article.credit) figure.appendChild(make('figcaption', 'credit', article.credit));
        li.appendChild(figure);
      }

      var meta = make('p', 'meta');
      meta.appendChild(make('span', 'sec', article.section));
      var time = make('time', '', apDate(article.date));
      time.dateTime = article.date;
      meta.appendChild(time);
      meta.appendChild(make('span', 'words', article.wordCount + ' words'));
      li.appendChild(meta);

      var body = make('div', 'story-body');
      var h3 = make('h3');
      var link = make('a', '', article.title);
      link.href = 'story/?slug=' + encodeURIComponent(article.slug);
      h3.appendChild(link);
      body.appendChild(h3);
      if (article.dek) body.appendChild(make('p', 'dek', article.dek));

      var others = (article.authors || []).filter(function (name) {
        return name !== portfolio.name;
      });
      if (others.length > 0) {
        body.appendChild(make('p', 'with', 'Co-reported with ' + joinNames(others)));
      }

      li.appendChild(body);
      listEl.appendChild(li);
    });
  }

  // The newest stories that end on a quotation, each shown by its closing line.
  function renderVoices(articles) {
    var section = byId('last-word');
    var listEl = byId('voices');
    if (!section || !listEl) return;

    var voices = [];
    articles.forEach(function (article) {
      var paragraphs = article.paragraphs || [];
      if (voices.length >= VOICE_COUNT || paragraphs.length === 0) return;
      var closing = renderParagraph(paragraphs[paragraphs.length - 1]);
      if (hasQuote(closing.textContent)) voices.push({ article: article, closing: closing });
    });

    listEl.textContent = '';
    section.hidden = voices.length === 0;
    var signLink = byId('sign-last-word');
    if (signLink) signLink.hidden = voices.length === 0;

    voices.forEach(function (voice) {
      var li = make('li', 'voice');
      var quote = make('blockquote');
      quote.appendChild(voice.closing);
      li.appendChild(quote);

      var from = make('p', 'voice-from label');
      var link = make('a', '', voice.article.title + ' ');
      link.href = 'story/?slug=' + encodeURIComponent(voice.article.slug);
      link.appendChild(arrow(''));
      from.appendChild(link);
      li.appendChild(from);
      listEl.appendChild(li);
    });
  }

  function renderDocuments(documents) {
    var section = byId('documents');
    var listEl = byId('documents-list');
    if (!section || !listEl) return;

    listEl.textContent = '';
    section.hidden = documents.length === 0;
    if (documents.length === 0) return;

    setText('documents-count-label', documents.length + (documents.length === 1 ? ' file' : ' files'));

    documents.forEach(function (doc) {
      var item = make('li', 'doc-row');
      var info = make('div', 'doc-info');

      var meta = make('p', 'meta');
      if (doc.category) meta.appendChild(make('span', 'sec', doc.category));
      var time = make('time', '', apDate(doc.date));
      time.dateTime = doc.date;
      meta.appendChild(time);
      meta.appendChild(make('span', 'words', formatBytes(doc.sizeBytes)));
      info.appendChild(meta);

      info.appendChild(make('h3', '', doc.title));
      if (doc.description) info.appendChild(make('p', 'dek', doc.description));
      info.appendChild(make('p', 'credit', doc.originalName));
      item.appendChild(info);

      var actions = make('div', 'doc-actions');
      var mimeType = doc.mimeType || '';
      if (mimeType === 'application/pdf' || mimeType.indexOf('image/') === 0) {
        var view = make('a', 'btn', 'View');
        view.href = resolveApiUrl(doc.viewUrl);
        view.target = '_blank';
        view.rel = 'noopener';
        actions.appendChild(view);
      }
      var download = make('a', 'btn btn-solid', 'Download');
      download.href = resolveApiUrl(doc.downloadUrl);
      download.target = '_blank';
      download.rel = 'noopener';
      actions.appendChild(download);

      item.appendChild(actions);
      listEl.appendChild(item);
    });
  }

  function renderAbout(portfolio) {
    // The portrait is in the page twice: in About, and at the top for themes that open with her face.
    if (portfolio.portraitUrl) {
      document.querySelectorAll('.portrait-photo').forEach(function (portrait) {
        portrait.src = resolveApiUrl(portfolio.portraitUrl);
        portrait.alt = 'Portrait of ' + portfolio.name;
      });
    }
    setText('about-portrait-caption', portfolio.name);

    var bioEl = byId('about-bio');
    if (bioEl && portfolio.bio && portfolio.bio.length > 0) {
      bioEl.textContent = '';
      portfolio.bio.forEach(function (paragraph) {
        bioEl.appendChild(make('p', '', paragraph));
      });
    }

    var factsEl = byId('about-facts');
    if (factsEl) {
      factsEl.textContent = '';
      (portfolio.facts || []).forEach(function (fact) {
        var row = make('div');
        row.appendChild(make('dt', '', fact.label));
        var dd = make('dd');
        if (fact.url && isSafeHttpUrl(fact.url)) {
          var link = make('a', '', fact.value);
          link.href = fact.url;
          link.target = '_blank';
          link.rel = 'noopener';
          dd.appendChild(link);
        } else {
          dd.textContent = fact.value;
        }
        row.appendChild(dd);
        factsEl.appendChild(row);
      });
    }
  }

  function renderHome(data) {
    var portfolio = data.portfolio;
    var articles = data.articles || [];
    var documents = data.documents || [];

    document.title = portfolio.name + (portfolio.role ? ' · ' + portfolio.role : '');
    applyPortfolioChrome(portfolio, articles.length, documents.length);

    setText('hero-label', [portfolio.role, portfolio.publication].filter(Boolean).join(' · '));
    setText('hero-name', portfolio.name);
    setText('hero-lede', portfolio.headline || '');
    renderSign(portfolio, documents.length);
    renderStats(articles);

    setText('work-publication', portfolio.publication || '');
    renderFilters(articles);
    renderStories(articles, portfolio);
    renderVoices(articles);
    renderDocuments(documents);
    renderAbout(portfolio);
  }

  // Fills the story elements (ids starting with "story-") that are on the page. The story page and
  // the article preview popup in /manage/ both use it, so the preview matches what visitors see.
  function renderArticleBody(article, portfolio) {
    var sourceBar = byId('story-source-bar');
    if (sourceBar) {
      if (article.sourceUrl && isSafeHttpUrl(article.sourceUrl)) {
        sourceBar.hidden = false;
        sourceBar.href = article.sourceUrl;
        var publisher = article.sourceLabel || portfolio.publication || 'original source';
        setText('story-source-label', 'First published in ' + publisher + ' · ' + apDate(article.date));
        var go = byId('story-source-go');
        if (go) {
          go.textContent = 'Read on ' + (article.sourceLabel || 'source') + ' ';
          go.appendChild(arrow('out'));
        }
      } else {
        sourceBar.hidden = true;
      }
    }

    setText('story-sec', article.section);
    var time = byId('story-date');
    if (time) {
      time.dateTime = article.date;
      time.textContent = apDate(article.date);
    }
    setText('story-words', article.wordCount + ' words');

    setText('story-title', article.title);
    var dek = byId('story-dek');
    if (dek) {
      dek.textContent = article.dek || '';
      dek.hidden = !article.dek;
    }

    var byline = byId('story-byline');
    if (byline) {
      byline.textContent = 'By ';
      byline.appendChild(make('strong', '', joinNames(article.authors || [portfolio.name])));
      var publication = article.sourceLabel || portfolio.publication;
      if (publication) byline.appendChild(document.createTextNode(' · ' + publication));
    }

    var figure = byId('story-photo-figure');
    var photoWrap = byId('story-photo-wrap');
    var photo = byId('story-photo');
    if (figure && photoWrap && photo) {
      if (article.imageUrl) {
        figure.hidden = false;
        photoWrap.classList.remove('broken');
        photo.src = photoUrl(article.imageUrl, STORY_PHOTO_WIDTH);
        photo.alt = article.imageAlt || article.title;
        var credit = byId('story-credit');
        if (credit) {
          credit.textContent = article.credit || '';
          credit.hidden = !article.credit;
        }
      } else {
        figure.hidden = true;
      }
    }

    var textEl = byId('story-text');
    if (textEl) renderStoryText(textEl, article.paragraphs || []);

    var attachEl = byId('story-attachment');
    if (attachEl) {
      attachEl.textContent = '';
      attachEl.hidden = !article.attachmentUrl;
      if (article.attachmentUrl) {
        attachEl.appendChild(
          make(
            'span',
            'label',
            'Attached document · ' + (article.attachmentName || 'File') + ' (' + formatBytes(article.attachmentSize) + ')'
          )
        );
        var download = make('a', 'btn btn-solid', 'Download attachment');
        download.href = resolveApiUrl(article.attachmentUrl);
        download.target = '_blank';
        download.rel = 'noopener';
        attachEl.appendChild(download);
      }
    }
  }

  function renderPager(newer, older) {
    var pagerEl = byId('story-pager');
    var inner = pagerEl ? pagerEl.querySelector('.pager') : null;
    if (!pagerEl || !inner) return;

    inner.textContent = '';
    pagerEl.hidden = !newer && !older;

    [
      { item: newer, className: 'newer' },
      { item: older, className: 'older' },
    ].forEach(function (slot) {
      if (!slot.item) {
        inner.appendChild(document.createElement('span'));
        return;
      }
      var link = make('a', slot.className);
      link.href = '?slug=' + encodeURIComponent(slot.item.slug);

      var label = make('span', 'label');
      var number = 'No. ' + pad2(slot.item.number);
      if (slot.className === 'newer') {
        label.appendChild(arrow('left'));
        label.appendChild(document.createTextNode(' Newer · ' + number));
      } else {
        label.appendChild(document.createTextNode('Older · ' + number + ' '));
        label.appendChild(arrow(''));
      }
      link.appendChild(label);
      link.appendChild(make('span', 't', slot.item.title));
      inner.appendChild(link);
    });
  }

  function renderDynamicStory(data) {
    applyPortfolioChrome(data.portfolio, data.totalArticles, null);
    document.title = data.article.title + ' · ' + data.portfolio.name;
    setText('story-no', storyPosition(data.article.number, data.totalArticles));
    renderArticleBody(data.article, data.portfolio);

    var statusEl = byId('story-status');
    if (statusEl) statusEl.hidden = true;
    var articleEl = byId('story-article');
    if (articleEl) articleEl.hidden = false;

    renderPager(data.newer, data.older);
  }

  function init() {
    var pageEl = document.querySelector('[data-portfolio-page]');
    if (!pageEl) return;
    var mode = pageEl.getAttribute('data-portfolio-page');

    if (mode === 'home') {
      fetch(apiBase + '/api/portfolios/' + encodeURIComponent(slug), { cache: 'no-store' })
        .then(function (res) {
          if (!res.ok) throw new Error('Portfolio API returned ' + res.status);
          return res.json();
        })
        .then(renderHome)
        .catch(function (err) {
          console.warn('Live portfolio sync skipped:', err.message);
        });
      return;
    }

    if (mode === 'story') {
      var params = new URLSearchParams(window.location.search);
      var articleSlug = params.get('slug') || '';
      var statusEl = byId('story-status');
      var showProblem = function (message) {
        if (!statusEl) return;
        statusEl.textContent = message;
        statusEl.classList.add('is-error');
        statusEl.hidden = false;
      };
      if (!articleSlug) {
        showProblem('No story specified.');
        return;
      }
      fetch(
        apiBase + '/api/portfolios/' + encodeURIComponent(slug) + '/articles/' + encodeURIComponent(articleSlug),
        { cache: 'no-store' }
      )
        .then(function (res) {
          if (res.status === 404) throw new Error('This story could not be found.');
          if (!res.ok) throw new Error('Could not load story (status ' + res.status + ').');
          return res.json();
        })
        .then(renderDynamicStory)
        .catch(function (err) {
          showProblem(err.message);
        });
      return;
    }

    if (mode === 'static-story') {
      var staticSlug = pageEl.getAttribute('data-article-slug') || '';
      if (!staticSlug) return;
      fetch(
        apiBase + '/api/portfolios/' + encodeURIComponent(slug) + '/articles/' + encodeURIComponent(staticSlug),
        { cache: 'no-store' }
      )
        .then(function (res) {
          if (!res.ok) return null;
          return res.json();
        })
        .then(function (data) {
          if (!data) return;
          applyPortfolioChrome(data.portfolio, data.totalArticles, null);
          setText('story-no', storyPosition(data.article.number, data.totalArticles));
        })
        .catch(function (err) {
          console.warn('Live story chrome sync skipped:', err.message);
        });
    }
  }

  // The Manage page (assets/manage.js and the three files beside it) reuses these instead of
  // keeping its own copies.
  window.PortfolioRender = {
    apiBase: apiBase,
    slug: slug,
    resolveApiUrl: resolveApiUrl,
    apDate: apDate,
    formatBytes: formatBytes,
    renderParagraph: renderParagraph,
    renderArticleBody: renderArticleBody,
  };

  document.addEventListener('DOMContentLoaded', init);
})();
