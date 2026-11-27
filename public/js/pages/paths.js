import {
  $,
  $$,
  esc,
  dateText,
  db,
  go,
  main,
  heading,
  button,
  empty,
} from "../shared.js";
import { template } from "../data/backend-path.js";
export function pathsPage() {
  main.innerHTML =
    heading(
      "Learning path",
      "Pilih arah belajarmu. Jalani dengan ritmemu.",
      button("＋ Buat path", "path-new", "primary"),
    ) +
    /* HTML */ `<h2>Path yang kamu jalani</h2>
      <div class="cards section-space">
        ${
          db.paths
            .map(
              (p) =>
                /* HTML */ `<section class="panel path-card">
                  <span class="tag">Path pribadi</span>
                  <h2>${esc(p.title)}</h2>
                  <p>${esc(p.description)}</p>
                  <progress
                    max="${p.steps.length}"
                    value="${p.steps.filter((s) => s.completed).length}"
                  ></progress>
                  <div class="meta">
                    ${p.steps.filter((s) => s.completed).length} dari
                    ${p.steps.length} langkah selesai
                  </div>
                  <div class="section-space">
                    ${button("Buka path", "path:" + p.id)}
                  </div>
                </section>`,
            )
            .join("") ||
          empty(
            "Belum mengikuti path. Mulai dari Backend Basic atau buat urutan belajarmu sendiri.",
          )
        }
      </div>
      <div class="section-head section-space">
        <h2>Jelajahi path</h2>
        <span class="count">1 path tersedia</span>
      </div>
      <section class="panel path-card">
        <span class="tag">Path bawaan</span>
        <h2>Backend Basic</h2>
        <p>${template.description}</p>
        <div class="section-head">
          <span class="meta">7 langkah · JavaScript, Express, MongoDB</span
          >${button(db.paths.some((p) => p.sourceTemplateId === template.id) ? "Buka path" : "Mulai belajar", "follow", "primary")}
        </div>
      </section>`;
}
export function pathDetail(id) {
  const p = db.paths.find((p) => p.id === id);
  if (!p) {
    go("paths");
    return;
  }
  main.innerHTML =
    heading(p.title, esc(p.description), button("Kembali", "paths")) +
    /* HTML */ `<section class="panel">
      <div class="section-head">
        <span class="meta"
          >${p.steps.filter((s) => s.completed).length}/${p.steps.length}
          langkah selesai
          ${p.deadline ? "· Tenggat " + dateText(p.deadline) : ""}</span
        >
        <div class="actions">
          ${button("Atur tenggat", "deadline:" + id)}${button("Hapus path", "delete-path:" + id, "quiet")}
        </div>
      </div>
      <progress
        max="${p.steps.length}"
        value="${p.steps.filter((s) => s.completed).length}"
      ></progress
      >${p.steps
        .map(
          (s, i) =>
            /* HTML */ `<div class="step">
              <input
                type="checkbox"
                aria-label="Tandai ${esc(s.title)} selesai"
                data-check="${p.id}:${s.id}"
                ${s.completed ? "checked" : ""}
              />
              <div>
                <h3>${i + 1}. ${esc(s.title)}</h3>
                <p>${esc(s.goal)}</p>
              </div>
              ${button("Mulai belajar", `step:${p.id}:${s.id}`)}
            </div>`,
        )
        .join("")}
      <p class="hint">
        Checklist diubah manual. Menyimpan catatan tidak otomatis menyelesaikan
        langkah.
      </p>
    </section>`;
}
export function pathForm() {
  main.innerHTML =
    heading(
      "Buat learning path",
      "Tentukan urutan dan apa yang ingin kamu capai.",
    ) +
    /* HTML */ `<form class="panel form-wrap" id="path-form">
      <label for="path-title">Nama path *</label
      ><input id="path-title" name="title" required maxlength="80" />
      <p class="hint">Nama path juga menjadi nama folder.</p>
      <label for="path-desc">Deskripsi</label
      ><textarea id="path-desc" name="description"></textarea
      ><label for="path-deadline">Tenggat opsional</label
      ><input id="path-deadline" name="deadline" type="date" />
      <div class="section-head section-space">
        <h2>Langkah belajar</h2>
        ${button("＋ Tambah langkah", "add-step")}
      </div>
      <div id="steps-builder"></div>
      <p class="error" id="form-error" role="alert"></p>
      <div class="form-actions">
        ${button("Batal", "paths")}<button type="submit" class="primary">
          Buat path
        </button>
      </div>
    </form>`;
  addStep();
}
export function addStep() {
  let i = $$("#steps-builder .step-builder").length + 1;
  $("#steps-builder").insertAdjacentHTML(
    "beforeend",
    /* HTML */ `<div class="step-builder">
      <label for="step-title-${i}">Langkah ${i} *</label
      ><input
        id="step-title-${i}"
        name="stepTitle"
        required
        maxlength="150"
        placeholder="Judul langkah"
      /><label for="step-goal-${i}">Target pemahaman *</label
      ><input
        id="step-goal-${i}"
        name="stepGoal"
        required
        maxlength="1000"
        placeholder="Apa yang ingin dipahami?"
      />
    </div>`,
  );
}
