# FashionDrobe

A digital wardrobe and outfit studio that turns clothes and accessories you already own into complete, style-matched outfits.

## Features

- **Closet & Accessories**: Full category taxonomy (`Tops`, `Base layers`, `Bottoms`, `Outerwear`, `One-pieces`, `Footwear`, `Ethnic & occasion`) plus 12 accessory tabs with placement rules, search, color/season/style filters, laundry and favorite flags, and closet stats.
- **Photo Cutouts & Bulk Upload**: Supports single or bulk uploads (up to 20 photos) with client-side background removal, dominant color extraction, and one-screen tag confirmation.
- **4-Step Outfit Engine**: Filters out laundry/mismatched items, assembles candidate outfits (supporting 15-item closet minimum, single-item locks, and accessory density controls), scores them (`35%` style match, `25%` CIELAB color harmony, `15%` occasion fit, `10%` accessory fit, `10%` freshness, `5%` personal taste), and explains each look.
- **Looks, Inspire & Offline Support**: Saved outfits, 7-day wear calendar and streak tracking, `"I wore this"` logging, closet gap detection, and curated style references with official Pinterest links.
- **Responsive Studio UI**: Desktop sidebar + split-pane Create Studio (`>= 860px`), collapsing to a mobile bottom tab bar (`< 860px`), with Light (`Studio White`) and Dark (`Obsidian`) modes.

## Run Locally

```bash
python -m http.server 8123
```

Open `http://localhost:8123` in your browser.
