import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const DATA_FILE = resolve(import.meta.dirname, "src/data/candidates.json");
// Hand-picked descriptions, kept separate so regenerating candidates.json keeps them.
const DESCRIPTIONS_FILE = resolve(
  import.meta.dirname,
  "src/data/candidate-descriptions.json",
);
const MARKER = "<!-- candidates -->";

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
      <a class="candidate" href="${escapeHtml(candidate.profileUrl)}" target="_blank" rel="noopener">
        ${picture}
        <div><span class="candidate-name">${escapeHtml(candidate.name)}</span>${title}${descriptionHtml}</div>
      </a>
    </li>`;
}

// Districts alternate between the left and right side on large screens.
function renderDistrict(district, index, descriptions) {
  const side = index % 2 === 1 ? " ms-lg-auto" : "";
  return `
  <section class="row mb-4">
    <div class="col-lg-8${side}">
      <div class="card">
        <div class="card-body">
          <h3 class="card-title">${escapeHtml(district.name)}</h3>
          <h6 class="card-subtitle text-muted mb-3">Du kan sætte ${district.votes} krydser</h6>
          <ul class="list-unstyled row row-cols-1 row-cols-sm-2 g-3 mb-0">
            ${district.candidates
              .map((candidate) =>
                renderCandidate(candidate, descriptions[candidate.name]),
              )
              .join("")}
          </ul>
        </div>
      </div>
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
