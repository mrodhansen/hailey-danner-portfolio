#!/usr/bin/env python3
"""Build Hailey Danner's portfolio from content/stories.json.

Writes index.html, story/index.html, manage/index.html, and one page per story
at stories/<slug>/index.html.
Counts, word totals, story numbers, and dates come from content/stories.json as
a static baseline; live updates are synced from portfolio.mrodhansen.com.

assets/portfolio.js redraws these pages from the portfolio server, so every
piece of markup here has a twin there. Change both together.

Each page links its CSS and JS files with a hash of their contents, so run this
again after changing anything in assets/.

The Manage page's forms and popups are in manage_markup.py.
"""

import hashlib
import html
import json
import re
import shutil
import textwrap
from datetime import date
from pathlib import Path

from manage_markup import manage_main, manage_popups

ROOT = Path(__file__).resolve().parent
SITE_URL = "https://mrodhansen.github.io/hailey-danner-portfolio/"
API_URL = "https://portfolio.mrodhansen.com"
PORTFOLIO_SLUG = "hailey-danner"
AUTHOR_PAGE = "https://www.arbiteronline.com/author/hailey-danner/"
AUTHOR = "Hailey Danner"
PORTRAIT = "assets/hailey-danner.jpg"
SECTIONS = ("News", "Culture")
# File types the portfolio server accepts for photos and for documents.
IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/gif"
DOCUMENT_TYPES = ".pdf,.docx,.txt,.md,.csv,image/jpeg,image/png,image/webp"

# The profile as the portfolio server currently holds it, so the page does not
# change under the reader when the live copy arrives.
ROLE = "News Reporter"
PUBLICATION = "The Arbiter, Boise State University"
HEADLINE = (
    "News reporter for The Arbiter, Boise State University's independent student "
    "newspaper, covering campus policy, student life and Boise."
)
AUTHOR_LINK_LABEL = "Author page on The Arbiter"
FOOTER_NOTE = "Stories first published by The Arbiter. Photos belong to the photographers credited."
BIO = (
    (
        "Hailey Danner is a news reporter for The Arbiter, Boise State University's "
        "independent student newspaper."
    ),
    (
        "Her reporting covers university governance, artificial intelligence policy and "
        "campus life, including Boise State's syllabus AI guidelines, the two-year merger "
        "of the College of Education and School of Public Service, in-state enrollment shifts "
        "and AI safety protests at the Idaho Capitol."
    ),
    (
        "She also writes about student wellness and the Boise community, from campus mental "
        "health and safety initiatives to downtown 8th Street construction and campus dining."
    ),
)
FACTS = (
    ("Role", "News Reporter", ""),
    (
        "Publication",
        "The Arbiter, Boise State University",
        "https://www.arbiteronline.com/",
    ),
    ("Coverage", "Boise State, Boise, Idaho", ""),
    ("Topics", "Campus policy, AI & education, student wellness, Boise community", ""),
)

# How many closing lines the home page shows under "The last word".
VOICE_COUNT = 6
QUOTE_MARKS = ("“", '"')

# The footer explains the site's colours with the paragraph they came from.
COLOR_KEY_SLUG = "8th-street-reaches-its-full-potential-after-months-of-construction"
COLOR_KEY_QUOTE = (
    "Because the new street is entirely flat with no raised curbs, the colors act as a "
    "visual map. The dark charcoal tones outline the outdoor dining patios, the gray marks "
    "the walking paths and warm tan bands designate the bike lanes."
)

FIELDS = {
    "section",
    "date",
    "title",
    "dek",
    "url",
    "image",
    "image_alt",
    "credit",
    "authors",
    "paragraphs",
}
AP_MONTHS = (
    "Jan.",
    "Feb.",
    "March",
    "April",
    "May",
    "June",
    "July",
    "Aug.",
    "Sept.",
    "Oct.",
    "Nov.",
    "Dec.",
)
FAVICON = (
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E"
    "%3Crect width='32' height='32' fill='%23232427'/%3E%3Ctext x='16' y='21' font-family='sans-serif' "
    "font-size='13' font-weight='700' fill='%23cda57a' text-anchor='middle'%3EHD%3C/text%3E%3C/svg%3E"
)
# One request names the typefaces of all three themes. A browser only downloads
# the ones the theme on screen actually uses.
FONTS = (
    "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800"
    "&family=Fraunces:opsz,wght,SOFT@9..144,500..700,100"
    "&family=Instrument+Sans:wght@400..700"
    "&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..600"
    "&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..700;1,8..60,400..700&display=swap"
)

