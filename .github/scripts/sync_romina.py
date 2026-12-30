"""Prepend newly listed Spotify episodes without replacing the local archive."""
from datetime import datetime
from pathlib import Path
import json
import re
import subprocess

CATALOG = Path("_data/romina_podcast.yml")
ID = r"[a-zA-Z0-9]{22}"


def get(url):
    return subprocess.check_output([
        "curl", "--fail", "--silent", "--show-error", "--location",
        "--proto", "=https", "--max-time", "30", "--retry", "2", url
    ]).decode()


def episode(show, key, html):
    match = re.search(r'<script[^>]*id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
    if not match:
        raise ValueError("Missing Spotify player data")
    item = json.loads(match[1])["props"]["pageProps"]["state"]["data"]["entity"]
    if (item["type"] != "episode" or item["id"] != key
            or item["relatedEntityUri"] != "spotify:show:" + show):
        raise ValueError("Unexpected episode or show")
    title = " ".join(item["title"].split())
    art = max(item["visualIdentity"]["image"], key=lambda x: x["maxWidth"])["url"]
    if not title or not re.fullmatch(r"https://(?:[a-z0-9-]+\.)*spotifycdn\.com/image/[A-Za-z0-9]+", art):
        raise ValueError("Invalid title or artwork")
    date = datetime.fromisoformat(item["releaseDate"]["isoString"].replace("Z", "+00:00"))
    minutes, seconds = divmod(round(item["duration"] / 1000), 60)
    meta = f"{date:%b %d, %Y} · {minutes}:{seconds:02d}"
    return (f'  - id: "{key}"\n    title: {json.dumps(title, ensure_ascii=False)}\n'
            f'    art: "{art}"\n    meta: "{meta}"\n')


def sync(text, fetch=get):
    show = re.search(rf'^show_id: "({ID})"$', text, re.M)[1]
    header, marker, archive = text.partition("episodes:\n")
    existing = re.findall(rf'^  - id: "({ID})"$', archive, re.M)
    if not marker or not existing or len(existing) != len(set(existing)):
        raise ValueError("Check the local episode list")
    html = fetch("https://open.spotify.com/show/" + show)
    # The public page lists recent episodes only. Never prune older cards.
    listing = html.partition("Load more episodes")[0]
    recent = list(dict.fromkeys(re.findall(rf'href="/episode/({ID})"', listing)))
    if not set(recent).intersection(existing):
        raise ValueError("Spotify listing unavailable or no overlap with the archive")
    new = [key for key in recent if key not in existing]
    entries = [episode(show, key, fetch("https://open.spotify.com/embed/episode/" + key))
               for key in new]
    print(f"{len(existing)} archived, {len(new)} new")
    return header + marker + "".join(entries) + archive


if __name__ == "__main__":
    original = CATALOG.read_text()
    updated = sync(original)
    if updated != original:
        CATALOG.write_text(updated)
