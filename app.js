(function () {
  "use strict";
  var app = document.getElementById("app");
  var DATA = null, SOURCES = {};
  var UNCONF = /sin confirmar|especulaci[oó]n|estimaci[oó]n|sin publicar|no se sabe|no es p[uú]blico|no se ha publicado|no ha dicho|en disputa/i;

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === "class") n.className = attrs[k];
      else if (k === "text") n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) {
      if (c == null || c === false) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function str(x) { return typeof x === "string" ? x : (x == null ? "" : String(x)); }
  function badge(txt, cls) { return el("span", { class: "badge " + cls, text: txt }); }
  function safeUrl(u) { return /^https?:\/\//i.test(str(u)) ? u : null; }

  function src(ids) {
    ids = arr(ids);
    if (!ids.length) return null;
    var box = el("span", { class: "src" }, ["Fuente: "]);
    ids.forEach(function (id, i) {
      var s = SOURCES[id];
      if (i > 0) box.appendChild(document.createTextNode(" · "));
      var url = s && safeUrl(s.url);
      if (url) box.appendChild(el("a", { href: url, target: "_blank", rel: "noopener noreferrer", text: s.site || id }));
      else box.appendChild(document.createTextNode(s ? (s.site || id) : str(id)));
    });
    return box;
  }
  function flag(text) { return UNCONF.test(str(text)) ? badge("Sin confirmar", "b-warn") : null; }
  function withFlag(text) {
    var f = flag(text);
    return el("span", null, [str(text), f ? " " : null, f]);
  }

  function section(id, kicker, title, kids, cls) {
    var h = el("section", { id: id, class: cls || null }, [
      kicker ? el("div", { class: "kicker", text: kicker }) : null,
      el("h2", { text: title })
    ]);
    kids.forEach(function (k) { if (k) h.appendChild(k); });
    return h;
  }
  function facts(list) {
    var dl = el("dl", { class: "facts" });
    arr(list).forEach(function (r) {
      dl.appendChild(el("div", null, [
        el("dt", { text: str(r.label) }),
        el("dd", null, [withFlag(r.value), src(r.src)])
      ]));
    });
    return dl;
  }
  function table(cols, rows, stack) {
    var t = el("table", { class: stack ? "stack" : null });
    t.appendChild(el("thead", null, [el("tr", null, cols.map(function (c) { return el("th", { text: c }); }))]));
    var tb = el("tbody");
    rows.forEach(function (r) {
      tb.appendChild(el("tr", null, r.map(function (c, i) {
        var td = el("td", { "data-label": cols[i] });
        if (c != null) td.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
        return td;
      })));
    });
    t.appendChild(tb);
    return el("div", { class: "tw" }, [t]);
  }
  function list(items) {
    return el("ul", { class: "plain" }, arr(items).map(function (t) { return el("li", null, [withFlag(t)]); }));
  }

  /* ---- secciones ---- */
  function sHero(d) {
    var h = d.HERO || {};
    var q = el("blockquote", null, [el("p", { text: str(h.quote) }), el("cite", { text: str(h.quoteCite) })]);
    return section("s1", "1 · Resumen", "¿Cuándo llega Tesla Assisted Driving a España?", [
      el("div", { class: "hero" }, [
        el("div", { class: "window", text: str(h.window) }),
        el("p", { class: "muted", text: "es la ventana más probable (estimación, no fecha confirmada)." }),
        el("p", { class: "lead", text: str(h.lead) }),
        el("p", { text: str(h.status) }),
        el("div", { class: "chips" }, [badge("Confianza: " + str(h.confidence), "b-info"), badge("Sin fecha oficial para España", "b-warn")]),
        src(h.src)
      ]),
      h.quote ? q : null
    ]);
  }
  function sKey(d) {
    return section("s2", "2 · Datos clave", "Datos clave", [facts(d.KEY_FACTS)]);
  }
  var scenState = "probable";
  function sScen(d) {
    var S = d.SCENARIOS || {};
    var keys = ["rapido", "probable", "lento"].filter(function (k) { return S[k]; });
    Object.keys(S).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
    if (keys.indexOf(scenState) < 0) scenState = keys[0];
    var wrap = el("div");
    var tabs = el("div", { class: "tabs", role: "tablist" });
    var grid = el("div", { class: "scen-grid" });
    function paint() {
      tabs.textContent = ""; grid.textContent = "";
      keys.forEach(function (k) {
        var b = el("button", { type: "button", role: "tab", "aria-selected": String(k === scenState), text: str(S[k].label || k) });
        b.addEventListener("click", function () { scenState = k; paint(); });
        tabs.appendChild(b);
        var ol = el("ol", { class: "miles" }, arr(S[k].milestones).map(function (m) {
          return el("li", null, [el("span", { class: "when", text: str(m.when) }), el("span", { class: "muted", text: str(m.step) })]);
        }));
        grid.appendChild(el("div", { class: "scen" + (k === scenState ? " sel" : "") }, [
          el("h3", null, [str(S[k].label || k), badge("Estimación", "b-warn")]),
          el("p", { class: "sum", text: str(S[k].summary) }), ol
        ]));
      });
    }
    paint();
    wrap.appendChild(tabs); wrap.appendChild(grid);
    return section("s3", "3 · Escenarios", "Tres escenarios, un mismo cuello de botella", [
      el("p", { class: "muted", text: "En los tres escenarios el cuello de botella es el mismo: cuándo adopta y publica la Comisión Europea su decisión, y cuándo entra en vigor." }), wrap
    ]);
  }
  function sAnchors(d) {
    var cards = el("div", { class: "cards two" }, arr(d.ANCHORS).map(function (a) {
      return el("div", { class: "card" }, [
        el("h3", { text: str(a.anchor) }), el("p", { text: str(a.what) }),
        el("div", { class: "implies", text: "→ " + str(a.implies) }), src(a.src)
      ]);
    }));
    return section("s4", "4 · Anclas", "Las dos anclas que acotan enero–febrero", [cards]);
  }
  function sSteps(d) {
    var ol = el("ol", { class: "timeline" }, arr(d.STEPS).map(function (s, i) {
      var t = str(s.title), low = t.toLowerCase();
      var st = /hecho|aprobad|concedid/.test(low.split(":").slice(1).join(":") || low) ? "done" : "pending";
      if (/pendiente/.test(low)) st = "pending";
      return el("li", { class: st }, [
        el("span", { class: "dot", text: st === "done" ? "✓" : String(i + 1) }),
        el("h3", null, [t]), el("p", { class: "muted", text: str(s.detail) })
      ]);
    }));
    var legal = el("ul", { class: "plain" }, arr(d.LEGAL_NOTES).map(function (n) {
      return el("li", null, [withFlag(n.text), src(n.src)]);
    }));
    return section("s5", "5 · Qué falta", "Qué falta, paso a paso", [ol, el("h3", { text: "Notas legales y de contexto" }), legal]);
  }
  function sCountries(d) {
    var c = table(["País", "Fecha", "Fuente"], arr(d.COUNTRIES).map(function (r) {
      return [r.note ? r.country + ". " + r.note : str(r.country), str(r.date), src(r.src)];
    }), true);
    var ro = table(["País", "Permiso", "Primeros coches", "Plazo", "Fuente"], arr(d.ROLLOUT).map(function (r) {
      return [str(r.country), str(r.permit), str(r.first), str(r.days), src(r.src)];
    }), true);
    return section("s6", "6 · Precedente", "El precedente: " + arr(d.COUNTRIES).length + " países ya lo tienen", [
      c, el("p", { class: "muted small", text: str(d.CERT_NOTE) }),
      el("h3", { text: "Del permiso a los primeros coches: días, no meses" }), ro,
      el("p", { class: "muted small", text: str(d.ROLLOUT_NOTE) })
    ]);
  }
  function sStatements(d) {
    var t = table(["Fecha", "Quién y qué", "Fuente"], arr(d.STATEMENTS).map(function (s) {
      return [str(s.date), el("span", null, [el("strong", { text: str(s.who) }), ": ", str(s.what)]), src(s.src)];
    }), true);
    return section("s7", "7 · Declaraciones", "Lo que Tesla ha dicho (y lo que no)", [
      t, el("p", { class: "notice", text: str(d.NOT_SAID) })
    ]);
  }
  function sSpain(d) {
    return section("s8", "8 · España", "España, en concreto", [
      facts(d.SPAIN), el("h3", { text: "Lo que aún no se sabe" }), list(d.SPAIN_UNKNOWN)
    ]);
  }
  function sReq(d) {
    return section("s9", "9 · Requisitos", "Quién podrá usarlo", [
      facts(d.REQUIREMENTS), el("h3", { text: "En mi caso: un Model 3 Highland de 2025" }), facts(d.MY_CAR)
    ]);
  }
  function sMove(d) {
    return section("s10", "10 · Qué mueve la fecha", "Qué puede mover la fecha", [
      el("div", { class: "two-col" }, [
        el("div", { class: "col early" }, [el("h3", { text: "Podría adelantarla" }), list(d.EARLIER)]),
        el("div", { class: "col late" }, [el("h3", { text: "Podría retrasarla" }), list(d.LATER)])
      ])
    ]);
  }
  function sWatch(d) {
    var n = arr(d.WATCH).length;
    var ul = el("ul", { class: "plain" }, arr(d.WATCH).map(function (w) { return el("li", null, [str(w.front), src(w.src)]); }));
    return section("s11", "11 · Seguimiento", "Investigación abierta: " + n + " frentes", [ul]);
  }
  function sEnd(d) {
    var s = d.SOURCES || {};
    var ul = el("ul", { class: "srcs" }, Object.keys(s).map(function (k) {
      var u = safeUrl(s[k].url);
      return el("li", null, [
        u ? el("a", { href: u, target: "_blank", rel: "noopener noreferrer", text: str(s[k].title) }) : el("span", { text: str(s[k].title) }),
        el("span", { class: "site", text: str(s[k].site) })
      ]);
    }));
    return [
      section("s12", "12 · Conclusión", "Conclusión", [el("p", { text: str(d.CONCLUSION) })], "concl"),
      section("fuentes", "Fuentes", "Fuentes (" + Object.keys(s).length + ")", [ul])
    ];
  }

  function render(d) {
    DATA = d; SOURCES = d.SOURCES || {};
    app.textContent = "";
    app.appendChild(el("h1", { text: "¿Cuándo llega Tesla Assisted Driving a España?" }));
    app.appendChild(el("div", { class: "updated" }, [
      el("span", { class: "lbl", text: "Actualizado" }),
      el("span", { class: "when", text: str(d.UPDATED) }),
      el("span", { class: "next", text: "Próxima actualización: " + str(d.NEXT_UPDATE) })
    ]));
    app.appendChild(el("p", { class: "notice", text: "Resumen independiente para uso personal; no es una página oficial de Tesla ni de ningún organismo. Las cifras o fechas marcadas como «Estimación» o «Sin confirmar» no están confirmadas." }));
    var toc = [["s1", "Resumen"], ["s2", "Datos"], ["s3", "Escenarios"], ["s4", "Anclas"], ["s5", "Pasos"], ["s6", "Países"], ["s7", "Tesla"], ["s8", "España"], ["s9", "Requisitos"], ["s10", "Fecha"], ["s11", "Seguimiento"], ["s12", "Conclusión"], ["fuentes", "Fuentes"]];
    app.appendChild(el("nav", { class: "toc", "aria-label": "Secciones" }, toc.map(function (t) { return el("a", { href: "#" + t[0], text: t[1] }); })));
    [sHero, sKey, sScen, sAnchors, sSteps, sCountries, sStatements, sSpain, sReq, sMove, sWatch].forEach(function (f) {
      try { app.appendChild(f(d)); } catch (e) { console.error(f.name, e); }
    });
    try { sEnd(d).forEach(function (s) { app.appendChild(s); }); } catch (e) { console.error("sEnd", e); }
    var fu = document.getElementById("foot-upd");
    if (fu) fu.textContent = "Última actualización de los datos: " + str(d.UPDATED) + ".";
  }

  var tb = document.getElementById("theme");
  if (tb) tb.addEventListener("click", function () {
    var root = document.documentElement;
    var dark = root.dataset.theme ? root.dataset.theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
  });

  fetch("data.json?t=" + Date.now(), { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(render)
    .catch(function (e) {
      console.error(e);
      app.textContent = "";
      app.appendChild(el("p", { class: "error", text: "No se han podido cargar los datos (" + e.message + "). Inténtalo de nuevo más tarde." }));
    });
})();
