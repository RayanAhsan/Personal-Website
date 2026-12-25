# rayanahsan.github.io/Personal-Website

My portfolio. A set of moving woodblock prints, drawn by code when the page opens.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check, bundle and prerender into dist/
npm run preview    # serve dist/ at /Personal-Website/
npm run lint
npm run deploy     # build and publish dist/ to the gh-pages branch
```

The site is served from `/Personal-Website/`. To host it anywhere else, set `BASE_PATH` when building, for example `BASE_PATH=/ npm run build`.

## Change the words

Everything written on the page lives in `src/content`:

| File | Holds |
| --- | --- |
| `profile.ts` | Name, tagline, links, résumé files |
| `projects.ts` | The six projects on the folding screen, and the "Also built" list |
| `experience.ts` | Roles and education |
| `tools.ts` | Tools, and where each one was used |

Résumés are the PDFs in `public/resume`. Replace a file under the same name and the links keep working.
New Japanese text needs its characters added to `scripts/subset-fonts.sh`, because the fonts only carry the characters in use.

## How it works

- `src/gl` is the live canvas behind the page. Each drawing is stored as separations (outline, dark, second colour, bare paper) and inked by a shader, the way a woodblock print is made. That is why the opening can print the picture one block at a time, and why the same sea can be printed for morning and for dusk.
- `src/gl/koi` is the 3D koi: one straight body, bent along a spine in the vertex shader.
- `src/gl/Stage.ts` runs one scene at a time, pauses when solid sections cover the canvas, and lowers its resolution if a device cannot keep up.
- `src/prints` holds the six project pictures, and one more that visitors have to find. They are small 2D canvas programs, and they do what they show: the map runs a real A* search, and the kimono is woven from the real positional encoding matrix.
- `src/components` is the page itself. `Work.tsx` folds the screen; on phones the same panels hang as scrolls.

Visitors who ask for reduced motion get composed stills and plain scrolling. Without WebGL or scripts, the page falls back to the pictures in `src/assets/posters` and the prerendered HTML.

The contact form sends through EmailJS. If that fails, it offers the same letter as a draft in the visitor's own mail app.

Built with React, TypeScript, Three.js, GSAP, Lenis and Vite. Typefaces: Gloock, Zen Kaku Gothic New and Shippori Mincho B1, all under the SIL Open Font License.
