Optional source textures belong here. The first Ace R1 uses procedural geometry and physically based material parameters. It requires no external images.

## Materialize workflow

Run node blender/studio.mjs materialize from AceLap3. Keep the signed x64 vcomp120.dll beside Materialize.exe. Load assets/textures/acepbr.mtz and choose PNG. Its 1024-square height sheet contains road and rubber above carbon twill and leather. To rebuild from the height PNG use O under Height, Create under Normal, Set as Normal Map, then Create under AO and Set as AO Map. Preserve the saved map settings. Save the project as acepbr.mtz in this directory with the matching PNGs.

Run node blender/studio.mjs pack materialize from AceLap3, then npm run build. The packer reads the exported normals and AO, checks the Y convention against the height gradients, and converts tuned 8-bit smoothness to roughness using 255 minus smoothness. Packed RGB is AO, roughness, zero metalness. The night road retains its procedural wet roughness. The GIMP artwork command is unchanged.

## Poly Haven surface scans

The road and cliff materials use the 1K JPEG diffuse, OpenGL normal and roughness maps from [Asphalt 02](https://polyhaven.com/a/asphalt_02) and [Rock Face 03](https://polyhaven.com/a/rock_face_03). Both are [CC0](https://polyhaven.com/license). Keep diffuse in sRGB and normals and roughness in linear space. The water shader uses the installed Three.js Reflector and ImprovedNoise modules under the Three.js MIT license.
