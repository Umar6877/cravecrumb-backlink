# CraveCrumb Recipe Finder (simple version)

Plain HTML, CSS and one JavaScript file. No Node, no build step, no GitHub Actions.

## Files

- `index.html`, `recipes.html`, `category.html`, `recipe.html`, `about.html`, `contact.html`, `404.html` are the pages.
- `css/style.css` is all the styling.
- `js/app.js` fills the pages from the data file.
- `data/recipes.js` is **all the content**. Edit this file to add or change recipes and categories.

## Add a recipe

Open `data/recipes.js` and add an entry at the top of `recipes`:

    { "slug": "homemade-oatcakes", "title": "Homemade Oatcakes (Oat Crackers)",
      "summary": "Your own short summary.", "sourceCategory": "Appetizers",
      "image": "https://pub-eca103ee83ac404a9eba19003e9cd753.r2.dev/Recipe%20Images/Golden%20Oat%20Crackers%20with%20Seeds.png",
      "published": "2026-12-13", "updated": "",
      "categories": ["healthy-snacks"], "dietary": ["vegetarian"] },

`slug` is the end of the CraveCrumb URL. `sourceCategory` and `categories` must match names and slugs already in the file.
An optional `"details"` object (see the oatcakes entry) adds times, ingredients and nutrition.

## Test on your computer

Double-click `index.html`. Photos load from cravecrumb.blog, so you need internet.

## Deploy on GitHub Pages

1. Create a public repository on GitHub, for example `cravecrumb-recipes`.
2. Upload every file in this folder (keep the folders), or use git:
   `git init -b main && git add . && git commit -m "Site" && git remote add origin https://github.com/YOUR-USERNAME/cravecrumb-recipes.git && git push -u origin main`
3. Settings, Pages, Source: **Deploy from a branch**, Branch: **main**, folder **/ (root)**, Save.
4. After a minute the site is live at `https://YOUR-USERNAME.github.io/cravecrumb-recipes/`.

All links are relative, so it works at any address.

## Trade-off

Recipe, category and search pages are built in the browser from `data/recipes.js`. That keeps the site simple, but each
recipe has no page of its own for search engines. The earlier version (`cravecrumb-recipes.zip`) pre-builds a separate HTML
page, sitemap and structured data per recipe, which is better for SEO but needs Node to rebuild.
