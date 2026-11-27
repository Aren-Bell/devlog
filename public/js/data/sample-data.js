import { day } from "../utils.js";

export function sampleData(now = new Date()) {
  const id = (number) => "d00d000000000000" + number.toString(16).padStart(8, "0");
  const date = (offset) => day(new Date(now.getTime() + offset * 86400000));
  const created = (offset) => new Date(now.getTime() + offset * 86400000).toISOString();
  const subjects = [
    ["JavaScript", "Array dan object", "Function dan return", "Promise dan async/await", "Destructuring", "C++ [JS] dan karakter khusus", "Error handling"],
    ["Express", "Routing REST API", "Middleware validasi", "CRUD catatan", "Path dan query parameter", "HTTP status code", "Pengujian Postman"],
    ["MongoDB", "Schema Mongoose", "Relasi antar dokumen", "Index dan unique", "Transaksi MongoDB", "Filter dan sorting", "Koneksi MongoDB Atlas"],
  ];
  const tags = subjects.map(([name], index) => ({ id: id(index + 1), name: `Contoh: ${name}` }));
  const notes = subjects.flatMap(([subject, ...titles], group) => titles.map((title, index) => ({
    id: id(100 + group * 6 + index),
    title: `Contoh: ${title}`,
    tagId: index === 5 ? null : tags[group].id,
    studyDate: date(-(group * 6 + index)),
    durationSeconds: 900 + index * 600,
    content: `Data dummy ${subject}: latihan ${title.toLowerCase()}. Mencatat hasil percobaan, pertanyaan yang belum terjawab, dan langkah latihan berikutnya.`,
    understanding: ["belum_paham", "perlu_latihan", "sudah_paham"][index % 3],
    createdAt: created(-(group * 6 + index)),
    sample: true,
  })));
  const paths = subjects.map(([subject, ...titles], index) => {
    const pathId = id(200 + index), tagId = id(10 + index);
    tags.push({ id: tagId, name: `Contoh: Latihan ${subject}`, pathId });
    return {
      id: pathId, title: `Contoh: Latihan ${subject}`, tagId,
      description: `Path pribadi untuk memperdalam ${subject} melalui latihan dan proyek kecil.`,
      deadline: date(index === 0 ? -2 : 7 + index * 7),
      createdAt: created(-10 + index),
      steps: titles.slice(0, 4).map((title, step) => ({ id: id(300 + index * 10 + step), title, goal: `Menerapkan ${title.toLowerCase()} dalam latihan mandiri.`, completed: step < index })),
    };
  });
  const events = [
    ["Review JavaScript", -5, "schedule"], ["Kumpulkan latihan array", -3, "deadline"],
    ["Diskusi Promise dan async/await", -1, "schedule"], ["Latihan query parameter", 0, "schedule"],
    ["Selesaikan CRUD Express", 0, "deadline"], ["Uji API dengan Postman", 1, "schedule"],
    ["Review schema Mongoose", 2, "schedule"], ["Submit mini project MongoDB", 3, "deadline"],
    ["Belajar transaksi database", 5, "schedule"], ["Dokumentasikan REST API", 7, "deadline"],
    ["Simulasi presentasi backend", 10, "schedule"], ["Evaluasi target belajar", 35, "deadline"],
  ].map(([title, offset, type], index) => ({
    id: id(400 + index), title: `Contoh: ${title}`, date: date(offset), type,
    description: `Data dummy untuk mencoba pencarian, filter tanggal, dan ${type === "deadline" ? "tenggat" : "jadwal belajar"}.`,
    createdAt: created(-12 + index),
  }));
  return { tags, notes, paths, events };
}
