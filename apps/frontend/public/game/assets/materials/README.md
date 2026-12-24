# Original surface materials — xArtists

`street-ashlar.png` is an original deterministic, procedural 512×512 RGB8 data atlas generated from `apps/frontend/scripts/generate-street-masonry.mjs`. It contains no imported photographs, external textures, logos or third-party pixels. It is not a photograph of any building or stone quarry. It belongs to the project material set and follows the repository's existing terms.

The tile describes 2.4 × 1.2 metres of staggered dressed masonry. Red stores a neutral albedo value; green and blue encode X/Y slopes of a tangent-space normal derived from the generated height field (mortar, softened chamfers, mineral variation). These are numeric data channels, not a conventional colour image; do not color-grade, flip or transcode into a lossy image.

In the WebGL city renderer, a single mip-filtered sample is used on nearby selected exterior dressed-stone façades in detailed mode. The normal perturbation changes directional illumination without displacement, extra geometry or collision. The fast mode skips the sample and missing/invalid textures retain a basic procedural stone pattern. This is illustrative physically motivated surface detail, not photogrammetry or a ray-traced reconstruction.

Regenerate from the frontend directory: `node scripts/generate-street-masonry.mjs`. The test decodes the PNG and compares its pixel data against the deterministic generator. The atlas is a runtime WebGL material; the exported architecture GLBs retain their self-contained base colours and geometry, without external texture references.