# Each theme's key (the same keys as assets/theme.js) and the colour it gives the
# browser's own bar on a phone. Its styles are in assets/theme-<key>.css.
THEMES = {"street": "#232427", "syllabus": "#ffffff", "fall": "#f7efe2"}

# The theme built into the pages. A first-time visitor sees this one until the
# portfolio server answers with the theme the owner picked, so after she picks a
# different one, set it here and rebuild. See "Changing the built-in theme" in
# the README.
DEFAULT_THEME = "street"

# Photo widths asked of the image service. assets/portfolio.js asks for the same
# ones, so the live copy reuses the photos the static page already loaded.
LEAD_PHOTO_WIDTH = 1200
ROW_PHOTO_WIDTH = 800
STORY_PHOTO_WIDTH = 1600


def e(text):
    return html.escape(text, quote=True)


def asset(prefix, name):
    """Address of a CSS or JS file, tagged with a hash of its contents.

    The tag changes whenever the file does, so a browser never pairs a freshly
    built page with an older copy of the file it still has cached.
    """
    digest = hashlib.sha256((ROOT / "assets" / name).read_bytes()).hexdigest()[:10]
    return f"{prefix}assets/{name}?v={digest}"


def indent(block, spaces):
    return textwrap.indent(block, " " * spaces)


def arrow(kind=""):
    """An arrow icon. kind is "", "left", "down" or "out" (leaves the site)."""
    classes = f"arrow arrow-{kind}" if kind else "arrow"
    return f'<span class="{classes}" aria-hidden="true"></span>'


def ap_month_day(iso):
    day = date.fromisoformat(iso)
    return f"{AP_MONTHS[day.month - 1]} {day.day}"


def ap_date(iso):
    return f"{ap_month_day(iso)}, {date.fromisoformat(iso).year}"


def plain_text(paragraph):
    return html.unescape(re.sub(r"<[^>]+>", "", paragraph)).strip()


def count_words(paragraphs):
    return sum(len(re.sub(r"<[^>]+>", "", p).split()) for p in paragraphs)


def has_quote(paragraph):
    return any(mark in plain_text(paragraph) for mark in QUOTE_MARKS)


def opens_on_quote(paragraph):
    return plain_text(paragraph).startswith(QUOTE_MARKS)


def image_url(path, width):
    if path.startswith(("http://", "https://")):
        return path
    return f"https://i0.wp.com/www.arbiteronline.com/wp-content/uploads/{path}?w={width}&ssl=1"


def join_names(names):
    if len(names) == 1:
        return names[0]
    return ", ".join(names[:-1]) + " and " + names[-1]


def load_stories():
    stories = json.loads((ROOT / "content" / "stories.json").read_text())
    if not stories:
        raise SystemExit("content/stories.json has no stories")
    slugs = set()
    for i, story in enumerate(stories):
        where = f"story {i + 1} ({story.get('title', 'no title')})"
        if set(story) != FIELDS:
            raise SystemExit(
                f"{where}: fields must be exactly {sorted(FIELDS)}, got {sorted(story)}"
            )
        if story["section"] not in SECTIONS:
            raise SystemExit(f"{where}: section must be one of {SECTIONS}")
        if i and story["date"] > stories[i - 1]["date"]:
            raise SystemExit(f"{where}: stories must be listed newest first")
        if AUTHOR not in story["authors"]:
            raise SystemExit(f"{where}: authors must include {AUTHOR}")
        if not story["paragraphs"]:
            raise SystemExit(f"{where}: no paragraphs")
        match = re.fullmatch(
            r"https://www\.arbiteronline\.com/.+/([a-z0-9-]+)/", story["url"]
        )
        if not match:
            raise SystemExit(
                f"{where}: url must be an arbiteronline.com story link ending in /"
            )
        slug = match.group(1)
        if slug in slugs:
            raise SystemExit(f"{where}: two stories share the address {slug}")
        slugs.add(slug)
        story["slug"] = slug
        story["number"] = len(stories) - i
        story["nn"] = f"{story['number']:02d}"
        story["words"] = count_words(story["paragraphs"])
        story["when"] = ap_date(story["date"])
    return stories


