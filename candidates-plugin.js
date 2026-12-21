import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const DATA_FILE = resolve(import.meta.dirname, "src/data/candidates.json");
const MARKER = "<!-- candidates -->";

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderCandidate(candidate) {
  const picture = candidate.image
    ? `<img class="candidate-picture" src="${escapeHtml(candidate.image)}" alt="" width="64" height="64" loading="lazy" />`
    : `<span class="candidate-picture"></span>`;
  const title = candidate.title
    ? `<small class="d-block text-muted">${escapeHtml(candidate.title)}</small>`
    : "";
  return `
    <li class="col">
      <a class="candidate" href="${escapeHtml(candidate.profileUrl)}" target="_blank" rel="noopener">
        ${picture}
        <span><span class="candidate-name">${escapeHtml(candidate.name)}</span>${title}</span>
      </a>
    </li>`;
}

// Districts alternate between the left and right side on large screens.
function renderDistrict(district, index) {
  const side = index % 2 === 1 ? " ms-lg-auto" : "";
  return `
  <section class="row mb-4">
    <div class="col-lg-8${side}">
      <div class="card">
        <div class="card-body">
          <h3 class="card-title">${escapeHtml(district.name)}</h3>
          <h6 class="card-subtitle text-muted mb-3">Du kan sætte ${district.votes} krydser</h6>
          <ul class="list-unstyled row row-cols-1 row-cols-sm-2 g-3 mb-0">
            ${district.candidates.map(renderCandidate).join("")}
          </ul>
        </div>
      </div>
    </div>
  </section>`;
}

// Renders the candidate lists from src/data/candidates.json into index.html.
export default function candidatesPlugin() {
  return {
    name: "candidates",
    transformIndexHtml(html) {
      if (!html.includes(MARKER)) return html;
      const districts = JSON.parse(readFileSync(DATA_FILE, "utf8"));
      return html.replace(MARKER, districts.map(renderDistrict).join(""));
    },
    handleHotUpdate({ file, server }) {
      if (file === DATA_FILE) server.ws.send({ type: "full-reload" });
    },
  };
}
