import { describe, expect, it } from "vitest";
import { z } from "zod";
import { cliJsonSchema } from "@/lib/ai/cli";
import { averageScore, DIMENSIONS, gradeSchema, ReviewGradeSchema } from "@/lib/rubric";

const sampleGrade = {
  overallLevel: "staff",
  summary: "Solid scoping and tradeoffs; light on migration.",
  dimensions: DIMENSIONS.design.map((name, i) => ({
    name,
    score: (i % 4) + 1,
    evidence: "Asked about tenancy before drawing anything.",
    improvement: "Quantify the blast radius.",
  })),
  strengths: ["Clear requirements"],
  gaps: ["No rollout plan"],
  nextPractice: ["Multi-region failover"],
};

describe("gradeSchema", () => {
  it("accepts a well-formed design grade", () => {
    expect(gradeSchema("design").parse(sampleGrade).dimensions).toHaveLength(6);
  });

  it("rejects an unknown level", () => {
    expect(() => gradeSchema("design").parse({ ...sampleGrade, overallLevel: "principal" })).toThrow();
  });

  it("rejects a score outside 1-4", () => {
    const bad = { ...sampleGrade, dimensions: [{ ...sampleGrade.dimensions[0], score: 5 }] };
    expect(() => gradeSchema("design").parse(bad)).toThrow();
  });

  it("rejects a dimension from another rubric", () => {
    const bad = { ...sampleGrade, dimensions: [{ ...sampleGrade.dimensions[0], name: "Influence" }] };
    expect(() => gradeSchema("design").parse(bad)).toThrow();
  });

  it("converts to a JSON schema for the CLI backend", () => {
    for (const kind of Object.keys(DIMENSIONS) as (keyof typeof DIMENSIONS)[]) {
      const json = z.toJSONSchema(gradeSchema(kind)) as { type: string; required: string[] };
      expect(json.type).toBe("object");
      expect(json.required).toContain("dimensions");
    }
    expect(z.toJSONSchema(ReviewGradeSchema)).toBeTruthy();
  });

  it("strips the $schema URI the Claude CLI's validator rejects", () => {
    const json = cliJsonSchema(gradeSchema("design"));
    expect(json.$schema).toBeUndefined();
    expect(json.type).toBe("object");
  });
});

describe("averageScore", () => {
  it("averages dimension scores", () => {
    expect(averageScore({ dimensions: [{ score: 2 }, { score: 4 }] })).toBe(3);
    expect(averageScore({ dimensions: [] })).toBe(0);
  });
});
