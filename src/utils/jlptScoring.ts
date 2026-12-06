export type JLPTLevel = "N1" | "N2" | "N3" | "N4" | "N5";

export interface JLPTSectionConfig {
  key: "language_knowledge_reading" | "reading" | "listening" | "language_knowledge";
  label: string;
  maxScaled: number;
  passMark: number;
}

export interface JLPTLevelConfig {
  totalMax: number;
  overallPass: number;
  sections: JLPTSectionConfig[];
}

// Official JLPT scaled-score structure.
// N4/N5: Language Knowledge (V/G/Reading) 0-120 + Listening 0-60 = 180
// N1/N2/N3: Language Knowledge (V/G) 0-60 + Reading 0-60 + Listening 0-60 = 180
export const JLPT_CONFIG: Record<JLPTLevel, JLPTLevelConfig> = {
  N5: {
    totalMax: 180,
    overallPass: 80,
    sections: [
      { key: "language_knowledge_reading", label: "Language Knowledge / Reading", maxScaled: 120, passMark: 38 },
      { key: "listening", label: "Listening", maxScaled: 60, passMark: 19 },
    ],
  },
  N4: {
    totalMax: 180,
    overallPass: 90,
    sections: [
      { key: "language_knowledge_reading", label: "Language Knowledge / Reading", maxScaled: 120, passMark: 38 },
      { key: "listening", label: "Listening", maxScaled: 60, passMark: 19 },
    ],
  },
  N3: {
    totalMax: 180,
    overallPass: 95,
    sections: [
      { key: "language_knowledge", label: "Language Knowledge (Vocabulary/Grammar)", maxScaled: 60, passMark: 19 },
      { key: "reading", label: "Reading", maxScaled: 60, passMark: 19 },
      { key: "listening", label: "Listening", maxScaled: 60, passMark: 19 },
    ],
  },
  N2: {
    totalMax: 180,
    overallPass: 90,
    sections: [
      { key: "language_knowledge", label: "Language Knowledge (Vocabulary/Grammar)", maxScaled: 60, passMark: 19 },
      { key: "reading", label: "Reading", maxScaled: 60, passMark: 19 },
      { key: "listening", label: "Listening", maxScaled: 60, passMark: 19 },
    ],
  },
  N1: {
    totalMax: 180,
    overallPass: 100,
    sections: [
      { key: "language_knowledge", label: "Language Knowledge (Vocabulary/Grammar)", maxScaled: 60, passMark: 19 },
      { key: "reading", label: "Reading", maxScaled: 60, passMark: 19 },
      { key: "listening", label: "Listening", maxScaled: 60, passMark: 19 },
    ],
  },
};

export function isListeningSection(title: string): boolean {
  const t = (title || "").toLowerCase();
  return t.includes("listen") || t.includes("聴解") || t.includes("ちょうかい");
}

export function isReadingSection(title: string): boolean {
  const t = (title || "").toLowerCase();
  return t.includes("reading") || t.includes("読解") || t.includes("どっかい");
}

export function isLanguageKnowledgeSection(title: string): boolean {
  const t = (title || "").toLowerCase();
  return (
    t.includes("language") ||
    t.includes("vocab") ||
    t.includes("grammar") ||
    t.includes("言語") ||
    t.includes("文字") ||
    t.includes("語彙") ||
    t.includes("文法") ||
    t.includes("moji") ||
    t.includes("goi")
  );
}

export interface RawSectionInput {
  sectionTitle: string;
  correct: number;
  total: number;
}

export interface ScaledSectionResult {
  sectionTitle: string;
  rawCorrect: number;
  rawTotal: number;
  scaledScore: number;
  maxScaledScore: number;
  passMark: number;
  passed: boolean;
  sectionKey: JLPTSectionConfig["key"];
}

/**
 * Rasch (1PL) ability estimate mapped to a JLPT scaled-score range.
 * Simplified IRT-style scaling: real JLPT uses calibrated/equated item parameters.
 */
export function raschScaledScore(correct: number, total: number, maxScaled: number): number {
  if (total <= 0) return 0;
  const r = Math.max(0, Math.min(correct, total));

  // Edge cases: keep within range but avoid infinite logit.
  if (r === 0) return 0;
  if (r === total) return maxScaled;

  // Rasch ability estimate (logit) with 0.5 smoothing for stability.
  const theta = Math.log((r + 0.5) / (total - r + 0.5));

  // Map theta to [0,1] via logistic curve.
  const normalized = 1 / (1 + Math.exp(-theta));

  // Scale to JLPT range and round to integer (JLPT reports integer scaled scores).
  const scaled = Math.round(normalized * maxScaled);

  // Clamp so non-perfect/non-zero scores stay inside (1 .. max-1).
  return Math.max(1, Math.min(maxScaled - 1, scaled));
}

function pickSectionConfig(level: JLPTLevel, sectionTitle: string, used: Set<number>): JLPTSectionConfig {
  const configs = JLPT_CONFIG[level].sections;
  const listening = isListeningSection(sectionTitle);
  const reading = isReadingSection(sectionTitle);
  const lang = isLanguageKnowledgeSection(sectionTitle);

  const findIndex = (predicate: (c: JLPTSectionConfig) => boolean) =>
    configs.findIndex((c, i) => !used.has(i) && predicate(c));

  let idx = -1;
  if (listening) {
    idx = findIndex((c) => c.key === "listening");
  } else if (level === "N4" || level === "N5") {
    idx = findIndex((c) => c.key === "language_knowledge_reading");
  } else {
    // N1-N3: prefer reading/lang split when titles indicate it
    if (reading && !lang) {
      idx = findIndex((c) => c.key === "reading");
    } else if (lang && !reading) {
      idx = findIndex((c) => c.key === "language_knowledge");
    } else {
      // Combined or ambiguous: take next non-listening slot
      idx = findIndex((c) => c.key !== "listening");
    }
  }

  if (idx === -1) idx = configs.findIndex((_, i) => !used.has(i));
  if (idx === -1) idx = 0;
  used.add(idx);
  return configs[idx];
}

export function scoreExamIRT(level: JLPTLevel, sections: RawSectionInput[]) {
  const config = JLPT_CONFIG[level];
  const used = new Set<number>();

  const sectionResults: ScaledSectionResult[] = sections.map((s) => {
    const secConfig = pickSectionConfig(level, s.sectionTitle, used);
    const scaledScore = raschScaledScore(s.correct, s.total, secConfig.maxScaled);
    return {
      sectionTitle: s.sectionTitle,
      rawCorrect: s.correct,
      rawTotal: s.total,
      scaledScore,
      maxScaledScore: secConfig.maxScaled,
      passMark: secConfig.passMark,
      passed: scaledScore >= secConfig.passMark,
      sectionKey: secConfig.key,
    };
  });

  const totalScaledScore = sectionResults.reduce((sum, s) => sum + s.scaledScore, 0);
  const allSectionsPassed = sectionResults.every((s) => s.passed);
  const passed = totalScaledScore >= config.overallPass && allSectionsPassed;

  return {
    level,
    sectionResults,
    totalScaledScore,
    totalMaxScaledScore: config.totalMax,
    overallPassMark: config.overallPass,
    passed,
  };
}
