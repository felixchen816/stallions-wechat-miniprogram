# Stallions — Varsity Athletics WeChat Mini Program

Stallions was a high school team project in 2024. We wanted students to be able to check varsity announcements, find a game and see who was playing from inside WeChat. This portfolio edition preserves the yellow navigation bar, team directory and tabbed sports pages.

[Browse the screen tour](https://felixchen816.github.io/stallions-wechat-miniprogram/) · [Open the tour locally](docs/index.html)

<p>
  <img src="docs/screenshots/home.png" width="19%" alt="Team directory and upcoming games">
  <img src="docs/screenshots/results.png" width="19%" alt="Football results">
  <img src="docs/screenshots/fixtures.png" width="19%" alt="Upcoming and postponed games">
  <img src="docs/screenshots/roster.png" width="19%" alt="Sample roster">
  <img src="docs/screenshots/edit.png" width="19%" alt="Edit announcement form">
</p>

These are **browser reproductions** rendered from compiled WXML, page data and WXSS. The browser approximates WeChat controls. The tour uses still images.

## What to try

- Choose Football, Basketball or Volleyball. Each team has separate news, results, roster and fixture views. Other directory entries have no records.
- Open an announcement, choose a favorite team or check the next match in Shanghai time.
- Edit a past fixture to mark it completed. The same record moves to Results. Scores use the Stallions’ perspective even when playing away. The demo allows football draws, requires a winner in basketball and uses best-of-three volleyball sets.

## Run locally

The Mini Program uses JavaScript, WXML, WXSS, JSON and native WeChat APIs. It has no package installation step.

```sh
git clone https://github.com/felixchen816/stallions-wechat-miniprogram.git
cd stallions-wechat-miniprogram
```

1. Open WeChat Developer Tools and import the repository root as a Mini Program.
2. Select a test account or guest environment if available. The project includes the placeholder `touristappid`. If required, use your own development AppID locally and keep it out of commits.
3. Click **Compile** and open **Home**. To edit, open **User → Demo admin**, select a team, then choose a tab. Add an entry or use Edit or Delete. Deletion requires confirmation.
4. Choose **User → Reset sample data** to restore the fictional examples with dates relative to today.

## Data and verification

The demo saves one local snapshot with `wx.getStorageSync` and `wx.setStorageSync`. Changes persist on that device until reset or cleared. Nothing syncs between users. Anyone can enable editing. Use fictional data only.

Run `node --test tests/*.test.js` with Node.js 20 or later. Tests use mocked WeChat APIs. The installed WeChat compilers accepted the templates and styles. Simulator launch, real device storage and keyboard behavior still need manual verification.

## Development history

The 2024 group project included a directory, Football and Basketball tabs, a Volleyball introduction and early local admin forms. In 2026 I revisited it with AI assistance for implementation, testing and documentation. This edition consolidates the team pages, separates their data and adds fixtures, validation and full editing. It omits school artwork, student photos and original account data. This is an archived student demonstration with no claim of official endorsement or current school use.
