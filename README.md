# Hailey Danner — writing portfolio

A writing portfolio for Hailey Danner, news reporter for [The Arbiter](https://www.arbiteronline.com/author/hailey-danner/), Boise State University's independent student newspaper.

Live site: https://mrodhansen.github.io/hailey-danner-portfolio/
Backend API: https://portfolio.mrodhansen.com/api/portfolios/hailey-danner

## How it works

The static site on GitHub Pages provides an immediate baseline and connects to `https://portfolio.mrodhansen.com/api/portfolios/hailey-danner` for live updates:

- **`index.html`**, **`story/`**, and **`stories/<name>/`**: Public pages that sync personal info, published articles, uploaded documents and the chosen theme from the portfolio server.
- **`manage/`**: Owner login and management page for publishing/editing/deleting articles, importing `.docx`/`.txt`/`.md` drafts, uploading documents, updating bio/profile info or account password, and picking the theme. It has four tabs (Articles, Documents, Profile, Settings). Articles and documents are plain lists; previewing, writing and editing an article and uploading a document each open in a popup.

## The design

The look comes from her reporting. Two things are true in every theme:

- **The last word.** Most of her stories end on a quote. The home page shows the closing line of the six newest stories that do, and each story page sets its closing quote apart. In a story, a paragraph that opens on a quote is marked as someone else talking.
- **Nothing is hand-picked.** All of that is worked out from the article text, so a story published from the Manage page gets the same treatment with no extra steps.

## Themes

The site has three looks. The owner picks one on the Manage page (Settings tab, under "Theme"), and can preview each one first.

| Theme | Key | Stored on the server as | What it looks like |
| --- | --- | --- | --- |
| 8th Street | `street` | `index` | Bold. Blocks of charcoal, gray and tan with big headlines. The colors come from a paragraph in her Oct. 16, 2026 story about 8th Street, which the footer quotes. Nothing has shadows, rounded corners or outlined boxes. |
| Syllabus | `syllabus` | `wire` | Simple and clean. A white page, one typeface and thin lines. The articles are a dated list with no photos, and the only color is a highlighter mark on whatever you point at. |
| Fall Semester | `fall` | `sagebrush` | Warm and cozy. Cream paper, brick red and coffee brown, soft serif type and rounded corners. Her photo is at the top and the articles are photo cards. |

- **Why the borrowed names:** the portfolio server only accepts theme names from its own fixed list, so each theme is stored under one of those. `assets/theme.js` holds the pairing.
- **Previewing:** add `?theme=syllabus` (or `street`, or `fall`) to the site's address. That browser tab keeps the theme, page after page, until "Stop previewing" is pressed. Nothing changes for visitors.
- **How the styles are split:** all three themes share one page structure. `assets/site.css` holds what every page shares, and `assets/manage.css` holds the Manage page (its classes start with `m-`); both read colors and type from variables each theme sets. Each `assets/theme-<key>.css` styles the public pages under its own `[data-theme='<key>']` selector, so changing one theme cannot affect another. The article preview popup on the Manage page shows a story with the story page's own styles; the few sizes a theme changes for that narrow box are at the end of its file, under `.m-preview`.

### Changing the built-in theme

The page files carry one theme of their own: `DEFAULT_THEME` in `build.py`, currently `street`. A first-time visitor sees that one until the portfolio server answers, which takes a second or two when the server has been asleep. Returning visitors get the saved theme at once, because their browser remembers it.

So after the owner picks a different theme, set `DEFAULT_THEME` to its key, run `python3 build.py` and publish. Until that is done, the Settings tab on the Manage page shows a note saying so.

## Changing things

| File | What it is |
| --- | --- |
| `content/stories.json` | The stories built into the static pages, newest first. |
| `build.py` | Writes `index.html`, `story/index.html`, `manage/index.html` and `stories/<name>/index.html`. Also holds the profile text and the theme shown before the live copy arrives. |
| `manage_markup.py` | The Manage page's forms and popups, which `build.py` puts into `manage/index.html`. |
| `assets/site.css` | Styles shared by every page and every theme. |
| `assets/manage.css` | The Manage page's styles. Only that page loads it. |
| `assets/theme-street.css`, `assets/theme-syllabus.css`, `assets/theme-fall.css` | One file per theme. |
| `assets/theme.js` | Puts the right theme on the page before it is drawn, and handles previews. |
| `assets/portfolio.js` | Redraws the public pages from the portfolio server. Also draws the article preview on `manage/`, so the preview matches the real story page. |
| `assets/site.js` | The section filter buttons. |
| `assets/manage.js` | Owner sign-in and sign-out, requests to the portfolio server, and loading the portfolio at `manage/`. |
| `assets/manage-content.js` | The article and document lists at `manage/`, and the popups for previewing, writing and editing articles and uploading documents. |
| `assets/manage-profile.js` | The profile form and the Settings tab (theme and password) at `manage/`. |
| `assets/manage-ui.js` | The popup, confirmation and short-message helpers the three `manage` scripts share. |

`build.py` and `assets/portfolio.js` draw the same markup: one for the static page, one for the live copy. Change both together, or the page will visibly change a moment after it loads.

Pages link to the CSS and JS files with a short hash of each file's contents (`site.css?v=…`), so browsers pick up a changed file right away instead of using a cached copy. Run `python3 build.py` after changing anything in `assets/` to refresh those links.

## Rebuilding and previewing

```bash
python3 build.py
python3 -m http.server 4173   # then open http://localhost:4173/
```
