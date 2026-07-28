/*
 * Netsammy House Ads — shared client module
 * ------------------------------------------------------------------
 * One tiny module every app embeds. It fetches the campaigns feed,
 * caches it, and renders house ads: banner, "More Games" panel,
 * interstitial, self-hosted video, and affiliate cards.
 *
 * Works in any browser / WebView (web builds, Windows web-wrapped
 * apps, Ghostloop). For .NET MAUI native apps see /dotnet/HouseAds.cs.
 *
 * Quick start:
 *   <link rel="stylesheet" href="house-ads.css">
 *   <script src="house-ads.js"></script>
 *   <script>
 *     HouseAds.init({ platform: 'android', clusters: ['arcade'],
 *                     selfId: 'com.abdussami.ghostloop' });
 *     HouseAds.renderMoreGames(document.getElementById('more-games'));
 *     // or: HouseAds.showInterstitial();  HouseAds.showVideo();
 *   </script>
 * ------------------------------------------------------------------
 */
(function (global) {
  'use strict';

  // ── CONFIG ─────────────────────────────────────────────────────
  // Change this one line if you rename the repo / host elsewhere.
  var FEED_URL = 'https://netsammy.github.io/netsammy-ads/campaigns.json';
  var CACHE_KEY = 'nsads_feed';
  var CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6h
  var FREQ_PREFIX = 'nsads_seen_';

  var opts = {
    feedUrl: FEED_URL,
    platform: 'android',      // 'android' | 'windows' | 'web'
    clusters: [],             // clusters this app belongs to (see feed)
    selfId: null,             // this app's package id, to exclude self
    trackUrl: null,           // optional impression/click endpoint
    onError: null
  };
  var feed = null;

  // ── STORAGE HELPERS (safe) ─────────────────────────────────────
  function lsGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  function lsSet(k,v){ try { localStorage.setItem(k,v); } catch(e){} }

  // ── FETCH + CACHE ──────────────────────────────────────────────
  function loadCached(){
    try {
      var raw = lsGet(CACHE_KEY); if (!raw) return null;
      var o = JSON.parse(raw);
      return o && o.feed ? o : null;
    } catch(e){ return null; }
  }

  async function fetchFeed(){
    try {
      var res = await fetch(opts.feedUrl, { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var data = await res.json();
      lsSet(CACHE_KEY, JSON.stringify({ ts: Date.now(), feed: data }));
      return data;
    } catch (e) {
      if (opts.onError) opts.onError(e);
      var cached = loadCached();
      return cached ? cached.feed : null; // fail to last-good, else null
    }
  }

  // ── CAMPAIGN SELECTION ─────────────────────────────────────────
  function eligible(c){
    if (c.enabled === false) return false;
    if (c.platforms && c.platforms.indexOf(opts.platform) === -1) return false;
    if (c.type === 'crosspromo') {
      if (opts.selfId && c.id_android === opts.selfId) return false;         // don't promote self
      if (installedExcluded(c)) return false;
      if (!linkFor(c)) return false;                                          // must have a link for this platform
    }
    return true;
  }

  function installedExcluded(){ return false; } // web can't detect installs; MAUI overrides this

  function clusterScore(c){
    if (!c.clusters || !opts.clusters.length) return 0;
    return c.clusters.some(function(cl){ return opts.clusters.indexOf(cl) !== -1; }) ? 100 : 0;
  }

  function pick(type, n){
    if (!feed || !feed.campaigns) return [];
    var list = feed.campaigns
      .filter(function(c){ return c.type === type && eligible(c); })
      .map(function(c){ return { c: c, s: (c.priority||0) + clusterScore(c) }; })
      .sort(function(a,b){ return b.s - a.s; })
      .map(function(x){ return x.c; });
    return n ? list.slice(0, n) : list;
  }

  function linkFor(c){
    if (!c.links) return c.url || null;
    return c.links[opts.platform] || c.links.android || c.links.windows || null;
  }

  // ── FREQUENCY CAP ──────────────────────────────────────────────
  function freqOk(c){
    var hrs = (feed.config && feed.config.defaultFrequencyHours) || 6;
    var last = parseInt(lsGet(FREQ_PREFIX + c.id) || '0', 10);
    return (Date.now() - last) > hrs * 3600 * 1000;
  }
  function markSeen(c){ lsSet(FREQ_PREFIX + c.id, String(Date.now())); }

  // ── TRACKING ───────────────────────────────────────────────────
  function track(event, c){
    try { console.log('[HouseAds]', event, c.id); } catch(e){}
    if (opts.trackUrl){
      try {
        navigator.sendBeacon
          ? navigator.sendBeacon(opts.trackUrl, JSON.stringify({ event: event, id: c.id, platform: opts.platform, t: Date.now() }))
          : fetch(opts.trackUrl, { method:'POST', body: JSON.stringify({ event: event, id: c.id }), keepalive:true });
      } catch(e){}
    }
  }

  function openLink(url, c){
    track('click', c);
    try { global.open(url, '_blank'); } catch(e){ location.href = url; }
  }

  // ── RENDERERS ──────────────────────────────────────────────────
  function el(tag, cls, html){
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function card(c){
    var url = linkFor(c);
    var d = el('div', 'nsads-card');
    d.innerHTML =
      '<img class="nsads-icon" src="' + c.icon + '" alt="">' +
      '<div class="nsads-meta"><div class="nsads-title">' + esc(c.title) + '</div>' +
      '<div class="nsads-sub">' + esc(c.subtitle || '') + '</div></div>' +
      '<button class="nsads-cta">' + esc(c.cta || 'Open') + '</button>';
    d.querySelector('.nsads-cta').onclick = function(){ openLink(url, c); };
    d.onclick = function(ev){ if (ev.target.className !== 'nsads-cta') openLink(url, c); };
    track('impression', c);
    return d;
  }

  function renderMoreGames(container, count){
    if (!feed || !container) return;
    var n = count || (feed.config && feed.config.moreGamesCount) || 6;
    container.classList.add('nsads-more');
    container.innerHTML = '<div class="nsads-more-title">More by Netsammy</div>';
    var grid = el('div', 'nsads-grid');
    pick('crosspromo', n).forEach(function(c){ grid.appendChild(card(c)); });
    container.appendChild(grid);
  }

  function renderBanner(container){
    if (!feed || !container) return;
    var list = pick('crosspromo');
    if (!list.length) return;
    var c = list[Math.floor(Math.random() * Math.min(list.length, 5))];
    container.classList.add('nsads-banner');
    container.innerHTML = '';
    container.appendChild(card(c));
  }

  function overlay(child){
    var ov = el('div', 'nsads-overlay');
    var box = el('div', 'nsads-box');
    var close = el('button', 'nsads-close', '&times;');
    close.onclick = function(){ document.body.removeChild(ov); };
    box.appendChild(close); box.appendChild(child); ov.appendChild(box);
    document.body.appendChild(ov);
    return ov;
  }

  function showInterstitial(){
    if (!feed) return false;
    var list = pick('crosspromo').filter(freqOk);
    if (!list.length) return false;
    var c = list[0]; markSeen(c);
    var inner = el('div', 'nsads-inter');
    inner.appendChild(card(c));
    overlay(inner);
    return true;
  }

  function showVideo(){
    if (!feed) return false;
    var list = pick('video').filter(freqOk);
    if (!list.length) return false;
    var c = list[0]; markSeen(c);
    var wrap = el('div', 'nsads-video');
    var v = document.createElement('video');
    v.src = c.videoUrl; v.poster = c.poster || ''; v.autoplay = true; v.playsInline = true; v.controls = false;
    var cta = el('button', 'nsads-cta nsads-video-cta', esc(c.cta || 'Play'));
    cta.onclick = function(){ openLink(linkFor(c), c); };
    wrap.appendChild(v); wrap.appendChild(cta);
    track('impression', c);
    overlay(wrap);
    return true;
  }

  function renderAffiliate(container){
    if (!feed || !container) return;
    var list = pick('affiliate');
    if (!list.length) return;
    var c = list[0];
    var d = el('div', 'nsads-card nsads-aff');
    d.innerHTML =
      '<div class="nsads-meta"><div class="nsads-label">' + esc(c.label || 'Sponsored') + '</div>' +
      '<div class="nsads-title">' + esc(c.title) + '</div>' +
      '<div class="nsads-sub">' + esc(c.subtitle || '') + '</div>' +
      '<div class="nsads-disclosure">' + esc(c.disclosure || '') + '</div></div>' +
      '<button class="nsads-cta">Open</button>';
    d.querySelector('.nsads-cta').onclick = function(){ openLink(c.url, c); };
    track('impression', c);
    container.appendChild(d);
  }

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(m){
    return ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' })[m]; }); }

  // ── PUBLIC API ─────────────────────────────────────────────────
  var HouseAds = {
    async init(userOpts){
      Object.assign(opts, userOpts || {});
      feed = await fetchFeed();
      return !!feed;
    },
    ready(){ return !!feed; },
    getFeed(){ return feed; },
    renderMoreGames: renderMoreGames,
    renderBanner: renderBanner,
    renderAffiliate: renderAffiliate,
    showInterstitial: showInterstitial,
    showVideo: showVideo
  };

  global.HouseAds = HouseAds;
})(typeof window !== 'undefined' ? window : this);
