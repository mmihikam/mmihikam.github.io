# Mihika Mukherjee: portfolio

A one-page portfolio styled like a retro product spec sheet: sage paper, ink line drawings and draggable windows. It's a static site with no build step, so it runs on GitHub Pages as-is.

## Edit the content

All of the text and links live in **`js/data.js`**. Change them there and reload the page.

- **Placeholders**: search `data.js` for `PLACEHOLDER` to find every guessed detail.
- **Résumé**: put the PDF in the repo (e.g. `assets/Mihika-Mukherjee-Resume.pdf`) and set `person.resume` to its path. The résumé icon and links appear once it's set.
- **Photo**: set `person.portrait` to show it in the "about" window.
- **Experience**: entries in `experience` show in their own section under the home screen and in the experience window. `project` links an internship to a project file.
- **Projects**: each entry in `projects` gets its own drawing screen and a window with the write-up. `schematic` adds a drawing to the window (the equalizer uses it). `results`, `reflection`, `parts` and `team` only show when they're filled in.
- **Link to a project**: `index.html#file-theremin` scrolls to the theremin and opens its window.

## Drawings

The exploded drawings, the CAD bracket and the equalizer schematic are generated SVG. To change one, edit `tools/make-figures.py`, then run:

```
python3 tools/make-figures.py js/figures.js
```

## Dark mode

The switch in the header flips the site to dark mode and remembers the choice. The dark colours are set in the `:root[data-theme="dark"]` block near the top of `css/styles.css`: the same six palette colours, with light and dark swapped.

## Files

| File | What it does |
| --- | --- |
| `index.html`, `404.html` | Page shells |
| `js/data.js` | All content |
| `js/figures.js` | The project drawings (generated) |
| `js/main.js` | Builds the page and runs the windows |
| `css/styles.css` | All styles |
| `tools/make-figures.py` | Draws the figures |

## Preview locally

Open `index.html` in a browser.

## Deploy to GitHub Pages

1. Create a repository and push these files to the `main` branch. If the repo is named `mmihikam.github.io`, the site lives at `https://mmihikam.github.io/`.
2. In the repo, go to **Settings → Pages**, set **Source** to "Deploy from a branch", choose `main` and `/ (root)`, then save.
