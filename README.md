# PixCell




https://github.com/user-attachments/assets/2f60e711-710b-4866-a33d-375ed039d88d





**View microscope images in 2D and 3D, right in your web browser.** Drop a file onto the page and it appears within seconds. Nothing to install, and your images never leave your computer.

**Open PixCell:** https://tirthadasbanerjee.com/PixCell/ · **Manual:** `manual.html`

![PixCell](docs/jpg/3d_shaded.jpg)

## What it does

- **2D view** at full resolution and full bit depth (8, 12, 16 or 32-bit), with smooth zooming, single planes or the maximum projection, and the pixel values under the mouse.
- **Slices view:** three cuts through a Z-stack (XY, XZ, YZ) linked by a crosshair.
- **3D view** drawn by the graphics card, with three modes: Max intensity, Blend (see-through) and Shaded (with light and shadow). It also has cropping, Z stretch, perspective or orthographic projection, and standard views.
- **Channels:** show or hide each one, pick colors or lookup tables (Fire, Ice, Viridis, Magma, Turbo), set contrast on a histogram with draggable handles, adjust gamma, or use automatic contrast. Gene names and colors are read from the file and the file name.
- **Measure** distances, and show a **scale bar** in micrometers.
- **Save pictures** as PNG, JPEG, TIFF (with pixel size for ImageJ) or BMP, from screen size up to **8K**.
- **One-click videos:** turntable, tumble, rock, tilted orbit, zoom-in and top-to-3D presets, or a walk through the planes, at 1080p, 1440p or 4K. Saved as MP4, or WebM where the browser cannot make MP4.
- **Built-in help:** every setting has a **?** with a plain explanation, and the full illustrated guide is inside the app (press H).


## Channel names from the file name

PixCell uses the channel names saved by the microscope. If there are none, it reads gene names from the file name, for example `DAPI_sal-alexa546_fz4-alexa647_omb-alexa488_40x_oil.oir`, and matches each gene to its channel by the laser recorded in the file. A file name with no dye or stain in it (such as `image_0042.tif`) is ignored, and the channels are called Channel 1, 2, 3. See the manual section "Channel names and how to name your files".

## File formats

OME-TIFF, TIFF, BigTIFF and ImageJ TIFF; Zeiss CZI and LSM; Nikon ND2; Leica LIF; Olympus OIR; Imaris IMS (including LZ4-compressed files); Akoya QPTIFF; DeltaVision; MRC; PNG, JPEG, BMP and WebP. For other formats (for example Olympus VSI or OIB, Zeiss ZVI, DICOM), open the file in Fiji and save it as OME-TIFF.

## Works everywhere

- **Browsers:** Chrome, Edge, Firefox and Safari, on Windows, macOS, Linux, ChromeOS, iPad and Android tablets (touch: drag, pinch).
- **Graphics:** any graphics card (NVIDIA, AMD, Intel, Apple) through WebGL2, using true 16-bit textures where the card supports them. Without one, PixCell switches to a processor-only renderer.
- **Big files:** full resolution in 2D. For 3D, PixCell loads a version that fits the graphics memory, which you can set with the Detail option.
- **Privacy:** PixCell is a single static page. All reading and drawing happens on your own computer; no image is uploaded anywhere.

## Put it on GitHub Pages

1. Create a repository named `PixCell` on GitHub.
2. Upload `index.html` and `manual.html` (from the `dist` folder) to the top level of the repository. Optionally also upload the source (`src`, `docs`, the build scripts) and this README.
3. In the repository, open **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, pick the `main` branch and the `/ (root)` folder, and click **Save**.
4. After a minute or two, PixCell is live at https://tirthadasbanerjee.com/PixCell/.

`index.html` is completely self-contained and also works when opened straight from a computer (double-click it), without internet.

## Building from the source

```
npm install
node build.mjs          # makes dist/index.html
node build-manual.mjs   # makes dist/manual.html
```

## Credits

Designed by **Tirtha Das Banerjee** ([tirthadasbanerjee.com](https://tirthadasbanerjee.com)). The microscopy file readers are shared with D-CIPHER. Built with Preact, esbuild, fflate, fzstd, mp4-muxer and webm-muxer.

License: GPL-3.0-or-later.
