/**
 * Resolve GrowEzy app URLs for marketing site links.
 *
 * Origin comes from <meta name="growezy-app-origin"> (injected from
 * client VITE_API_URL in Vite, or server APP_URL in production).
 */
(function (global) {
  'use strict';

  function isLocalHost(hostname) {
    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.endsWith('.localhost')
    );
  }

  function isAppSubdomain(hostname) {
    return hostname.indexOf('app.') === 0 || hostname.indexOf('stage.') === 0;
  }

  function readMetaOrigin(name) {
    var meta = document.querySelector('meta[name="' + name + '"]');
    if (!meta) return '';
    var content = meta.getAttribute('content');
    return content ? content.replace(/\/$/, '') : '';
  }

  function getAppOrigin() {
    var fromMeta = readMetaOrigin('growezy-app-origin');
    if (fromMeta) return fromMeta;

    var hostname = global.location.hostname;
    if (isLocalHost(hostname) || isAppSubdomain(hostname)) {
      return global.location.origin;
    }

    return global.location.protocol + '//app.' + hostname;
  }

  /** API host: same as GrowEzy app. Marketing apex (growezy.in) has no /api proxy. */
  function getApiOrigin() {
    var fromMeta = readMetaOrigin('growezy-api-origin');
    if (fromMeta) return fromMeta;
    return getAppOrigin();
  }

  function resolveAppPath(path) {
    if (!path) return getAppOrigin();
    var normalized = path.charAt(0) === '/' ? path : '/' + path;
    return getAppOrigin() + normalized;
  }

  function resolveApiPath(path) {
    if (!path) return getApiOrigin();
    var normalized = path.charAt(0) === '/' ? path : '/' + path;
    return getApiOrigin() + normalized;
  }

  global.GrowEzyAppUrl = {
    getOrigin: getAppOrigin,
    getApiOrigin: getApiOrigin,
    resolve: resolveAppPath,
    resolveApi: resolveApiPath,
  };
})(window);
