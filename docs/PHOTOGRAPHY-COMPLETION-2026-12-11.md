# Taste Da Nang dish photography completion

The 11 December 2026 photography pass adds 23 representative AI-generated illustrations to the 20 already in the release catalogue. The 43 verified dishes now have 86 responsive WebP files. The four existing owner approvals for mì Quảng, bánh xèo, bò né and cà phê muối are preserved with their metadata and image bytes. The other 39 illustrations await owner approval.

## Editorial review

- Recovered 16 originals and kept all 32 associated WebPs byte-for-byte from the corrected consolidated package. Screened the original scenes and responsive crops against their catalogue dishes. Clarified eight alt descriptions where the ingredient, filling or dressing was more specific than the pixels supported. A blurred torso in the cơm tấm background is incidental and unidentifiable.
- Generated seven final images with the OpenAI built-in image generation tool. The manifest records the exact prompts sent to the tool. The backend model identifier was unavailable. Supplied-image prompt summaries are marked as reconstructed. One coconut coffee draft was dropped because its tall, layered glass looked too much like bạc xỉu. The replacement uses a short glass and visible coconut slush.
- Verified recognisable subject matter in the 4:3 cards and 16:10 samples. The narrow List view crops some peripheral side dishes and props. The live detail hero uses the full frame. Local culinary and owner acceptance is pending, especially for visually inferred ingredients and regional accompaniments.
- Venue cards and profiles continue to use the established text-only presentation. The five optional illustrations are stored with the archive, outside the catalogue.

## Assets and application checks

- The 46 added derivatives total 3,491,706 bytes. All derivatives total 6,605,470 bytes, split into 1,662,218 bytes at 480px and 4,943,252 bytes at 960px. The seven new originals were resized to 480×360 and 960×720 RGB WebP with Lanczos, quality 84 and method 6. Originals stay outside the app. Original and derivative checksums are in the manifest where recorded.
- Decoded all 86 files and validated dimensions, checksums, metadata stripping and the exact public build projection. All 20 pre-existing records, including their variant checksums, match the release baseline.
- Served the built app in Chromium at 320, 390, 768 and 1366 pixels and checked all 43 dish images in the grid, list and detail at each width. All 86 WebP responses succeeded. Keyboard disclosure, text-only venue presentation and the broken Pad Thai image fallback passed.
- A cold local Chromium load requested 22–32 image responses across those widths, transferring 0.86–1.29 MB including response headers. The first four images are eager. The rest use the existing native lazy-loading behavior. The standalone review embeds the image set and is 6.96 MiB.
- The consolidated delivery ZIP includes 23 originals, 46 responsive derivatives, merge-ready metadata, check-only installer support, the 43-dish contact sheet, a crop review for all 23 additions and the five optional originals. See the [photo manifest](PHOTO-MANIFEST.json) for exact dish IDs, approval state, prompts and hashes.

This pass updates the historical coverage totals in [photography quality pass 01](PHOTOGRAPHY-QUALITY-PASS-01-2026-12-11.md). Its editorial direction and the [venue media policy](MEDIA-POLICY-AND-VENUE-SOURCING-2026-12-11.md) still apply.
