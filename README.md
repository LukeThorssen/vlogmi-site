# vlogmi.com

The files served at vlogmi.com through GitHub Pages. This repository holds only the finished site.
Pushing to `main` publishes it.

Do not edit files here by hand. The site is built in the Vlogmi app repository.

## The home page ("The Shutter", live since December 10, 2026)

`index.html`, `shutter.css`, `shutter.js`, `media/shutter/` and the two `*-latin.woff2` fonts are built from
`design/proposals/site-motion-20261209/` in the app repository:

```
node site.mjs --dist <this folder>
```

Then review (`node serve-site.mjs` serves this folder at http://127.0.0.1:8086/), commit and push.
The page also uses the day's photos and clips in `media/day/` and `shared/visit.js`, which it does not rebuild.

## The emoji page and the files it shares

`emoji/`, `shared/base.css`, `shared/get.js`, `shared/visit.js`, the `.ttf` fonts, `media/day/`, `og.png`,
the icons and `404.html` come from the older build in `design/proposals/main-site-builds-20261109/`
(`prepare.mjs`, `build.mjs`, then `dist.mjs <this folder>`).

That older `dist.mjs` empties this folder and writes the previous home page again. After running it,
run `site.mjs --dist <this folder>` straight away to put the current home page back, and check
`git status` before committing.

## The previous home page ("Morning to Night")

Kept so it can come back. Its own files are still here and unused by the current page:
`morning-to-night.css`, `morning-to-night.js`, `shared/player.css`, `shared/player.js`, `media/days/`,
`media/cells/`. The whole site as it was is the tag `classic-2026-12-10`.

To bring it back:

```
git checkout classic-2026-12-10 -- index.html
git commit -m "Bring back the Morning to Night home page"
git push origin main
```

To go forward again, rebuild the current page with `site.mjs --dist` as above.

## Credits

Photos and videos are the founder's own Vlogmi posts. Fonts are under the SIL Open Font License
(licence files are in `shared/fonts/`).
