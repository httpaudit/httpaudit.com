/*! HTTP Audit embed: <script src="https://httpaudit.vercel.app/embed.js" data-host="example.com" data-theme="light" async></script> */
(function () {
  var s = document.currentScript;
  if (!s) return;
  var host = s.getAttribute("data-host");
  if (!host) return;
  var theme = s.getAttribute("data-theme");
  var f = document.createElement("iframe");
  f.src = new URL(s.src).origin + "/embed/" + encodeURIComponent(host) + (theme ? "?theme=" + encodeURIComponent(theme) : "");
  f.title = "HTTP Audit security grade for " + host;
  f.width = "380";
  f.height = "150";
  f.loading = "lazy";
  f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
  f.style.border = "0";
  f.style.maxWidth = "100%";
  f.style.colorScheme = "normal";
  s.parentNode.insertBefore(f, s.nextSibling);
})();
