# /// script
# requires-python = ">=3.12"
# dependencies = ["pandas", "odfpy", "requests", "pillow"]
# ///
"""Builds src/data/candidates.json and public/candidates/*.webp from candidates.ods.

Only first-priority candidates are included, and only their public information
(name, title, picture, profile link) is exported; the spreadsheet's internal
notes are deliberately left out.
Pictures are re-encoded so that EXIF metadata such as GPS positions is dropped.

Usage: uv run scripts/import_candidates.py
"""

import html
import io
import json
import re
import unicodedata
from pathlib import Path

import pandas as pd
import requests
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SPREADSHEET = ROOT / "candidates.ods"
OUTPUT_JSON = ROOT / "src" / "data" / "candidates.json"
IMAGE_DIR = ROOT / "public" / "candidates"
# Pictures are shown at up to 96px; 192px keeps them sharp on high-density screens.
IMAGE_SIZE = 192

DISTRICT_SHEETS = [
    "Distrikt A",
    "Distrikt B (m. overlap)",
    "Distrikt C",
    "Distrikt D",
]
ALL_CANDIDATES_SHEET = "Alle kandidater"
# "Opstilling som vores første eller andenprioritet" in the district sheets.
PRIORITY_COLUMN = 4


def slugify(name: str) -> str:
    ascii_name = (
        name.lower()
        .replace("æ", "ae")
        .replace("ø", "oe")
        .replace("å", "aa")
    )
    ascii_name = unicodedata.normalize("NFKD", ascii_name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", ascii_name).strip("-")


def read_district(sheets: dict[str, pd.DataFrame], sheet_name: str) -> tuple[int, list[str]]:
    """Returns the number of votes per member and the first-priority candidate names for a district sheet."""
    sheet = sheets[sheet_name]
    title = str(sheet.iloc[0, 0])
    votes = int(re.search(r"(\d+)\s+KRYDSER", title).group(1))
    rows = sheet.iloc[2:].dropna(subset=[1])
    first_priority = rows[rows[PRIORITY_COLUMN] == 1]
    return votes, [str(name).strip() for name in first_priority[1]]


def find_image_url(profile_url: str) -> str | None:
    page = html.unescape(requests.get(profile_url, timeout=30).text)
    match = re.search(r'"item_type":"image","form_content":"(https://[^"]+)"', page)
    return match.group(1) if match else None


def save_picture(image_bytes: bytes, destination: Path) -> None:
    """Saves a square, metadata-free WebP version of the picture."""
    picture = ImageOps.exif_transpose(Image.open(io.BytesIO(image_bytes)))
    picture = ImageOps.fit(picture.convert("RGB"), (IMAGE_SIZE, IMAGE_SIZE))
    picture.save(destination, "WEBP", quality=85)


def main() -> None:
    sheets = pd.read_excel(SPREADSHEET, engine="odf", sheet_name=None, header=None)
    all_candidates = pd.read_excel(SPREADSHEET, engine="odf", sheet_name=ALL_CANDIDATES_SHEET)
    all_candidates["navn"] = all_candidates["navn"].str.strip()

    IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    for old_picture in IMAGE_DIR.glob("*.webp"):
        old_picture.unlink()
    districts = []
    for sheet_name in DISTRICT_SHEETS:
        votes, names = read_district(sheets, sheet_name)
        district_name = str(sheets[sheet_name].iloc[2, 0]).strip()
        candidates = []
        for name in names:
            matches = all_candidates[
                (all_candidates["navn"] == name)
                & (all_candidates["valgdistrikt"] == district_name)
            ]
            if len(matches) != 1:
                raise SystemExit(f"Expected one '{name}' in {district_name}, found {len(matches)}")
            row = matches.iloc[0]
            profile_url = row["url"]

            image = None
            image_url = find_image_url(profile_url)
            if image_url:
                image = f"/candidates/{slugify(name)}.webp"
                response = requests.get(image_url, timeout=30)
                response.raise_for_status()
                save_picture(response.content, IMAGE_DIR / f"{slugify(name)}.webp")
            else:
                print(f"No picture for {name}")

            candidates.append(
                {
                    "name": name,
                    "title": None if pd.isna(row["stilling"]) else str(row["stilling"]).strip(),
                    "image": image,
                    "profileUrl": profile_url,
                }
            )
        districts.append({"name": district_name, "votes": votes, "candidates": candidates})
        print(f"{district_name}: {len(candidates)} candidates, {votes} votes")

    OUTPUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_JSON.write_text(json.dumps(districts, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
