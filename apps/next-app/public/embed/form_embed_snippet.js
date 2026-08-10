(function () {
  function mountFromScript(script) {
    var embedId = script.getAttribute("clienthub_id");
    var formUrl = script.getAttribute("form_url");
    if (!embedId || !formUrl) return;

    var host = document.getElementById(embedId);
    if (!host || host.getAttribute("data-jadwalh-embed-mounted") === "true") return;

    host.setAttribute("data-jadwalh-embed-mounted", "true");
    host.classList.add("jadwalh-form-embed");

    var iframe = document.createElement("iframe");
    iframe.src = formUrl;
    iframe.title = "Jadwalh form";
    iframe.setAttribute(
      "style",
      "width:100%;min-height:720px;border:0;display:block;",
    );
    iframe.setAttribute("loading", "lazy");
    host.appendChild(iframe);
  }

  var scripts = document.querySelectorAll(
    'script[src*="form_embed_snippet"],script[data-jadwalh-form-embed="true"]',
  );
  for (var i = 0; i < scripts.length; i += 1) {
    mountFromScript(scripts[i]);
  }
})();
