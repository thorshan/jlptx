import mongoose from "mongoose";

const resultSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Exam",
      required: true,
    },
    level: {
      type: String,
      enum: ["N1", "N2", "N3", "N4", "N5"],
      required: true,
    },
    sectionDetails: [
      {
        sectionTitle: String,
        // IRT / JLPT scaled-score fields
        scaledScore: Number,
        maxScaledScore: Number,
        passMark: Number,
        rawCorrect: Number,
        rawTotal: Number,
        // Legacy point-based fields (backward compatibility)
        earnedPoints: Number,
        totalPoints: Number,
        gradeJLPT: { type: String, enum: ["A", "B", "C"] },
        passed: { type: Boolean, default: false },
      },
    ],

    // IRT / JLPT scaled-score totals
    totalScaledScore: { type: Number },
    totalMaxScaledScore: { type: Number, default: 180 },
    overallPassMark: { type: Number },

    // Legacy point-based totals (backward compatibility)
    totalEarnedPoints: { type: Number },
    totalPossiblePoints: { type: Number },

    status: {
      type: Boolean,
      default: false,
    },

    // Grades
    gradeJLPT: {
      type: String,
      enum: ["A", "B", "C"],
      description: "Overall JLPT grade",
    },
    grade: {
      type: String,
      enum: ["A1", "A2", "B1", "B2", "C1"],
      description: "Overall CEFR-style proficiency grade",
    },
  },
  { timestamps: true },
);

export default mongoose.model("Results", resultSchema);
