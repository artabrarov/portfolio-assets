# portfolio-assets

Files served to [arthurabrarov.com](https://arthurabrarov.com), my portfolio site. The site is built in Framer; this repo holds the scripts and media it loads, published with GitHub Pages at `https://artabrarov.github.io/portfolio-assets/`.

It isn't a library or a template, just the assets behind one site, kept in the open.

## What's here

| Folder | What it is | Used by |
|---|---|---|
| [`code/`](code/) | The emoji clicker game on the homepage, an image and video lightbox for every page but /sites, the About sheet, Coffee, the opening reveal on every page, and keeping your place when switching /sites between List and Grid | `<script>` tags in Framer's site-wide custom code |
| [`about/`](about/) | The photo at the top of the About sheet | `code/about.js` |
| [`coffee/`](coffee/) | The coffee I drink: the list and photos of each bag's faces | `code/coffee.js`, from the footer's Coffee link |
| [`sites/`](sites/) | Screenshots and hover videos of portfolio sites I admire | The gallery on [arthurabrarov.com/sites](https://arthurabrarov.com/sites) |

## How changes go live

Push to `main`. GitHub Pages republishes within a few minutes (it caches for about 10), and the site picks up the new files with no Framer step.

## The sites in `sites/`

The screenshots and clips in `sites/` show other people's websites, and those designs belong to their creators. They're here only to feature that work in the gallery, where each card links to the original site.
