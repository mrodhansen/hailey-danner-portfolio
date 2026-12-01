# Hailey Danner — writing portfolio

A single-theme writing portfolio for Hailey Danner, news reporter for [The Arbiter](https://www.arbiteronline.com/author/hailey-danner/), Boise State University's independent student newspaper.

Live site: https://mrodhansen.github.io/hailey-danner-portfolio/
Backend API: https://portfolio.mrodhansen.com/api/portfolios/hailey-danner

## How it works

The static site on GitHub Pages provides an immediate baseline and connects to `https://portfolio.mrodhansen.com/api/portfolios/hailey-danner` for live updates:

- **`index.html`**, **`story/`**, and **`stories/<name>/`**: Public pages that sync personal info, published articles, and uploaded documents from the portfolio server.
- **`manage/`**: Owner login and management page for publishing/editing/deleting articles, importing `.docx`/`.txt`/`.md` drafts, uploading documents, and updating bio/profile info or account password.

## Rebuilding static baseline

```bash
python3 build.py
```