def color_key_story(stories):
    """Return the story the footer quotes, or stop if the quote is no longer in it."""
    for story in stories:
        if story["slug"] != COLOR_KEY_SLUG:
            continue
        if not any(COLOR_KEY_QUOTE in plain_text(p) for p in story["paragraphs"]):
            raise SystemExit(
                f"The footer quotes {COLOR_KEY_SLUG}, but COLOR_KEY_QUOTE is not in that "
                "story word for word. Update COLOR_KEY_QUOTE in build.py to match the story."
            )
        return story
    raise SystemExit(
        f"The footer quotes {COLOR_KEY_SLUG}, which is missing from content/stories.json. "
        "Put the story back, or change the colour key in footer_block."
    )


def head(title, description, prefix, extra, page_styles=()):
    """The page's <head>. page_styles are stylesheets only this page needs."""
    sheets = ["site.css", *(f"theme-{key}.css" for key in THEMES), *page_styles]
    style_links = "\n".join(
        f'    <link href="{asset(prefix, name)}" rel="stylesheet" />' for name in sheets
    )
    return f'''<!doctype html>
<html lang="en" data-theme="{DEFAULT_THEME}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>{e(title)}</title>
    <meta name="description" content="{e(description)}" />
    <meta name="theme-color" content="{THEMES[DEFAULT_THEME]}" />
    <meta name="portfolio-api" content="{e(API_URL)}" />
    <meta name="portfolio-slug" content="{e(PORTFOLIO_SLUG)}" />
{extra}
    <link rel="icon" href="{FAVICON}" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="preconnect" href="https://i0.wp.com" />
    <link href="{e(FONTS)}" rel="stylesheet" />
{style_links}
    <script src="{asset(prefix, "theme.js")}"></script>
  </head>'''


def header_bar(prefix, total, current=""):
    work_current = ' aria-current="true"' if current == "work" else ""
    manage_current = ' aria-current="true"' if current == "manage" else ""
    return f'''    <header class="site-header">
      <div class="site-header-inner">
        <a class="mark" href="{prefix}#top">{AUTHOR}</a>
        <nav class="nav" aria-label="Main navigation">
          <a href="{prefix}#work"{work_current}>Articles <span class="n" id="nav-work-count">{total}</span></a>
          <a href="{prefix}#documents" id="nav-documents" hidden>Documents <span class="n" id="nav-documents-count">0</span></a>
          <a href="{prefix}#about">About</a>
          <a class="out" href="{AUTHOR_PAGE}" target="_blank" rel="noopener">Arbiter {arrow("out")}</a>
          <a class="nav-manage" href="{prefix}manage/"{manage_current}>Manage</a>
        </nav>
      </div>
    </header>'''


def footer_block(prefix, note, key_story):
    return f'''    <footer class="band band-charcoal foot">
      <div class="wrap foot-grid">
        <div class="key">
          <p class="label">Color key</p>
          <ul class="swatches">
            <li class="swatch-charcoal"><b>Charcoal</b>The quotes</li>
            <li class="swatch-gray"><b>Gray</b>The articles</li>
            <li class="swatch-tan"><b>Tan</b>The quick facts</li>
          </ul>
          <blockquote class="key-quote">
            <p>“{e(COLOR_KEY_QUOTE)}”</p>
          </blockquote>
          <p class="key-from">
            From <a href="{prefix}stories/{key_story["slug"]}/">the {key_story["when"]} story on 8th Street</a>.
            This site borrows the street’s colors.
          </p>
        </div>
        <div class="foot-meta">
          <p id="footer-copy">© {date.today().year} {AUTHOR}</p>
          <p id="footer-note">{e(note)}</p>
          <p><a href="{prefix}manage/">Manage</a></p>
        </div>
      </div>
    </footer>'''


def co_reporters(story):
    others = [name for name in story["authors"] if name != AUTHOR]
    if not others:
        return ""
    return (
        f'\n              <p class="with">Co-reported with {e(join_names(others))}</p>'
    )


