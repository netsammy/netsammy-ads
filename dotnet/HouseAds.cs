// Netsammy House Ads — .NET MAUI reference client
// -----------------------------------------------------------------------------
// Drop this into your MAUI apps. It fetches the same campaigns.json feed the
// web module uses, caches it, and exposes the campaigns so you can render a
// "More Games" CollectionView, an interstitial page, or a banner.
//
// Usage (e.g. in AppShell or a page):
//   var ads = new HouseAds(platform: "android", clusters: new[]{"arcade"},
//                          selfId: AppInfo.PackageName);
//   await ads.InitAsync();
//   var promos = ads.PickCrossPromo(6);            // bind to a CollectionView
//   // On tap: await Launcher.OpenAsync(promo.Link);
//
// Requires: System.Net.Http, System.Text.Json (built into .NET MAUI).
// -----------------------------------------------------------------------------
using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.Tasks;

namespace Netsammy.HouseAds
{
    public class Campaign
    {
        [JsonPropertyName("id")] public string Id { get; set; }
        [JsonPropertyName("type")] public string Type { get; set; }
        [JsonPropertyName("priority")] public int Priority { get; set; }
        [JsonPropertyName("title")] public string Title { get; set; }
        [JsonPropertyName("subtitle")] public string Subtitle { get; set; }
        [JsonPropertyName("icon")] public string Icon { get; set; }
        [JsonPropertyName("cta")] public string Cta { get; set; }
        [JsonPropertyName("clusters")] public List<string> Clusters { get; set; }
        [JsonPropertyName("id_android")] public string IdAndroid { get; set; }
        [JsonPropertyName("videoUrl")] public string VideoUrl { get; set; }
        [JsonPropertyName("url")] public string Url { get; set; }
        [JsonPropertyName("label")] public string Label { get; set; }
        [JsonPropertyName("disclosure")] public string Disclosure { get; set; }
        [JsonPropertyName("enabled")] public bool? Enabled { get; set; }
        [JsonPropertyName("platforms")] public List<string> Platforms { get; set; }
        [JsonPropertyName("links")] public Dictionary<string, string> Links { get; set; }

        // Resolved store link for the current platform (set by HouseAds).
        [JsonIgnore] public string Link { get; set; }
    }

    public class Feed
    {
        [JsonPropertyName("version")] public int Version { get; set; }
        [JsonPropertyName("config")] public Dictionary<string, JsonElement> Config { get; set; }
        [JsonPropertyName("campaigns")] public List<Campaign> Campaigns { get; set; }
    }

    public class HouseAds
    {
        // Change this if you rename the repo / host elsewhere.
        private const string FeedUrl = "https://netsammy.github.io/netsammy-ads/campaigns.json";
        private static readonly HttpClient Http = new HttpClient();

        private readonly string _platform;   // "android" | "windows"
        private readonly string[] _clusters;
        private readonly string _selfId;
        private Feed _feed;

        public HouseAds(string platform, string[] clusters = null, string selfId = null)
        {
            _platform = platform;
            _clusters = clusters ?? Array.Empty<string>();
            _selfId = selfId;
        }

        public bool Ready => _feed != null;

        public async Task<bool> InitAsync()
        {
            try
            {
                var json = await Http.GetStringAsync(FeedUrl);
                Preferences.Set("nsads_feed", json); // cache (MAUI Preferences)
                _feed = JsonSerializer.Deserialize<Feed>(json);
            }
            catch
            {
                var cached = Preferences.Get("nsads_feed", null);
                if (cached != null) _feed = JsonSerializer.Deserialize<Feed>(cached);
            }
            return _feed != null;
        }

        private string LinkFor(Campaign c)
        {
            if (c.Links == null) return c.Url;
            if (c.Links.TryGetValue(_platform, out var l)) return l;
            if (c.Links.TryGetValue("android", out var a)) return a;
            if (c.Links.TryGetValue("windows", out var w)) return w;
            return c.Url;
        }

        private bool Eligible(Campaign c)
        {
            if (c.Enabled == false) return false;
            if (c.Platforms != null && !c.Platforms.Contains(_platform)) return false;
            if (c.Type == "crosspromo")
            {
                if (_selfId != null && c.IdAndroid == _selfId) return false;   // don't promote self
                if (IsInstalled(c.IdAndroid)) return false;                    // skip already-installed
                if (string.IsNullOrEmpty(LinkFor(c))) return false;
            }
            return true;
        }

        private int Score(Campaign c)
        {
            int cluster = (c.Clusters != null && c.Clusters.Any(cl => _clusters.Contains(cl))) ? 100 : 0;
            return c.Priority + cluster;
        }

        public List<Campaign> PickCrossPromo(int count) => Pick("crosspromo", count);
        public List<Campaign> PickVideos(int count = 1) => Pick("video", count);
        public List<Campaign> PickAffiliate(int count = 1) => Pick("affiliate", count);

        private List<Campaign> Pick(string type, int count)
        {
            if (_feed?.Campaigns == null) return new List<Campaign>();
            var list = _feed.Campaigns
                .Where(c => c.Type == type && Eligible(c))
                .OrderByDescending(Score)
                .Take(count)
                .ToList();
            foreach (var c in list) c.Link = LinkFor(c);
            return list;
        }

        // Platform install check. On Android you can implement this with a
        // PackageManager query; returns false by default (web-parity behavior).
        private bool IsInstalled(string packageId) => false;
    }
}
