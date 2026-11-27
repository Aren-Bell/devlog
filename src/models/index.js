import mongoose from "mongoose";
const { Schema } = mongoose;
const ref = { type: Schema.Types.ObjectId, default: null };
const options = {
  timestamps: true,
  strict: "throw",
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform(doc, ret) {
      delete ret.__v;
    },
  },
};
const title = (max = 150) => ({
  type: String,
  trim: true,
  required: true,
  maxlength: max,
});
const integer = {
  validator: Number.isSafeInteger,
  message: "Harus bilangan bulat.",
};
const statuses = ["belum_paham", "perlu_latihan", "sudah_paham"];
const tagSchema = new Schema(
  {
    name: title(80),
    nameKey: { type: String, required: true, unique: true },
    pathId: ref,
  },
  options,
);
const stepSchema = new Schema(
  {
    title: title(),
    goal: title(1000),
    completed: { type: Boolean, default: false },
  },
  options,
);
const pathSchema = new Schema(
  {
    title: title(80),
    description: { type: String, default: "", maxlength: 2000 },
    isTemplate: { type: Boolean, default: false },
    sourceTemplateId: ref,
    tagId: ref,
    deadline: { type: String, default: null },
    hasStarted: { type: Boolean, default: false },
    steps: { type: [stepSchema], validate: (v) => v.length > 0 },
  },
  options,
);
pathSchema.index(
  { sourceTemplateId: 1 },
  {
    unique: true,
    partialFilterExpression: { sourceTemplateId: { $type: "objectId" } },
  },
);
const noteSchema = new Schema(
  {
    title: title(),
    tagId: ref,
    studyDate: { type: String, required: true },
    durationSeconds: {
      type: Number,
      required: true,
      min: 1,
      validate: integer,
    },
    content: { type: String, default: "", maxlength: 20000 },
    understanding: { type: String, enum: statuses, required: true },
    pathId: ref,
    stepId: ref,
    sessionId: ref,
  },
  options,
);
noteSchema.index(
  { sessionId: 1 },
  {
    unique: true,
    partialFilterExpression: { sessionId: { $type: "objectId" } },
  },
);
const eventSchema = new Schema(
  {
    title: title(),
    date: { type: String, required: true },
    type: { type: String, enum: ["schedule", "deadline"], required: true },
    description: { type: String, default: "", maxlength: 2000 },
  },
  options,
);
const sessionSchema = new Schema(
  {
    title: title(),
    tagId: ref,
    pathId: ref,
    stepId: ref,
    goal: { type: String, default: "" },
    studyDate: { type: String, required: true },
    status: {
      type: String,
      enum: ["running", "paused", "finished"],
      default: "running",
    },
    activeKey: { type: String },
    elapsedSeconds: { type: Number, default: 0 },
    runningSince: Date,
    lastHeartbeatAt: Date,
    noteId: ref,
  },
  options,
);
sessionSchema.index(
  { activeKey: 1 },
  { unique: true, partialFilterExpression: { activeKey: { $type: "string" } } },
);
export const Tag = mongoose.model("Tag", tagSchema);
export const LearningPath = mongoose.model("LearningPath", pathSchema, "paths");
export const Note = mongoose.model("Note", noteSchema);
export const CalendarEvent = mongoose.model(
  "CalendarEvent",
  eventSchema,
  "events",
);
export const StudySession = mongoose.model(
  "StudySession",
  sessionSchema,
  "sessions",
);
export const models = [Tag, LearningPath, Note, CalendarEvent, StudySession];
