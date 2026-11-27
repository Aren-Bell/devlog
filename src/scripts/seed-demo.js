import mongoose from "mongoose";
import { connectDatabase } from "../config/database.js";
import { Tag, Note, LearningPath, CalendarEvent, models } from "../models/index.js";
import { sampleData } from "../../public/js/data/sample-data.js";

try {
  await connectDatabase();
  await Promise.all(models.map((model) => model.init()));
  const data = sampleData();
  const counts = {};
  await mongoose.connection.transaction(async (session) => {
    for (const [key, Model] of [["tags", Tag], ["paths", LearningPath], ["notes", Note], ["events", CalendarEvent]]) {
      counts[key] = 0;
      for (const record of data[key]) {
        const { id, sample, ...fields } = record;
        if (key === "tags") fields.nameKey = fields.name.toLocaleLowerCase("id");
        if (key === "paths") fields.steps = fields.steps.map(({ id, ...step }) => ({ _id: id, ...step }));
        const document = new Model({ _id: id, ...fields });
        await document.validate();
        const result = await Model.updateOne({ _id: id }, { $setOnInsert: document.toObject() }, { upsert: true, session, timestamps: false });
        counts[key] += result.upsertedCount;
      }
    }
  });
  console.log("Data dummy ditambahkan:", JSON.stringify(counts));
  console.log("Data yang sudah ada dipertahankan; menjalankan ulang tidak menggandakan data dummy.");
} catch (error) {
  console.error("Seed dummy gagal:", error.name, error.code || "");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
