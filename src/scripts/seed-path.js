import { LearningPath } from "../models/index.js";
const templateId = "000000000000000000000001";
export async function seedPath() {
  return LearningPath.findOneAndUpdate(
    { _id: templateId },
    {
      $setOnInsert: {
        title: "Backend Basic",
        description:
          "Dari JavaScript sampai REST API dengan Express dan MongoDB.",
        isTemplate: true,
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
          [
            "CRUD & Modularisasi",
            "Menambah, membaca, mengubah, dan menghapus data.",
          ],
          ["MongoDB", "Menyimpan dokumen dalam database."],
          ["HTTP & Express", "Membuat endpoint dan memahami request/response."],
          [
            "Integrasi & Pengujian API",
            "Menghubungkan database dan menguji CRUD melalui Postman.",
          ],
        ].map(([title, goal]) => ({ title, goal, completed: false })),
      },
    },
    { upsert: true, returnDocument: "after", runValidators: true },
  );
}
