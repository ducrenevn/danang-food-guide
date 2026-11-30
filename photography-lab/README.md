# Taste Da Nang — Photography Laboratory

Standalone local comparison gallery for reviewing generated dish photography candidates before producing catalogue-wide imagery. Kept separate from `pilot/` and `data/`.

## Local launch

From the repository root:

```sh
python -m http.server 8000
```

Or with Node (no Python required):

```sh
npx --yes serve . -l 8000
```

Then open:
- `http://localhost:8000/photography-lab/`

Serve via HTTP (`file://` is not supported for `fetch('./manifest.json')`).

## What this gallery includes

- **4 representative dishes** (`mi-quang`, `banh-xeo`, `bo-ne`, `ca-phe-muoi`), **3 variations each** (12 WebP candidates).
- **Actual application crop mockups**:
  - Discovery grid card (`aspect-ratio: 4/3`)
  - List view thumbnail (`114px × 120px` / `90px` at `<=350px`)
  - Dish detail hero (`aspect-ratio: 16/10`)
- **Viewport & palette testing**: switch between Mobile (`390px`), Narrow Mobile (`350px`), and Desktop (`4-col`) widths, and compare Warm Market Editorial (`#FAF7EF`) vs Contemporary Ivory (`#F7F8F5`).
- **Stable candidate IDs & owner shortlist**: select one candidate per dish and copy the JSON/text decision summary for review.

## Provenance & optimisation

- **Source**: Illustrative AI-generated dish studies via Antigravity `image-generator` (`generate_image`), dated `2026-11-30`.
- **Originals**: Preserved outside the repository in the conversation artifact directory (`*.jpg`).
- **WebP pipeline**: Scaled to `1080px` longest edge via `ffmpeg` (`libwebp`, `-map_metadata -1` stripping all EXIF/GPS metadata), `49–117 KB` per file.
