import mongoose from "mongoose";

const LEVEL_TAGS = ["N5", "N4", "N3", "N2", "N1"];
const EXAM_TYPE_TAGS = ["JLPT Old Questions", "Level Test", "Custom Test"];

const sectionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    desc: { type: String },
    questions: [{ type: mongoose.Schema.Types.ObjectId, ref: "Question" }],
    point: { type: Number, default: 1 },
    minPassedMark: { type: Number, default: 38 },
    duration: { type: Number, default: 30 },
    levelTag: { type: String, enum: LEVEL_TAGS },
    examTag: { type: String, enum: EXAM_TYPE_TAGS },
    tag: { type: String }, // Legacy single tag
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

export default mongoose.model("Section", sectionSchema);