def story_row(story, is_lead):
    width = LEAD_PHOTO_WIDTH if is_lead else ROW_PHOTO_WIDTH
    credit_html = (
        f'\n              <figcaption class="credit">{e(story["credit"])}</figcaption>'
        if story["credit"]
        else ""
    )
    return f'''            <li class="story" id="s{story["nn"]}" data-section="{story["section"].lower()}">
              <p class="story-no"><span class="sr-only">Story </span>{story["nn"]}</p>
              <figure class="story-media">
                <div class="story-img">
                  <img
                    src="{e(image_url(story["image"], width))}"
                    alt="{e(story["image_alt"])}"
                    loading="lazy"
                    onerror="this.parentNode.classList.add('broken')"
                  />
                </div>{credit_html}
              </figure>
              <p class="meta">
                <span class="sec">{story["section"]}</span>
                <time datetime="{story["date"]}">{story["when"]}</time>
                <span class="words">{story["words"]} words</span>
              </p>
              <div class="story-body">
                <h3><a href="stories/{story["slug"]}/">{e(story["title"])}</a></h3>
                <p class="dek">{e(story["dek"])}</p>{co_reporters(story)}
              </div>
            </li>'''


def closing_lines(stories):
    """The newest stories that end on a quotation."""
    return [s for s in stories if has_quote(s["paragraphs"][-1])][:VOICE_COUNT]


def voice_item(story):
    return f"""            <li class="voice">
              <blockquote>
                <p>{story["paragraphs"][-1]}</p>
              </blockquote>
              <p class="voice-from label">
                <a href="stories/{story["slug"]}/">{e(story["title"])} {arrow()}</a>
              </p>
            </li>"""


def stat(label, value):
    return f'          <div class="stat"><dt class="label">{e(label)}</dt><dd>{e(value)}</dd></div>'


def stats_block(stories):
    total = len(stories)
    total_words = sum(s["words"] for s in stories)
    first, latest = stories[-1], stories[0]
    return "\n".join(
        (
            stat(
                "Published article" if total == 1 else "Published articles", str(total)
            ),
            stat("Words published", f"{total_words:,}"),
            stat(f"First byline, {first['date'][:4]}", ap_month_day(first["date"])),
            stat(f"Latest byline, {latest['date'][:4]}", ap_month_day(latest["date"])),
        )
    )


def fact_row(label, value, url):
    shown = (
        f'<a href="{e(url)}" target="_blank" rel="noopener">{e(value)}</a>'
        if url
        else e(value)
    )
    return f"              <div><dt>{e(label)}</dt><dd>{shown}</dd></div>"


