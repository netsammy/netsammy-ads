# netsammy-ads — Netsammy House Ad Network

A self-owned house-ad + affiliate network for the whole Netsammy catalog.
One hosted `campaigns.json` drives cross-promotion, self-hosted video, and
affiliate offers across every app and game — on Android, Windows, and web.
Edit one file, every app updates on next launch. No app re-release, no store review.

**Feed URL (once hosted):** `https://netsammy.github.io/netsammy-ads/campaigns.json`

---

## What's in here

| File | Purpose |
|---|---|
| `campaigns.json` | The ads database. Edit this to change what every app promotes. |
| `house-ads.js` | Shared web/WebView client (web builds, Windows-web apps, Ghostloop). |
| `house-ads.css` | Default styles (override per app). |
| `demo.html` | Live preview of every ad format — open it to test. |
| `dotnet/HouseAds.cs` | .NET MAUI client for the native apps. |
| `assets/` | Put promo videos, posters, and the Ghostloop icon here. |
| `.nojekyll` | Lets GitHub Pages serve JSON/assets cleanly. |

---

## Hosting (one time)

1. Create a new GitHub repo named **`netsammy-ads`** (public).
2. Upload everything in this folder to it.
3. Repo → **Settings → Pages → Source: Deploy from branch → `main` / root → Save.**
4. In ~1 minute the feed is live at
   `https://netsammy.github.io/netsammy-ads/campaigns.json`
   and the preview at
   `https://netsammy.github.io/netsammy-ads/demo.html`.

> Renaming the repo? Change the one `FEED_URL` line in `house-ads.js` and the
> `FeedUrl` constant in `dotnet/HouseAds.cs`, and the asset URLs in `campaigns.json`.

---

## Add to a web / WebView app (e.g. Ghostloop)

```html
<link rel="stylesheet" href="https://netsammy.github.io/netsammy-ads/house-ads.css">
<script src="https://netsammy.github.io/netsammy-ads/house-ads.js"></script>
<div id="more-games"></div>
<script>
  HouseAds.init({ platform: 'android', clusters: ['arcade'],
                  selfId: 'com.abdussami.ghostloop' }).then(function(){
    HouseAds.renderMoreGames(document.getElementById('more-games'));
    // HouseAds.showInterstitial();  // at a natural break
    // HouseAds.showVideo();         // opt-in video promo
  });
</script>
```

- `platform`: `'android' | 'windows' | 'web'` — picks the right store link.
- `clusters`: which audience clusters this app belongs to (see feed).
- `selfId`: this app's package id, so it never promotes itself.

## Add to a .NET MAUI app

Copy `dotnet/HouseAds.cs` into the project, then:

```csharp
var ads = new Netsammy.HouseAds.HouseAds(
    platform: "android",
    clusters: new[] { "health" },
    selfId: AppInfo.PackageName);
await ads.InitAsync();
var promos = ads.PickCrossPromo(6);   // bind to a CollectionView
// On tap:  await Launcher.OpenAsync(promo.Link);
```

Implement `IsInstalled(packageId)` with a `PackageManager` query on Android if you
want to hide apps the user already has.

---

## Managing campaigns

Each entry in `campaigns.json` is one promotion:

- **`type`**: `crosspromo` (an app card), `video` (self-hosted MP4), or `affiliate` (external offer).
- **`priority`**: higher shows first. Cluster match adds +100.
- **`clusters`**: which audiences it targets (arcade, racing, health, utility…).
- **`links`**: per-platform store URL (`android`, `windows`).
- **`platforms`**: restrict a campaign to certain platforms (optional).
- **`enabled: false`**: temporarily disable without deleting.

To feature a new app everywhere: add a `crosspromo` entry, bump `version`, commit. Done.

### Video promos
Host short MP4s (H.264, ≤2–3 MB per 15s) in `assets/video/` and reference them in a
`type: "video"` campaign. **Do not** embed the YouTube player as an ad unit — that
violates YouTube's terms. Self-host your own clips instead.

### Affiliate offers
Use `type: "affiliate"` with a `label` ("Sponsored") and a `disclosure` line (required
by FTC and store policies). Keep them low-density and relevant. A disabled sample is included.

---

## Policy notes

- **Google Play & Microsoft Store:** self-promotion and cross-promotion are allowed;
  affiliate links allowed **with disclosure**; don't make misleading claims (metadata policy).
- **AdMob:** house ads can run alongside AdMob on Android (even as mediation house campaigns).
- **Privacy:** this feed serves only your own promos and collects no advertising ID, so it
  needs little/no data-safety disclosure (unlike AdMob). Affiliate clicks open external sites
  governed by those sites.
- Not legal advice — confirm current platform terms before shipping.

---

## Roadmap

- **v1 (this):** JSON feed + web & MAUI clients + demo.
- **v2:** add promo videos and first real affiliate offers.
- **v3:** optional Cloudflare Worker endpoint for click/impression tracking + A/B tests.
