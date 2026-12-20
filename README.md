<div align="center">
  <br>
  <img src="https://i.imgur.com/6Do3vfl.png" alt="Yotei Logo" width="200">
  <br>
</div>

<p align="center">
  <strong>Dark theme inspired by a purple/red sky at dawn.</strong>
</p>

<hr>

Yotei is a cross-application theme that started in Visual Studio Code and now brings the same warm purple/red dawn palette to other tools.

## Available themes

| Application | Location | Install |
| --- | --- | --- |
| Visual Studio Code | [`visual-studio-code/`](visual-studio-code/) | [Install guide](visual-studio-code/INSTALL.md) |
| T3 Code | [`t3code/`](t3code/) | [Open VSX](https://open-vsx.org/extension/Zenky/yotei) · [Install guide](t3code/README.md) |
| Zed | [`zed/`](zed/) | [Local install guide](zed/README.md) (registry submission pending) |
| Google Chrome | [`google-chrome/`](google-chrome/) | [Chrome Web Store](https://chromewebstore.google.com/detail/yotei/joafbehmencjimojljfchmmenokidfef) |
| Firefox | [`firefox/`](firefox/) | [Firefox Add-ons](https://addons.mozilla.org/pt-BR/firefox/addon/yotei) |
| Windows Terminal | [`windows-terminal/`](windows-terminal/) | [Install guide](windows-terminal/README.md) |
| Kitty | [`kitty/`](kitty/) | Available in `kitten themes` · [Install guide](kitty/README.md) |
| Slack | [`slack/`](slack/) | [Install guide](slack/README.md) |
| Orca | [`orca/`](orca/) | [Install guide](orca/README.md) |

Yotei, Yotei Midnight, and Yotei Dawn are available in Kitty's public theme
collection. Run `kitten themes --cache-age 0` inside Kitty, then search for
**Yotei**. No Kitty update is needed.

All five variants are available in T3 Code through Open VSX. Open
**Settings → Appearance**, choose the theme import option, and search for
**Yotei Theme** by **Zenky**.

**Yotei Ghost** is a dark variant in golden amber, ink black, and crimson,
inspired by the colors of *Ghost of Yōtei*. **Yotei Ghost Light** is its light
version, with ink and dark amber on paper white. Yotei is an independent project, not
affiliated with the game. Both are available for VS Code, T3 Code, and Orca. For the
other applications, install them from this repository with each application's guide.

## Repository

Every theme is generated from [`palette.json`](palette.json). Edit the palette, then run:

```sh
node tools/build-palette.mjs
node tools/build-orca-theme.mjs
```

Source code and theme files are available at:

https://github.com/bzenky/yotei