def index_page(stories, key_story):
    total = len(stories)
    rows = "\n".join(story_row(story, i == 0) for i, story in enumerate(stories))
    voices = closing_lines(stories)
    voice_items = "\n".join(voice_item(story) for story in voices)
    voices_hidden = "" if voices else " hidden"
    bio = "\n".join(f"              <p>{e(paragraph)}</p>" for paragraph in BIO)
    facts = "\n".join(fact_row(*fact) for fact in FACTS)
    meta = f'''    <meta property="og:type" content="profile" />
    <meta property="og:title" content="{AUTHOR} · {ROLE}" />
    <meta property="og:description" content="Reporting on Boise State University and downtown Boise for The Arbiter." />
    <meta property="og:image" content="{SITE_URL}{PORTRAIT}" />
    <meta name="twitter:card" content="summary" />'''
    description = (
        f"Portfolio of {AUTHOR}, news reporter for The Arbiter, "
        "Boise State University's independent student newspaper."
    )
    return f'''{head(f"{AUTHOR} · {ROLE}", description, "", meta)}
  <body>
    <a class="skip" href="#work">Skip to articles</a>
{header_bar("", total)}

    <main data-portfolio-page="home">
      <header class="band hero" id="top">
        <div class="wrap">
          <img class="hero-portrait portrait-photo" src="{PORTRAIT}" alt="Portrait of {AUTHOR}" width="800" height="800" loading="lazy" />
          <p class="label" id="hero-label">{e(ROLE)} · {e(PUBLICATION)}</p>
          <h1 id="hero-name">{AUTHOR}</h1>
          <div class="hero-grid">
            <p class="lede" id="hero-lede">{e(HEADLINE)}</p>
            <nav class="sign" aria-label="Where to go">
              <a href="#work"><span>Published articles</span>{arrow("down")}</a>
              <a href="#last-word" id="sign-last-word"{voices_hidden}><span>The last word</span>{arrow("down")}</a>
              <a href="#documents" id="sign-documents" hidden><span>Documents</span>{arrow("down")}</a>
              <a href="#about"><span>About</span>{arrow("down")}</a>
              <a id="hero-author-link" href="{AUTHOR_PAGE}" target="_blank" rel="noopener"><span id="hero-author-label">{e(AUTHOR_LINK_LABEL)}</span>{arrow("out")}</a>
            </nav>
          </div>
        </div>
      </header>

      <div class="band band-tan">
        <dl class="wrap stats" id="hero-stats">
{stats_block(stories)}
        </dl>
      </div>

      <section class="band band-concrete section" id="work" aria-labelledby="work-title">
        <div class="wrap">
          <div class="section-head">
            <h2 id="work-title">Published articles</h2>
            <div class="section-head-side">
              <p class="label" id="work-publication">{e(PUBLICATION)}</p>
              <div class="filters" role="group" aria-label="Filter stories by section" hidden></div>
            </div>
          </div>
          <p class="sr-only" aria-live="polite" id="filter-status"></p>

          <ol class="stories" reversed>
{rows}
          </ol>
        </div>
      </section>

      <section class="band band-charcoal section" id="last-word" aria-labelledby="last-word-title"{voices_hidden}>
        <div class="wrap">
          <div class="section-head">
            <h2 id="last-word-title">The last word</h2>
            <p class="label">How the latest stories end</p>
          </div>
          <ul class="voices" id="voices">
{voice_items}
          </ul>
        </div>
      </section>

      <section class="band band-tan section" id="documents" aria-labelledby="documents-title" hidden>
        <div class="wrap">
          <div class="section-head">
            <h2 id="documents-title">Documents</h2>
            <p class="label" id="documents-count-label"></p>
          </div>
          <ul class="documents-list" id="documents-list"></ul>
        </div>
      </section>

      <section class="band section" id="about" aria-labelledby="about-title">
        <div class="wrap">
          <div class="section-head">
            <h2 id="about-title">About</h2>
          </div>
          <div class="about">
            <figure class="portrait">
              <img class="portrait-photo" id="about-portrait" src="{PORTRAIT}" alt="Portrait of {AUTHOR}" width="800" height="800" loading="lazy" />
              <figcaption class="label" id="about-portrait-caption">{AUTHOR}</figcaption>
            </figure>
            <div class="bio" id="about-bio">
{bio}
            </div>
            <dl class="facts" id="about-facts">
{facts}
            </dl>
          </div>
        </div>
      </section>
    </main>

{footer_block("", FOOTER_NOTE, key_story)}
    <script src="{asset("", "site.js")}"></script>
    <script src="{asset("", "portfolio.js")}"></script>
  </body>
</html>
'''


def pager_link(story, direction):
    if story is None:
        return "          <span></span>"
    label = (
        f"{arrow('left')} Newer · No. {story['nn']}"
        if direction == "newer"
        else f"Older · No. {story['nn']} {arrow()}"
    )
    return f'''          <a class="{direction}" href="../{story["slug"]}/">
            <span class="label">{label}</span>
            <span class="t">{e(story["title"])}</span>
          </a>'''


def story_paragraphs(story):
    last = len(story["paragraphs"]) - 1
    lines = []
    for i, paragraph in enumerate(story["paragraphs"]):
        if i == last and has_quote(paragraph):
            attr = ' class="kicker"'
        elif opens_on_quote(paragraph):
            attr = ' class="says"'
        else:
            attr = ""
        lines.append(f"              <p{attr}>{paragraph}</p>")
    return "\n".join(lines)


