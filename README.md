# README

## Install Node.js

Download the [Node.js LTS installer](https://nodejs.org/en/download) for macOS and run the `.pkg` file. Open a new Terminal window and run `node --version` to verify the installation.

The build requires Node.js 20 or later and the system `zip` and `unzip` commands. No npm packages or sibling repositories are required.

## Build and check

- Run `node build.js` to update [public/](public/) and [public.zip](public.zip). The explicit `node build.js --zip` command produces the same outputs.
- Run `node build.js --check` to compare each expected file and the contents of the archive with the sources without writing anything.
- Run `node --test` for the build tests. Commit both generated outputs with the sources.

## Edit content

- [home.json](content/home.json) defines the site URL, introduction, contacts and ordered project IDs. Each ID is also the project directory name and URL path.
- [labels.json](content/labels.json) contains shared interface labels.
- Each `project.json` supplies the name, summary and type. An `app` gets a card only. A `game` also has a meta description, localized titles and description paragraphs. Set `compactTitle` to `true` for a long title on narrow screens.
- To show a looping video below a game title, set `video` to `true` in `project.json` and place `<project-id>-light-en.mp4` and `<project-id>-light-ru.mp4` beside it. The page loads the selected language and starts playback unless the visitor prefers reduced motion. Click or tap the video to pause or resume it.
- Dark videos are optional. Add `<project-id>-dark-en.mp4` or `<project-id>-dark-ru.mp4` to enable the theme button for that language. Match the light video's dimensions, duration and timing so the two versions stay aligned during the transition. The button changes only the video.
- Each game’s `privacy.json` contains a meta description and an introduction and sections for each language. Each section has a title and a list of columns. Each column contains one or more paragraphs. The columns stack on small screens. Paragraphs support inline links such as `<a href="https://example.com/">Example</a>` and `mailto:` links.
- [app-ads.txt](content/app-ads.txt) is copied verbatim to the site root.

To add a project, copy [content/muar/](content/muar/) for an app or [content/dont-drink-me/](content/dont-drink-me/) for a game. Name the new directory after the project ID using lowercase letters, digits and hyphens. Update the JSON files and add the ID to the `projects` list in `home.json`.

When retiring a project, remove its old generated files and server directory separately. The builder only writes expected files and never includes unrelated files in the ZIP.

## Shared design

Edit [templates](src/templates), [styles](src/styles), [scripts](src/scripts) and [assets](src/assets) to change the design. Keep the [SIL Open Font License](src/assets/fonts/OFL.txt) with the fonts. The home page preserves its original Merriweather file. The game and policy pages also embed Cyrillic subsets.
