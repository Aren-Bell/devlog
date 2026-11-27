const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const loaded = new Set();
function bundle(file) {
  file = path.resolve(file);
  if (loaded.has(file)) return "";
  loaded.add(file);
  let code = fs.readFileSync(file, "utf8");
  const dependencies = [];
  code = code.replace(
    /^(?:import\s+[^;]+|export\s*\{[^}]+\}\s*)from\s+['"]([^'"]+)['"];?/gm,
    (_, relative) => {
      dependencies.push(bundle(path.resolve(path.dirname(file), relative)));
      return "";
    },
  );
  code = code
    .replace(/^export\s*\{[^}]+\};?/gm, "")
    .replace(/\bexport (?=(async function|function|const|let))/g, "");
  return dependencies.join("\n") + "\n" + code;
}
const source = bundle(path.join(__dirname, "../public/js/app.js"));
const listeners = {},
  elements = {},
  storage = new Map();
let fail = false,
  form = null;
function element() {
  return {
    innerHTML: "",
    textContent: "",
    classList: {
      add() {},
      remove() {},
      toggle() {},
      contains() {
        return false;
      },
    },
    focus() {},
    close() {},
    showModal() {},
  };
}
const context = {
  console,
  crypto: require("node:crypto").webcrypto,
  Intl,
  Date,
  Math,
  JSON,
  Number,
  String,
  Object,
  Array,
  Set,
  structuredClone,
  setTimeout() {},
  setInterval() {},
  location: { hash: "#dashboard" },
  window: { addEventListener() {} },
  document: {
    body: element(),
    querySelector(s) {
      if (s === "#note-form") return form;
      return (elements[s] ??= element());
    },
    querySelectorAll() {
      return [];
    },
    addEventListener(type, fn) {
      (listeners[type] ??= []).push(fn);
    },
  },
  localStorage: {
    getItem(k) {
      return storage.get(k) || null;
    },
    setItem(k, v) {
      if (fail) throw Error("quota");
      storage.set(k, v);
    },
    removeItem(k) {
      storage.delete(k);
    },
  },
  FormData: class {
    constructor(f) {
      this.f = f;
    }
    *[Symbol.iterator]() {
      yield* Object.entries(this.f.values);
    }
  },
  confirm() {
    return true;
  },
  prompt() {
    return null;
  },
};
vm.createContext(context);
vm.runInContext(source, context);
const run = (s) => vm.runInContext(s, context);
const values = {
  title: "Regression note",
  tagId: "",
  studyDate: run("day()"),
  hours: "0",
  minutes: "2",
  seconds: "0",
  content: "Test",
  understanding: "sudah_paham",
};
const submit = (id = "", finish = false) =>
  listeners.submit[0]({
    preventDefault() {},
    target: {
      id: "note-form",
      dataset: { id, finish: String(finish) },
      values,
    },
  });

fail = true;
submit();
submit();
assert.equal(
  run("db.notes.length"),
  0,
  "Failed retries must not add notes in memory",
);
run('db.session={id:"session",title:"Session",elapsed:120,status:"paused"}');
submit("", true);
assert.equal(
  run("db.session.id"),
  "session",
  "Failed finish must preserve session",
);
assert.equal(run("db.notes.length"), 0);
fail = false;
submit("", true);
assert.equal(run("db.session"), null);
assert.equal(
  run("db.notes.length"),
  1,
  "Successful retry creates exactly one note",
);

const id = run("db.notes[0].id");
form = {
  dataset: { id, finish: "false" },
  values: { ...values, title: "Edited title", content: "Recovered edit" },
};
run("autosave()");
assert.ok(storage.has("devlog-draft:" + id), "Edits need their own draft");
run("noteForm(db.notes[0].id)");
assert.ok(
  elements["#main"].innerHTML.includes("Recovered edit"),
  "Edit draft must be restored",
);
storage.set(
  "devlog-draft",
  JSON.stringify({ ...values, content: "Other new note" }),
);
submit(id);
assert.ok(
  storage.has("devlog-draft"),
  "Saving an edit must preserve unrelated new-note draft",
);
assert.ok(!storage.has("devlog-draft:" + id), "Only matching draft is removed");
storage.set("devlog-draft:" + id, '{"content":"Keep edit"}');
submit();
assert.ok(
  storage.has("devlog-draft:" + id),
  "Saving a new note must preserve edit drafts",
);
assert.ok(!storage.has("devlog-draft"));

run(
  `db.events=[{title:'Old',date:'2000-01-01',type:'deadline'},{title:'Next',date:day(),type:'deadline'}];db.paths=[{title:'Completed',deadline:day(),steps:[{completed:true}]},{title:'Pending',deadline:day(),steps:[{completed:false}]}]`,
);
assert.equal(run("upcomingDeadlines().length"), 2);
assert.equal(
  run('upcomingDeadlines().some(e=>e.title==="Old"||e.title==="Completed")'),
  false,
);
run("dashboard()");
assert.ok(elements["#main"].innerHTML.includes("Next"));
console.log(
  "PASS: failed-save rollback, finish retry, scoped edit/new drafts, draft recovery, upcoming deadlines.",
);
