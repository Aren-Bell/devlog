import { uid } from "../utils.js";
export const template = {
  id: "backend-template",
  title: "Backend Basic",
  description:
    "Dari dasar JavaScript sampai REST API pertamamu. Belajar bertahap, satu konsep setiap sesi.",
  steps: [
    [
      "JavaScript & Node.js",
      "Memahami variabel, operator, dan template literals.",
    ],
    [
      "Percabangan, Array & Object",
      "Mengolah kumpulan data dengan kondisi dan perulangan.",
    ],
    [
      "Function & Array Methods",
      "Menggunakan function, map, filter, dan reduce.",
    ],
    ["CRUD & Modularisasi", "Menambah, membaca, mengubah, dan menghapus data."],
    ["MongoDB", "Menyimpan dan mengolah dokumen dalam database."],
    ["HTTP & Express", "Membuat endpoint dan memahami request serta response."],
    [
      "Integrasi & Pengujian API",
      "Menghubungkan database dan menguji CRUD melalui Postman.",
    ],
  ].map(([title, goal]) => ({ id: uid(), title, goal, completed: false })),
};
