# Portfolio

The site includes the home page, the Oddot and Don’t drink me! pages and their English and Russian privacy policies. The muar app is published separately.

## Build and publish

Use Node.js 20 or later and the system `zip` and `unzip` commands. No npm packages or sibling repositories are required.

- Run `node build.js` to update [public/](public/) and [public.zip](public.zip). The explicit `node build.js --zip` command produces the same outputs.
- Run `node build.js --check` to compare each expected file and the contents of the archive with the sources without writing anything.
- Run `node --test` for the build tests. Commit both generated outputs with the sources.

Open [public/index.html](public/index.html) directly to preview the home page. Its project cards link to the live site. To preview a local game, open its own HTML file. The game and privacy pages support `#ru` and keep the language selection when navigating between them. Each HTML file embeds its styles, scripts, fonts, favicon and font license.

In ISPmanager, upload `public.zip` to the document root of `whateveritsnamed.ru` and extract it there, replacing matching files. The archive has no enclosing folder. You can also upload individual files from `public/` using the same relative paths. Keep the existing server configuration and `muar/` in place. Remove the uploaded archive from the server after extraction.

## Edit content

- [home.json](content/home.json) defines the site URL, introduction, contacts and ordered project IDs. Each ID is also the project directory name and URL path.
- [labels.json](content/labels.json) contains shared interface labels.
- Each `project.json` supplies the name, summary and type. An `app` gets a card only. A `game` also has a meta description, localized titles and description paragraphs. Set `compactTitle` to `true` for a long title on narrow screens.
- Each game’s `privacy.json` contains a meta description and an introduction and sections for each language. Each section has a title and a list of columns. Each column contains one or more paragraphs. The columns stack on small screens. Paragraphs support inline links such as `<a href="https://example.com/">Example</a>` and `mailto:` links.
- [app-ads.txt](content/app-ads.txt) is copied verbatim to the site root.

To add a game, copy the structure of [content/oddot/](content/oddot/), replace both languages and the policy, and add its ID to `home.json`. Use lowercase letters, digits and hyphens. When retiring a project, remove its old generated files and server directory separately. The builder only writes expected files and never includes unrelated files in the ZIP.

## Shared design

Edit [templates](src/templates), [styles](src/styles), [scripts](src/scripts) and [assets](src/assets) to change the design. Keep the [SIL Open Font License](src/assets/fonts/OFL.txt) with the fonts. The home page preserves its original Merriweather file. The game and policy pages also embed Cyrillic subsets.
