// sw.js — service worker של האפליקציה
importScripts('./app.config.js');
// מכאן נגזרת גרסת האפליקציה שבבאנר.
var CACHE_NAME = self.APP.id + '-v400';

var CORE = [
  './',
  './index.html',
  './app.config.js',
  './core/boot.js',
  './core/sw.js',
  './core/ui.css',
  './core/fonts/heebo-hebrew.woff2',
  './core/fonts/heebo-latin.woff2',
  './core/chart.css',
  './app/style.css',
  './core/fonts/frank-ruhl-libre-hebrew.woff2',
  './core/fonts/frank-ruhl-libre-latin.woff2',
  './core/util.js',
  './core/icons.js',
  './core/sync.js',
  './core/storage.js',
  './core/mirror.js',
  './core/log.js',
  './core/boot-run.js',
  './core/gauth.js',
  './core/push.js',
  './core/usage.js',
  './core/ui.js',
  './core/share.js',
  './core/chart.js',
  './core/hebrew.js',
  './app/constants.js',
  './app/icons.js',
  './app/state.js',
  './app/flip.js', './app/sound.js', './app/flip3.mp3', './app/book-close.mp3',
  './app/domain.js',
  './app/books.js',
  './app/calendar.js',
  './app/data.js',
  './app/screens/home.js',
  './app/screens/lib.js',
  './app/screens/rambam.js',
  './app/screens/chumash.js',
  './app/screens/shnayim.js',
  './app/screens/hayom.js',
  './app/screens/tanya.js',
  './app/screens/tanyay.js',
  './app/main.js',
  './manifest.json',
  './icons/icon-192.4c0e9fbb.png',
  './icons/badge-96.21120cd8.png',
  './icons/icon-512.ed063a25.png',
  './icons/icon-maskable-512.e2d41b41.png',
  './icons/splash.b6565d94.png',
];

// גרסאות נעוצות במדויק — major צף נשבר בשחרור של הספק בלי שינוי קוד.
var CDN_ASSETS = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.111.0/dist/umd/supabase.js'
];

importScripts('./core/sw.js');
