import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const DATA_FILE = resolve(import.meta.dirname, "src/data/candidates.json");
// Hand-picked descriptions, kept separate so regenerating candidates.json keeps them.
const DESCRIPTIONS_FILE = resolve(
  import.meta.dirname,
  "src/data/candidate-descriptions.json",
);
const MARKER = "<!-- candidates -->";
// "box-arrow-up-right" from Bootstrap Icons: shows that a link opens a new window.
const EXTERNAL_LINK_ICON = `<svg class="external-link-icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M8.636 3.5a.5.5 0 0 0-.5-.5H1.5A1.5 1.5 0 0 0 0 4.5v10A1.5 1.5 0 0 0 1.5 16h10a1.5 1.5 0 0 0 1.5-1.5V7.864a.5.5 0 0 0-1 0V14.5a.5.5 0 0 1-.5.5h-10a.5.5 0 0 1-.5-.5v-10a.5.5 0 0 1 .5-.5h6.636a.5.5 0 0 0 .5-.5"/><path fill-rule="evenodd" d="M16 .5a.5.5 0 0 0-.5-.5h-5a.5.5 0 0 0 0 1h3.793L6.146 9.146a.5.5 0 1 0 .708.708L15 1.707V5.5a.5.5 0 0 0 1 0z"/></svg>`;

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

function renderCandidate(candidate, description) {
  const picture = candidate.image
    ? `<img class="candidate-picture" src="${escapeHtml(candidate.image)}" alt="" width="64" height="64" loading="lazy" />`
    : `<span class="candidate-picture"></span>`;
  const title = candidate.title
    ? `<small class="d-block text-muted">${escapeHtml(candidate.title)}</small>`
    : "";
  const descriptionHtml = description
    ? `<p class="candidate-description">${escapeHtml(description)}</p>`
    : "";
  return `
    <li class="col">
      <div class="candidate">
        <div class="candidate-text">
          <h4 class="candidate-name">
            <a href="${escapeHtml(candidate.profileUrl)}" target="_blank" rel="noopener">${escapeHtml(candidate.name)}${EXTERNAL_LINK_ICON}<span class="visually-hidden"> (åbner kandidatens profil i et nyt vindue)</span></a>
          </h4>
          ${title}${descriptionHtml}
        </div>
        ${picture}
      </div>
    </li>`;
}

// Each district is a full-width band; every other district has a slightly
// different background.
// Large screens show two candidates per row.
function renderDistrict(district, index, descriptions) {
  const variant = index % 2 === 1 ? "district--alternate" : "";
  return `
  <section class="district ${variant} py-5">
    <div class="container">
      <h3 class="district-title">${escapeHtml(district.name)}</h3>
      <h6 class="district-title text-muted mb-4">Du kan sætte ${district.votes} krydser</h6>
      <ul class="list-unstyled row row-cols-1 row-cols-lg-2 g-4 mb-0">
        ${district.candidates
          .map((candidate) =>
            renderCandidate(candidate, descriptions[candidate.name]),
          )
          .join("")}
      </ul>
    </div>
  </section>`;
}

// Renders the candidate lists from src/data/candidates.json and
// src/data/candidate-descriptions.json into index.html.
export default function candidatesPlugin() {
  return {
    name: "candidates",
    transformIndexHtml(html) {
      if (!html.includes(MARKER)) return html;
      const districts = readJson(DATA_FILE);
      const descriptions = readJson(DESCRIPTIONS_FILE);
      for (const district of districts) {
        for (const candidate of district.candidates) {
          if (!descriptions[candidate.name]) {
            console.warn(`No description for ${candidate.name}`);
          }
        }
      }
      return html.replace(
        MARKER,
        districts
          .map((district, index) =>
            renderDistrict(district, index, descriptions),
          )
          .join(""),
      );
    },
    handleHotUpdate({ file, server }) {
      if (file === DATA_FILE || file === DESCRIPTIONS_FILE) {
        server.ws.send({ type: "full-reload" });
      }
    },
  };
}