def story_page(story, newer, older, total, key_story):
    credit_hidden = " hidden" if not story["credit"] else ""
    pager_hidden = " hidden" if newer is None and older is None else ""
    footer_note = (
        f"First published by The Arbiter. {story['credit']}."
        if story["credit"]
        else "First published by The Arbiter."
    )
    meta = f'''    <meta property="og:type" content="article" />
    <meta property="og:title" content="{e(story["title"])}" />
    <meta property="og:description" content="{e(story["dek"])}" />
    <meta property="og:image" content="{e(image_url(story["image"], LEAD_PHOTO_WIDTH))}" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="canonical" href="{e(story["url"])}" />'''
    return f'''{head(f"{story['title']} · {AUTHOR}", story["dek"], "../../", meta)}
  <body>
    <a class="skip" href="#story">Skip to the story</a>
{header_bar("../../", total, "work")}

    <main id="story" data-portfolio-page="static-story" data-article-slug="{e(story["slug"])}">
      <div class="band">
        <div class="wrap topbar">
          <a class="back" href="../../#work">{arrow("left")} All articles</a>
          <p class="label" id="story-no">No. {story["nn"]} of {total}</p>
        </div>
      </div>

      <article id="story-article">
        <header class="band story-head">
          <div class="wrap">
            <h1 id="story-title">{e(story["title"])}</h1>
            <p class="dek" id="story-dek">{e(story["dek"])}</p>
            <p class="byline" id="story-byline">By <strong>{e(join_names(story["authors"]))}</strong> · The Arbiter</p>
          </div>
        </header>

        <a class="band band-tan source-bar" id="story-source-bar" href="{e(story["url"])}" target="_blank" rel="noopener">
          <span class="wrap">
            <span class="src-label" id="story-source-label">First published in The Arbiter · {story["when"]}</span>
            <span class="src-go" id="story-source-go">Read on The Arbiter {arrow("out")}</span>
          </span>
        </a>

        <div class="band">
          <div class="wrap story-layout">
            <aside class="story-rail" aria-label="About this story">
              <dl class="story-facts">
                <div><dt>Section</dt><dd id="story-sec">{story["section"]}</dd></div>
                <div><dt>Published</dt><dd><time id="story-date" datetime="{story["date"]}">{story["when"]}</time></dd></div>
                <div><dt>Length</dt><dd id="story-words">{story["words"]} words</dd></div>
              </dl>
            </aside>
            <div class="story-column">
              <figure class="photo-figure" id="story-photo-figure">
                <div class="photo" id="story-photo-wrap">
                  <img
                    id="story-photo"
                    src="{e(image_url(story["image"], STORY_PHOTO_WIDTH))}"
                    alt="{e(story["image_alt"])}"
                    onerror="this.parentNode.classList.add('broken')"
                  />
                </div>
                <figcaption class="credit" id="story-credit"{credit_hidden}>{e(story["credit"])}</figcaption>
              </figure>

              <div class="story-text" id="story-text">
{story_paragraphs(story)}
              </div>
              <div class="story-attachment" id="story-attachment" hidden></div>
            </div>
          </div>
        </div>
      </article>

      <nav class="band band-concrete" id="story-pager" aria-label="More stories"{pager_hidden}>
        <div class="wrap pager">
{pager_link(newer, "newer")}
{pager_link(older, "older")}
        </div>
      </nav>
    </main>

{footer_block("../../", footer_note, key_story)}
    <script src="{asset("../../", "portfolio.js")}"></script>
  </body>
</html>
'''


# The empty story layout that assets/portfolio.js fills in from the server. The
# story page and the article preview popup in manage/ share it, so the preview
# always has the same parts as the real page.
STORY_BODY = f"""<header class="band story-head">
  <div class="wrap">
    <h1 id="story-title"></h1>
    <p class="dek" id="story-dek"></p>
    <p class="byline" id="story-byline"></p>
  </div>
</header>

<a class="band band-tan source-bar" id="story-source-bar" href="#" target="_blank" rel="noopener" hidden>
  <span class="wrap">
    <span class="src-label" id="story-source-label"></span>
    <span class="src-go" id="story-source-go">Read original {arrow("out")}</span>
  </span>
</a>

<div class="band">
  <div class="wrap story-layout">
    <aside class="story-rail" aria-label="About this story">
      <dl class="story-facts">
        <div><dt>Section</dt><dd id="story-sec"></dd></div>
        <div><dt>Published</dt><dd><time id="story-date"></time></dd></div>
        <div><dt>Length</dt><dd id="story-words"></dd></div>
      </dl>
    </aside>
    <div class="story-column">
      <figure class="photo-figure" id="story-photo-figure" hidden>
        <div class="photo" id="story-photo-wrap">
          <img
            id="story-photo"
            src=""
            alt=""
            onerror="this.parentNode.classList.add('broken')"
          />
        </div>
        <figcaption class="credit" id="story-credit"></figcaption>
      </figure>

      <div class="story-text" id="story-text"></div>
      <div class="story-attachment" id="story-attachment" hidden></div>
    </div>
  </div>
</div>"""


