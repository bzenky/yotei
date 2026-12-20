<h1 align="center">
  <br>
  <img src="https://i.imgur.com/6Do3vfl.png" alt="Yotei Logo" width="200">
  <br>
  Yotei for <a href="https://www.mozilla.org/">Firefox</a>
  <br>
</h1>

<p align="center">
  <strong>Dark theme inspired by a purple/red sky at dawn.</strong>
</p>

<p align="center">
  <img alt="Yotei screenshot for Firefox" src="https://i.imgur.com/podfHfk.png">
</p>

## Install

- Search for Yotei in Firefox Add-ons
- Or go directly for it <a href="https://addons.mozilla.org/pt-BR/firefox/addon/yotei">link</a>

Yotei Midnight, Yotei Dawn, Yotei Ghost and Yotei Ghost Light are not on Firefox Add-ons yet. To try one, open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `manifest.json` in the [`yotei-midnight`](yotei-midnight/), [`yotei-dawn`](yotei-dawn/), [`yotei-ghost`](yotei-ghost/) or [`yotei-ghost-light`](yotei-ghost-light/) folder.

The manifests are generated from [`palette.json`](../palette.json). Edit the palette, then run `node tools/build-palette.mjs`.
