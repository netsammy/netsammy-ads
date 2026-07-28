# Netsammy House Ads — Reusable Integration Prompt

Use this to integrate the House Ad Network into any one of your apps or games.
**Only run it after the network is 100% tested** (feed live, `demo.html` renders all formats correctly).

## How to use
1. Fill in the `INPUTS` block below for the specific app.
2. Paste the whole thing (INPUTS + PROMPT) to your AI coding agent, in that app's project.
3. Review the diff, run the app, confirm the Acceptance Criteria, then ship in the app's next update.

---

## INPUTS — fill these in per app

```
APP_NAME:      e.g. Neon Bubble Shooter: Retro Pop
PACKAGE_ID:    e.g. com.neon.bubbleshooter        (this app's own id — so it never promotes itself)
PLATFORM:      android | windows | web            (the build you're integrating)
TECH_STACK:    dotnet-maui | web | webview        (how the app is built)
CLUSTERS:      e.g. arcade                          (one or more of: arcade, action, racing, health, utility)
PLACEMENTS:    e.g. More Games panel on the home/pause screen; interstitial on level-complete
KEEP_ADMOB:    yes | no                             (if AdMob is present, house ads run ALONGSIDE it)
```

---

## PROMPT — paste to the agent

> **Context.** This project is one of the Netsammy catalog apps. We run our own
> house-ad + affiliate network called the **Netsammy House Ad Network**. A single
> hosted feed drives cross-promotion of our other apps, self-hosted video promos,
> and affiliate offers across every app on Android, Windows, and web.
>
> - Feed URL: `https://netsammy.github.io/netsammy-ads/campaigns.json`
> - Web/WebView client: `house-ads.js` + `house-ads.css`
>   (from `https://github.com/netsammy/netsammy-ads`)
> - .NET MAUI client: `dotnet/HouseAds.cs` from the same repo
> - Full docs: the repo README.
>
> **Task.** Integrate the House Ad Network into THIS app using the INPUTS above.
>
> **If TECH_STACK is `web` or `webview`:**
> 1. Add `house-ads.css` and `house-ads.js` (reference the hosted URLs, or vendor the
>    files locally if the app must work fully offline).
> 2. On startup call:
>    ```js
>    HouseAds.init({ platform: '<PLATFORM>', clusters: [<CLUSTERS>], selfId: '<PACKAGE_ID>' })
>    ```
> 3. Render a "More Games" panel at each PLACEMENT:
>    `HouseAds.renderMoreGames(container)`.
> 4. If PLACEMENTS include an interstitial, call `HouseAds.showInterstitial()` at a
>    natural break (level end / app resume) — it self-limits via frequency caps.
> 5. Optional video promo: `HouseAds.showVideo()` (opt-in only, never forced).
>
> **If TECH_STACK is `dotnet-maui`:**
> 1. Add `HouseAds.cs` (namespace `Netsammy.HouseAds`) to the project.
> 2. On a suitable page/startup:
>    ```csharp
>    var ads = new Netsammy.HouseAds.HouseAds(
>        platform: "<PLATFORM>", clusters: new[]{ <CLUSTERS> }, selfId: AppInfo.PackageName);
>    await ads.InitAsync();
>    var promos = ads.PickCrossPromo(6);   // bind to a CollectionView at each PLACEMENT
>    // On item tap: await Launcher.OpenAsync(new Uri(promo.Link));
>    ```
> 3. Build a simple "More Games" `CollectionView` (icon + title + subtitle + CTA button).
> 4. Optionally implement `IsInstalled(packageId)` via Android `PackageManager` so the app
>    hides siblings the user already installed.
>
> **Hard requirements (all stacks):**
> - The app must **never promote itself** — pass `selfId` / `AppInfo.PackageName`.
> - Use the correct store link for `<PLATFORM>` (the module resolves this).
> - **Fail-safe:** if the feed can't load, show nothing and never crash or block the UI
>   (cache the last good feed; no feed → no-op).
> - Respect frequency caps and keep placements non-intrusive; the game/app must remain
>   fully playable/usable without ever interacting with a house ad.
> - If `KEEP_ADMOB` is `yes`, do **not** remove AdMob — house ads run alongside it.
> - Do not embed the YouTube player as an ad unit (ToS violation); only self-hosted video.
> - If any affiliate card is shown, keep the visible "Sponsored" label and disclosure text.
> - Don't add misleading/superlative store-metadata claims anywhere.
>
> **Acceptance criteria (verify before shipping):**
> 1. The "More Games" panel renders real sibling apps (correct icons/titles from the feed),
>    and does NOT include this app itself.
> 2. Tapping a promo opens the correct store listing for `<PLATFORM>`.
> 3. With the network disconnected, the app still opens and runs with no error and no
>    empty broken UI (house-ad area simply stays empty).
> 4. Interstitial/video (if used) appear only at natural breaks and can be dismissed;
>    they never block core functionality.
> 5. Layout is unbroken on a phone and (if applicable) desktop window.
> 6. AdMob (if present) still works.
>
> **Deliverables:** the code changes, a one-paragraph summary of where house ads were
> placed, and confirmation that all acceptance criteria pass.

---

## Quick reference — cluster per product (for the CLUSTERS input)

| Product | Suggested CLUSTERS |
|---|---|
| Ghostloop | arcade |
| Neon Bubble Shooter | arcade |
| Nebula Cascade: Match 3 | arcade |
| Alien Base Defense | action, arcade |
| Desi Street Fighter | action, racing |
| Need 4 Speed Lahore / Karachi | racing |
| CaloriTrack | health |
| Habbit Tracker | health |
| WaterInTake | health |
| PrayerTimesApp | health, utility |
| WorldTimeLive | utility |
| TrendVue | utility |
| AllinOneNews | utility |
