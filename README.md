# SketchSlides

A modern Progressive Web App (PWA) for creating customizable image slideshows, specifically designed for artists practicing gesture drawing and figure drawing.

Try it now at [sketchslides.oliver.tj](https://sketchslides.oliver.tj)

## Features

- 🎨 **Artist-Focused Features**
  - Customizable timing for each slide
  - Image flipping
  - Greyscale mode
  - A 3×3 grid that fits the image as the window resizes
  - Optional timer display and sound cues

- ⚡ **Modern Web Features**
  - Works offline (PWA)
  - Installable on any device
  - Responsive design for desktop and mobile
  - File system access for easy folder selection
  - Drag and drop support

- ⚙️ **Flexible Session Types**
  - Fixed intervals (preset or custom durations)
  - Custom schedules with multiple intervals
  - Relaxed mode for self-paced practice

## Installation

### As a PWA (Recommended)
1. Visit [sketchslides.oliver.tj](https://sketchslides.oliver.tj)
2. Your browser will prompt you to install the app
3. Once installed, SketchSlides will work offline and can be launched from your device like any other app

### From Source

- Clone the repository
   ```bash
   git clone https://github.com/LoreviQ/SketchSlides.git
   cd SketchSlides
   ```

- Use Node.js 26 LTS and install the locked dependencies
   ```bash
   npm ci --ignore-scripts
   ```

- Run development server
   ```bash
   npm run dev
   ```

- Build for production
   ```bash
   npm run build
   ```

## Usage

1. **Select Your Images**
   - Click "Select Folder" (on supported browsers)
   - Or use "Select Files" to choose individual images
   - Alternatively, drag and drop your images
   - Use **Clear selection** to start over. Clearing a selected folder also forgets it in this browser and leaves your files intact.

2. **Choose Session Type**
   - **Fixed** uses a preset or custom duration for every image.
   - **Schedule** lets you add, edit and reorder intervals. Choose **Save Changes** to keep a schedule or **Cancel** to discard the draft.
   - **Relaxed** lets you move at your own pace without a timer.

3. **Customize Your Experience**
   - Toggle image modifications (flip, greyscale)
   - Enable/disable grid overlay
   - Adjust timer settings and sound cues
   - Configure window resize behavior (in standalone mode)

4. **During the Slideshow**
   - Click or tap the image to show or hide controls
   - Access image information
   - Pause/resume the timer
   - Navigate between images
   - Delete images (when using folder selection)

## Keyboard Shortcuts

- Use `Left Arrow` and `Right Arrow` to move between images.
- Press `Space` to pause or resume a timed session.
- Press `Enter` to show or hide the controls. Use `Tab` to focus a control, then `Space` or `Enter` to activate it.
- Press `Esc` to exit the slideshow.

## Privacy and file access

Images stay on your device. SketchSlides displays raster images using temporary blob URLs and skips SVG documents. The app saves preferences in local storage and remembers the last folder handle in IndexedDB where supported. Browser permissions control access to that folder. Clearing site data removes these settings and the offline cache.

Folder mode allows permanent deletion after confirmation and a write permission check. SketchSlides checks the size and modification time again before deleting. Files selected individually or dropped onto the page cannot be deleted from the app.

## Development and deployment

The app uses React 19, Vite 8, Tailwind CSS 4 and Workbox. TypeScript 6 is the newest release supported by the current [typescript-eslint toolchain](https://typescript-eslint.io/users/dependency-versions/). The scoped npm override updates Workbox’s transitive glob dependency to a patched release.

Run the checks with Node.js 26 LTS installed.

```sh
npm run lint
npm audit
npx playwright install chromium --only-shell
npm test
```

The Playwright tests build the production app and run it on loopback. They use synthetic images and isolated browser storage. To test a running container, set `SKETCHSLIDES_TEST_URL` to its URL.

The Dockerfile builds a static site and a Go standard library file server. The final image runs as UID 65532 and serves only the build output. To test it locally, run the following commands.

```sh
docker build --build-arg SOURCE_COMMIT="$(git rev-parse HEAD)" -t sketchslides .
docker run --rm --read-only --cap-drop=ALL --security-opt=no-new-privileges:true -p 127.0.0.1:8080:8080 sketchslides
```

In Coolify, deploy the root Dockerfile from `main` to internal port 8080 behind the HTTPS proxy. Enable the build-time `SOURCE_COMMIT` setting to display the revision in the footer. Set the custom Docker options to `--read-only --cap-drop=ALL --security-opt=no-new-privileges:true`. No application secrets, host port bindings or persistent volumes are needed.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Support

If you find this tool useful, you can support the development via:
- [Ko-fi](https://ko-fi.com/loreviq)

## Contact

For questions or suggestions, contact: oliver.tj@oliver.tj

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
