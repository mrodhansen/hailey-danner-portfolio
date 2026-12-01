# Hailey Danner — writing portfolio

A writing portfolio for Hailey Danner, news reporter for [The Arbiter](https://www.arbiteronline.com/author/hailey-danner/), Boise State University's independent student newspaper.

Live site: https://mrodhansen.github.io/hailey-danner-portfolio/
Backend API: https://portfolio.mrodhansen.com/api/portfolios/hailey-danner

## How it works

The static site on GitHub Pages provides an immediate baseline and connects to `https://portfolio.mrodhansen.com/api/portfolios/hailey-danner` for live updates:

- **`index.html`**, **`story/`**, and **`stories/<name>/`**: Public pages that sync personal info, published articles, and uploaded documents from the portfolio server.
- **`manage/`**: Owner login and management page for publishing/editing/deleting articles, importing `.docx`/`.txt`/`.md` drafts, uploading documents, and updating bio/profile info or account password.

## The design

The look comes from her reporting. Three things to know before changing it:

- **The colors are a map.** They come from a paragraph in her Oct. 16, 2026 story about 8th Street, which the footer quotes. Charcoal marks the quotes, gray marks the list of articles, and tan marks quick facts and shortcuts. Nothing has shadows, rounded corners or outlined boxes.
- **The last word.** Most of her stories end on a quote. The home page shows the closing line of the six newest stories that do, and each story page sets its closing quote in a charcoal block. In a story, a paragraph that opens on a quote gets a tan band in the margin.
- **Nothing is hand-picked.** All of that is worked out from the article text, so a story published from the Manage page gets the same treatment with no extra steps.

## Changing things

| File | What it is |
| --- | --- |
| `content/stories.json` | The stories built into the static pages, newest first. |
| `build.py` | Writes `index.html`, `story/index.html`, `manage/index.html` and `stories/<name>/index.html`. Also holds the profile text shown before the live copy arrives. |
| `assets/site.css` | All styling. |
| `assets/portfolio.js` | Redraws the public pages from the portfolio server. |
| `assets/site.js` | The section filter buttons. |
| `assets/manage.js` | The owner's Manage page. |

`build.py` and `assets/portfolio.js` draw the same markup: one for the static page, one for the live copy. Change both together, or the page will visibly change a moment after it loads.

## Rebuilding and previewing

```bash
python3 build.py
python3 -m http.server 4173   # then open http://localhost:4173/
```
