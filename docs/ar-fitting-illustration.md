# AR fitting illustration

Current transparent asset: `public/images/ar-character-cutout.png`. Original: `public/images/ar-character.png` (1122 ? 1402).
Mode: built-in ImageGen, generation followed by a cartoon-style reference edit. The fictional character is a raster illustration; eyeglasses are actual Three.js models added by the application. Eye anchors were measured on this static fictional asset. No camera image was used or saved.

The character, glasses and eye guides stay fixed. A bounded texture shader moves only the eye interiors toward the cursor inside the teal container, smoothly returning them to center on pointer leave. Touch does not create a sticky gaze; the pause control and reduced-motion preference disable tracking. Four swatches switch the same frame geometry used in Browse and the live camera. This is an introduction illustration, not a live camera session.

## Final edit prompt

Transform this fictional character illustration into an UNMISTAKABLY CARTOON 3D ANIMATED CHARACTER asset, with the style of a premium mobile 3D avatar / sculpted clay animation. It must not resemble a photograph or a realistic AI portrait. Preserve the exact front-facing upright pose, centered composition, clear unobstructed eyes, pale mint-white background, dark short hair, white crewneck and restrained teal collar seam. Simplify everything dramatically: smooth matte clay skin with zero pores and zero photographic texture, a rounded sculpted head, clean simplified nose, stylized compact ears, warm friendly expression, simple sculpted eyebrows, slightly larger expressive dark eyes, hair made of 5?8 broad sculpted solid tufts with no individual hair strands. Soft studio lighting and subtle ambient occlusion like a high-end 3D animated film. Adult character, not a child, not a toy robot. NO GLASSES; interactive eyeglasses will be added by the application. Keep eyes on a perfectly level horizontal line. Entire hair crown, ears, chin, neck and upper shoulders fully visible, chest crop, generous top margin. No text, labels, UI, icons, tracking dots, logo or decorative background.

## Reference colors

Only the slide colors are used: teal #087b71 and dark ink #123539. The presentation is visual reference, not an implementation specification. No slide identities or security claims were copied.


## Transparent cutout edit

Built-in ImageGen background-extraction edit, saved as `public/images/ar-character-cutout.png`; original retained. RGBA output preserves actual transparency.

Prompt: Remove ONLY the pale mint background, making it genuinely transparent with alpha around the person's hair, ears, neck and shirt silhouette. Preserve the exact character, identity, face, eyes, gaze, hair, expression, colors, shading, clothing, proportions, front-facing pose and original composition. Keep same full image canvas and subject positioning, no crop or rescale. No glasses, no new elements, no text. Clean antialiased edges without mint halo. Output a transparent PNG cutout.
