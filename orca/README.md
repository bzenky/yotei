# Yotei for Orca

A purple-red dawn palette for [Orca](https://www.onorca.dev), with five variants:

| Theme | Base | Appearance |
| --- | --- | --- |
| Yotei | Dark | Original dark palette |
| Yotei Midnight | Dark | Deeper dark palette |
| Yotei Dawn | Light | Soft light palette |
| Yotei Ghost | Dark | Golden amber and crimson on ink black |
| Yotei Ghost Light | Light | Ink and dark amber on paper white |

Each theme colors the app, the code editor (syntax colors), and the terminal.

## Install from the plugin directory

Open **Settings → Plugins**, search for **Yotei**, and choose **Install**. Then
open **Settings → Appearance** and pick a variant.

## Install from a local folder

1. Open **Settings → Plugins** and turn on plugins.
2. Choose **Development folders…** and add this folder.
3. Open **Settings → Appearance** and pick **Yotei**, **Yotei Midnight**, or
   **Yotei Ghost** as the dark theme, or **Yotei Dawn** or
   **Yotei Ghost Light** as the light theme. The matching terminal colors
   are offered next to each theme.

You can also load the folder from a terminal:

```sh
orca plugin dev load path/to/this/folder
```

## Build

The files in this folder are generated from the
[VS Code themes](https://github.com/bzenky/yotei/tree/master/visual-studio-code/themes),
which are generated from
[`palette.json`](https://github.com/bzenky/yotei/blob/master/palette.json)
in [bzenky/yotei](https://github.com/bzenky/yotei). Don't edit them by hand. After
you change the palette, rebuild and validate from that repository:

```sh
node tools/build-palette.mjs
node tools/build-orca-theme.mjs
node tools/render-orca-cover.mjs
orca plugin validate orca
```
