/* CraveCrumb Recipe Finder. Reads data/recipes.js and fills in each page. */
(function () {
  'use strict';
  var S = window.SITE;
  var ORIGIN = S.origin;
  var page = document.body.getAttribute('data-page');

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function norm(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function stem(t) { return t.length > 3 && /[^s]s$/.test(t) ? t.slice(0, -1) : t; }
  function param(name) { return new URLSearchParams(location.search).get(name) || ''; }
  function shortTitle(t) { return t.replace(/\s*\(.*?\)\s*/g, ' ').split(/\s[—–]\s/)[0].replace(/\s+/g, ' ').trim(); }
  function fmtDate(iso) { return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }); }
  function setMeta(title, desc) {
    document.title = title + ' | CraveCrumb Recipe Finder';
    var m = document.querySelector('meta[name="description"]');
    if (m && desc) m.setAttribute('content', desc);
  }

  var byCat = {}, bySlug = {};
  S.categories.forEach(function (c) { byCat[c.slug] = c; });
  S.recipes.forEach(function (r, i) { r.order = i; bySlug[r.slug] = r; });
  var sorted = S.recipes.slice().sort(function (a, b) { return b.published.localeCompare(a.published) || a.order - b.order; });
  function inCat(slug) { return sorted.filter(function (r) { return r.categories.indexOf(slug) > -1; }); }
  function recipeCats(r) { return S.categories.filter(function (c) { return r.categories.indexOf(c.slug) > -1; }); }
  function sourceUrl(r) { return ORIGIN + '/blog/' + r.slug; }

  /* ---------- images (served by cravecrumb.blog, nothing is copied here) ---------- */
  function imgSrc(r, w) { return ORIGIN + '/_next/image?url=' + encodeURIComponent(r.image) + '&w=' + w + '&q=75'; }
  function img(r, sizes, eager, cls) {
    var set = [640, 828, 1080].map(function (w) { return imgSrc(r, w) + ' ' + w + 'w'; }).join(', ');
    return '<img class="' + (cls || '') + '" src="' + imgSrc(r, 640) + '" srcset="' + set + '" sizes="' + sizes + '" width="640" height="480" alt="' + esc(shortTitle(r.title) + ', photo from CraveCrumb') + '" ' + (eager ? '' : 'loading="lazy" ') + 'decoding="async" data-fb="' + esc(r.image) + '">';
  }
  function recover(el) {
    if (!el.getAttribute('data-fb') || el.getAttribute('data-tried')) { el.classList.add('broken'); return; }
    el.setAttribute('data-tried', '1');
    el.removeAttribute('srcset');
    el.removeAttribute('sizes');
    el.src = el.getAttribute('data-fb');
  }
  document.addEventListener('error', function (e) { if (e.target && e.target.tagName === 'IMG') recover(e.target); }, true);

  /* ---------- cards ---------- */
  function haystack(r) {
    var parts = [r.title, r.summary, r.sourceCategory];
    recipeCats(r).forEach(function (c) { parts.push(c.name); });
    r.dietary.forEach(function (d) { parts.push(S.dietary[d].name); });
    if (r.details && r.details.ingredients) parts = parts.concat(r.details.ingredients);
    return norm(parts.join(' '));
  }
  function card(r, eager) {
    var chips = recipeCats(r).slice(0, 3).map(function (c) { return '<li>' + esc(c.short) + '</li>'; }).join('');
    var href = 'recipe.html?r=' + encodeURIComponent(r.slug);
    return '<li class="card" data-name="' + esc(norm(r.title)) + '" data-hay="' + esc(haystack(r)) + '" data-cats="' + r.categories.join(' ') + '" data-diet="' + r.dietary.join(' ') + '" data-pub="' + r.published.replace(/-/g, '') + '" data-upd="' + (r.updated || r.published).replace(/-/g, '') + '" data-order="' + r.order + '">' +
      '<a class="card-media" href="' + href + '" tabindex="-1" aria-hidden="true">' + img(r, '(min-width: 960px) 360px, (min-width: 600px) 45vw, 92vw', eager) + '</a>' +
      '<div class="card-body"><ul class="chips" aria-label="Categories">' + chips + '</ul>' +
      '<h3 class="card-title"><a href="' + href + '">' + esc(r.title) + '</a></h3>' +
      '<p class="card-text">' + esc(r.summary) + '</p></div></li>';
  }
  function fillGrid(el, list, eagerCount) {
    el.innerHTML = list.map(function (r, i) { return card(r, i < (eagerCount || 0)); }).join('');
  }

  /* ---------- shared header and footer bits ---------- */
  var menu = $('cat-menu');
  if (menu) menu.innerHTML = S.categories.map(function (c) { return '<li><a href="category.html?c=' + c.slug + '">' + esc(c.name) + '</a></li>'; }).join('');
  var foot = $('foot-cats');
  if (foot) foot.innerHTML = S.categories.map(function (c) { return '<li><a href="category.html?c=' + c.slug + '">' + esc(c.name) + '</a></li>'; }).join('');
  Array.prototype.forEach.call(document.querySelectorAll('[data-count]'), function (el) { el.textContent = S.recipes.length; });

  var toggle = document.querySelector('.nav-toggle'), nav = $('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ---------- HOME ---------- */
  if (page === 'home') {
    var featured = S.featured.map(function (s) { return bySlug[s]; }).filter(Boolean);
    fillGrid($('featured'), featured);
    fillGrid($('latest'), sorted.slice(0, 9));
    $('tiles').innerHTML = S.categories.map(function (c) {
      return '<li><a class="tile" href="category.html?c=' + c.slug + '"><span class="tile-name">' + esc(c.name) + '</span><span class="tile-count">' + inCat(c.slug).length + ' recipes</span></a></li>';
    }).join('');
    $('plates').innerHTML = featured.slice(0, 3).map(function (r, i) {
      return '<a class="plate plate-' + (i + 1) + '" href="recipe.html?r=' + encodeURIComponent(r.slug) + '">' + img(r, i === 0 ? '(min-width: 900px) 360px, 70vw' : '(min-width: 900px) 220px, 40vw', i === 0, 'plate-img') + '</a>';
    }).join('');
  }

  /* ---------- ALL RECIPES (search and filters) ---------- */
  if (page === 'recipes') {
    var list = $('results');
    fillGrid(list, sorted, 2);
    var form = $('filters'), qEl = form.elements.q, catEl = form.elements.cat, dietEl = form.elements.diet, sortEl = form.elements.sort;
    catEl.innerHTML = '<option value="">All categories</option>' + S.categories.map(function (c) { return '<option value="' + c.slug + '">' + esc(c.name) + '</option>'; }).join('');
    dietEl.innerHTML = '<option value="">Any</option>' + Object.keys(S.dietary).map(function (k) { return '<option value="' + k + '">' + esc(S.dietary[k].name) + '</option>'; }).join('');
    var items = Array.prototype.slice.call(list.children);
    var countEl = $('count'), emptyEl = $('empty'), clearEl = $('clear');
    var sorters = {
      newest: function (a, b) { return b.getAttribute('data-pub') - a.getAttribute('data-pub') || a.getAttribute('data-order') - b.getAttribute('data-order'); },
      updated: function (a, b) { return b.getAttribute('data-upd') - a.getAttribute('data-upd') || a.getAttribute('data-order') - b.getAttribute('data-order'); },
      az: function (a, b) { return a.getAttribute('data-name').localeCompare(b.getAttribute('data-name')); }
    };
    var lastSort = 'newest';
    var apply = function () {
      var tokens = norm(qEl.value).split(' ').filter(Boolean).map(stem), shown = 0;
      if (sortEl.value !== lastSort) {
        items.sort(sorters[sortEl.value]);
        items.forEach(function (li) { list.appendChild(li); });
        lastSort = sortEl.value;
      }
      items.forEach(function (li) {
        var ok = tokens.every(function (t) { return li.getAttribute('data-hay').indexOf(t) > -1; });
        if (ok && catEl.value) ok = (' ' + li.getAttribute('data-cats') + ' ').indexOf(' ' + catEl.value + ' ') > -1;
        if (ok && dietEl.value) ok = (' ' + li.getAttribute('data-diet') + ' ').indexOf(' ' + dietEl.value + ' ') > -1;
        li.hidden = !ok;
        if (ok) shown++;
      });
      var active = tokens.length || catEl.value || dietEl.value;
      countEl.textContent = active ? shown + (shown === 1 ? ' recipe matches' : ' recipes match') + ' (of ' + items.length + ')' : items.length + ' recipes';
      emptyEl.hidden = shown !== 0;
      clearEl.hidden = !active;
    };
    var save = function () {
      var p = new URLSearchParams();
      if (qEl.value.trim()) p.set('q', qEl.value.trim());
      if (catEl.value) p.set('cat', catEl.value);
      if (dietEl.value) p.set('diet', dietEl.value);
      if (sortEl.value !== 'newest') p.set('sort', sortEl.value);
      var qs = p.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
    };
    qEl.value = param('q'); catEl.value = param('cat'); dietEl.value = param('diet');
    if (sorters[param('sort')]) sortEl.value = param('sort');
    if (catEl.value !== param('cat')) catEl.value = '';
    if (dietEl.value !== param('diet')) dietEl.value = '';
    var timer;
    qEl.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { apply(); save(); }, 120); });
    [catEl, dietEl, sortEl].forEach(function (el) { el.addEventListener('change', function () { apply(); save(); }); });
    form.addEventListener('submit', function (e) { e.preventDefault(); apply(); save(); });
    clearEl.addEventListener('click', function () { qEl.value = ''; catEl.value = ''; dietEl.value = ''; apply(); save(); qEl.focus(); });
    apply();
  }

  /* ---------- CATEGORY ---------- */
  if (page === 'category') {
    var c = byCat[param('c')];
    var main = $('category');
    if (!c) {
      main.innerHTML = '<h1>Category not found</h1><p class="lead">Pick one from the list below.</p><ul class="tiles">' + S.categories.map(function (x) { return '<li><a class="tile" href="category.html?c=' + x.slug + '"><span class="tile-name">' + esc(x.name) + '</span></a></li>'; }).join('') + '</ul>';
    } else {
      var items2 = inCat(c.slug);
      setMeta(c.name, c.intro + ' Browse ' + items2.length + ' recipes, then read the full method on CraveCrumb.');
      $('crumb-name').textContent = c.name;
      $('cat-title').textContent = c.name;
      $('cat-intro').textContent = c.intro;
      $('cat-how').textContent = items2.length + ' recipes on this page. ' + c.how;
      fillGrid($('cat-grid'), items2, 2);
      $('cat-more').innerHTML = 'This page lists the recipes we have indexed. CraveCrumb publishes new ones regularly, so for the latest, browse the <a href="' + c.sourceUrl + '">' + esc(c.sourceAnchor) + '</a>.';
      $('cat-others').innerHTML = 'Other categories: ' + S.categories.filter(function (x) { return x.slug !== c.slug; }).map(function (x) { return '<a href="category.html?c=' + x.slug + '">' + esc(x.short) + '</a>'; }).join(', ') + '.';
    }
  }

  /* ---------- SINGLE RECIPE ---------- */
  if (page === 'recipe') {
    var r = bySlug[param('r')];
    var box = $('recipe');
    if (!r) {
      setMeta('Recipe not found', 'That recipe is not in the index.');
      box.innerHTML = '<div class="wrap narrow page-top"><h1>Recipe not found</h1><p class="lead">The link may be old or mistyped.</p><p><a class="button" href="recipes.html">Search all recipes</a></p></div>';
    } else {
      var st = shortTitle(r.title), url = sourceUrl(r), cats = recipeCats(r), pc = cats[0], d = r.details;
      var variants = ['the full ' + st + ' recipe on CraveCrumb', 'CraveCrumb\'s step-by-step ' + st + ' recipe', 'the complete method for ' + st + ' at CraveCrumb', 'the cooking instructions for ' + st];
      var linkText = variants[r.order % variants.length];
      setMeta(st + ': recipe summary', r.summary);
      var og = document.querySelector('meta[property="og:image"]'); if (og) og.setAttribute('content', imgSrc(r, 1200));

      var related = sorted.filter(function (o) { return o.slug !== r.slug; }).map(function (o) {
        var shared = o.categories.filter(function (x) { return r.categories.indexOf(x) > -1; }).length;
        return { o: o, score: shared * 3 + (o.sourceCategory === r.sourceCategory ? 1 : 0) };
      }).sort(function (a, b) { return b.score - a.score || b.o.published.localeCompare(a.o.published); }).slice(0, 4).map(function (x) { return x.o; });

      function fact(k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; }
      var glance;
      if (d) {
        glance = '<section class="glance"><h2>At a glance</h2><dl class="facts">' +
          (d.prepMinutes != null ? fact('Prep time', d.prepMinutes + ' minutes') : '') +
          (d.cookMinutes != null ? fact('Cook time', d.cookMinutes + ' minutes') : '') +
          (d.totalMinutes != null ? fact('Total time', d.totalMinutes + ' minutes') : '') +
          (d.servings ? fact('Servings', esc(d.servings)) : '') + '</dl></section>';
        if (d.ingredients && d.ingredients.length) glance += '<section><h2>Ingredients</h2><ul class="ingredients">' + d.ingredients.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul><p class="small">Ingredient list as published on CraveCrumb. The method is on CraveCrumb.</p></section>';
        if (d.nutrition) glance += '<section><h2>Nutrition per serving</h2><dl class="facts">' + Object.keys(d.nutrition).map(function (k) { return fact(k.charAt(0).toUpperCase() + k.slice(1), esc(d.nutrition[k])); }).join('') + '</dl><p class="small">Estimates published by CraveCrumb. They vary with brands and portions, and they are not medical advice.</p></section>';
      } else {
        glance = '<section class="glance"><h2>Timings, ingredients and nutrition</h2><p>Not listed here. CraveCrumb publishes the prep and cook times, the full ingredient list, nutrition estimates and step-by-step method on the original page: <a href="' + url + '">' + esc(linkText) + '</a>.</p></section>';
      }

      box.innerHTML =
        '<div class="wrap page-top"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="index.html">Home</a></li>' +
        (pc ? '<li><a href="category.html?c=' + pc.slug + '">' + esc(pc.name) + '</a></li>' : '<li><a href="recipes.html">All recipes</a></li>') +
        '<li aria-current="page">' + esc(st) + '</li></ol></nav></div>' +
        '<article class="wrap recipe"><header class="recipe-head"><h1>' + esc(r.title) + '</h1>' +
        '<p class="byline">Recipe by CraveCrumb, first published ' + fmtDate(r.published) + (r.updated ? ' and last updated ' + fmtDate(r.updated) : '') + '.</p></header>' +
        '<div class="recipe-grid"><div class="recipe-main">' +
        '<figure class="hero-fig">' + img(r, '(min-width: 960px) 640px, 94vw', true) + '</figure>' +
        '<p class="lead">' + esc(r.summary) + '</p>' +
        '<p>This is a short summary. For the ingredients, the method, storage tips and answers to common questions, go to <a href="' + url + '">' + esc(linkText) + '</a>.</p>' + glance + '</div>' +
        '<aside class="recipe-side" aria-label="About this recipe"><div class="cta-box"><p class="cta-title">Get the full recipe</p>' +
        '<p>CraveCrumb has the complete recipe, written and tested by its author.</p>' +
        '<a class="button block" href="' + url + '">Read ' + esc(st) + ' on CraveCrumb</a></div>' +
        '<dl class="meta"><div><dt>Original publisher</dt><dd><a href="' + ORIGIN + '/">CraveCrumb</a></dd></div>' +
        '<div><dt>Filed on CraveCrumb under</dt><dd><a href="' + esc(S.sourceCategories[r.sourceCategory].url) + '">' + esc(r.sourceCategory) + '</a></dd></div>' +
        '<div><dt>Listed here in</dt><dd>' + cats.map(function (x) { return '<a href="category.html?c=' + x.slug + '">' + esc(x.short) + '</a>'; }).join(', ') + '</dd></div>' +
        (r.dietary.length ? '<div><dt>Dietary labels</dt><dd>' + r.dietary.map(function (x) { return esc(S.dietary[x].name); }).join(', ') + '<br><span class="small">' + esc(S.dietary[r.dietary[0]].note) + ' Check the original for details.</span></dd></div>' : '') +
        '</dl></aside></div>' +
        '<section class="more"><h2>More recipes like this</h2><ul class="grid" id="related"></ul>' +
        '<p class="more-link">' + (pc ? 'Browse all <a href="category.html?c=' + pc.slug + '">' + esc(pc.name.toLowerCase()) + '</a>, or discover more at the <a href="' + pc.sourceUrl + '">' + esc(pc.sourceAnchor) + '</a>.' : 'Browse <a href="recipes.html">all recipes</a>.') + '</p></section></article>';
      fillGrid($('related'), related);
    }
  }
})();