def dynamic_story_page(total, key_story):
    description = f"Story reader for {AUTHOR}."
    return f"""{head(f"Story · {AUTHOR}", description, "../", "")}
  <body>
    <a class="skip" href="#story">Skip to the story</a>
{header_bar("../", total, "work")}

    <main id="story" data-portfolio-page="story">
      <div class="band">
        <div class="wrap topbar">
          <a class="back" href="../#work">{arrow("left")} All articles</a>
          <p class="label" id="story-no"></p>
        </div>
        <div class="wrap story-status">
          <p class="status-banner" id="story-status">Loading story…</p>
        </div>
      </div>

      <article id="story-article" hidden>
{indent(STORY_BODY, 8)}
      </article>

      <nav class="band band-concrete" id="story-pager" aria-label="More stories" hidden>
        <div class="wrap pager"></div>
      </nav>
    </main>

{footer_block("../", "Stories and documents served from the portfolio server.", key_story)}
    <script src="{asset("../", "portfolio.js")}"></script>
  </body>
</html>
"""


def manage_page(total, key_story):
    description = f"Owner management portal for {AUTHOR}."
    main = manage_main(f"../{PORTRAIT}", IMAGE_TYPES, arrow("left"), arrow("out"))
    popups = manage_popups(
        indent(STORY_BODY, 10), IMAGE_TYPES, DOCUMENT_TYPES, arrow("out")
    )
    return f"""{head(f"Manage · {AUTHOR}", description, "../", "", ("manage.css",))}
  <body>
    <a class="skip" href="#manage">Skip to content</a>
{header_bar("../", total, "manage")}

{main}

{footer_block("../", "Portfolio management", key_story)}

{popups}

    <script src="{asset("../", "portfolio.js")}"></script>
    <script src="{asset("../", "manage-ui.js")}"></script>
    <script src="{asset("../", "manage.js")}"></script>
    <script src="{asset("../", "manage-content.js")}"></script>
    <script src="{asset("../", "manage-profile.js")}"></script>
  </body>
</html>
"""


def main():
    if DEFAULT_THEME not in THEMES:
        raise SystemExit(
            f"DEFAULT_THEME is {DEFAULT_THEME!r}, but the themes are {sorted(THEMES)}"
        )
    for key in THEMES:
        if not (ROOT / "assets" / f"theme-{key}.css").exists():
            raise SystemExit(f"assets/theme-{key}.css is missing")
    stories = load_stories()
    key_story = color_key_story(stories)
    (ROOT / "index.html").write_text(index_page(stories, key_story))

    out = ROOT / "stories"
    if out.exists():
        shutil.rmtree(out)
    for i, story in enumerate(stories):
        newer = stories[i - 1] if i > 0 else None
        older = stories[i + 1] if i + 1 < len(stories) else None
        page_dir = out / story["slug"]
        page_dir.mkdir(parents=True)
        (page_dir / "index.html").write_text(
            story_page(story, newer, older, len(stories), key_story)
        )

    story_dir = ROOT / "story"
    story_dir.mkdir(parents=True, exist_ok=True)
    (story_dir / "index.html").write_text(dynamic_story_page(len(stories), key_story))

    manage_dir = ROOT / "manage"
    manage_dir.mkdir(parents=True, exist_ok=True)
    (manage_dir / "index.html").write_text(manage_page(len(stories), key_story))

    total_words = sum(s["words"] for s in stories)
    print(
        f"built index.html, story/index.html, manage/index.html and {len(stories)} story pages ({total_words} words)"
    )


if __name__ == "__main__":
    main()
