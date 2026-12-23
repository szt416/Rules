// XinG9 Surge 一键导入注入脚本（Surge http-response）
// 作用：给 https://xingjiu29.github.io/XinG9/ 页面注入一段前端脚本，
// 把站内所有「Surge 复制链接」按钮（data-copy-label="Surge" 且 .sgmodule 直链）
// 改成点击直接 surge:///install-module 一键跳转。
// 动态适配：不写死任何插件名单，靠 MutationObserver + 捕获阶段点击拦截，
// 作者以后新增的 Surge 模块（只要仍是 data-copy-url 的 .sgmodule 直链）自动生效。

const MARKER = "xing9-surge-import";

const pageScript = [
  "(function () {",
  "  if (window.__xing9SurgeImport) return;",
  "  window.__xing9SurgeImport = 1;",
  "  function surgeUrl(el) {",
  "    if (!el || !el.getAttribute) return null;",
  "    var url = el.getAttribute('data-copy-url') || '';",
  "    var label = el.getAttribute('data-copy-label') || '';",
  "    if (label !== 'Surge') return null;",
  "    if (!/\\.sgmodule($|\\?)/i.test(url)) return null;",
  "    return url;",
  "  }",
  "  function upgrade() {",
  "    var btns = document.querySelectorAll('[data-copy-url]');",
  "    for (var i = 0; i < btns.length; i++) {",
  "      var b = btns[i];",
  "      if (!surgeUrl(b) || b.getAttribute('data-xing9-upgraded')) continue;",
  "      b.setAttribute('data-xing9-upgraded', '1');",
  "      b.title = '一键导入到 Surge';",
  "      var walker = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);",
  "      var node;",
  "      while ((node = walker.nextNode())) {",
  "        if (node.nodeValue.indexOf('复制链接') !== -1) {",
  "          node.nodeValue = node.nodeValue.replace('复制链接', '一键导入');",
  "        } else if (node.nodeValue.trim() === '复制') {",
  "          node.nodeValue = node.nodeValue.replace('复制', '导入');",
  "        }",
  "      }",
  "    }",
  "  }",
  "  document.addEventListener('click', function (e) {",
  "    var b = e.target && e.target.closest ? e.target.closest('[data-copy-url]') : null;",
  "    var url = surgeUrl(b);",
  "    if (!url) return;",
  "    e.preventDefault();",
  "    e.stopPropagation();",
  "    if (e.stopImmediatePropagation) e.stopImmediatePropagation();",
  "    window.location.href = 'surge:///install-module?url=' + encodeURIComponent(url);",
  "  }, true);",
  "  var timer = null;",
  "  var mo = new MutationObserver(function () {",
  "    if (timer) return;",
  "    timer = setTimeout(function () { timer = null; upgrade(); }, 50);",
  "  });",
  "  function start() {",
  "    upgrade();",
  "    mo.observe(document.documentElement, { childList: true, subtree: true });",
  "  }",
  "  if (document.readyState === 'loading') {",
  "    document.addEventListener('DOMContentLoaded', start);",
  "  } else {",
  "    start();",
  "  }",
  "})();",
].join("\n");

(function main() {
  // http-request 阶段：去掉条件请求头，强制源站返回完整 200 页面，
  // 避免 Safari 拿 304 用未注入的缓存页。
  if (typeof $response === "undefined") {
    const headers = Object.assign({}, ($request && $request.headers) || {});
    for (const k of Object.keys(headers)) {
      const lk = k.toLowerCase();
      if (lk === "if-none-match" || lk === "if-modified-since") delete headers[k];
    }
    headers["Cache-Control"] = "no-cache";
    console.log("[XinG9] request phase, cache headers stripped: " + ($request && $request.url));
    $done({ headers: headers });
    return;
  }
  const body = $response.body || "";
  console.log("[XinG9] response phase, status=" + $response.status + " body=" + body.length);
  if (!body || body.indexOf(MARKER) !== -1 || body.indexOf("</html>") === -1) {
    $done({});
    return;
  }
  const injection =
    '<script data-' + MARKER + '="1">\n' + pageScript + "\n<\/script>\n";
  let newBody;
  if (body.indexOf("</body>") !== -1) {
    newBody = body.replace("</body>", injection + "</body>");
  } else {
    newBody = body + injection;
  }
  const headers = Object.assign({}, $response.headers || {});
  delete headers["Content-Length"];
  delete headers["content-length"];
  delete headers["Content-Encoding"];
  delete headers["content-encoding"];
  delete headers["ETag"];
  delete headers["etag"];
  delete headers["Last-Modified"];
  delete headers["last-modified"];
  headers["Cache-Control"] = "no-store";
  $done({ body: newBody, headers: headers });
})();
