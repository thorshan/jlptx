"use client";
import { apiClient } from "./apiClient";

export interface Section {
  _id: string;
  title: string;
  desc: string;
  duration: number;
  questions: string[];
  // Legacy fields (no longer used for JLPT IRT scoring)
  point?: number;
  minPassedMark?: number;
  levelTag?: string;
  examTag?: string;
  tag?: string; // Legacy single tag
}

export const getSectionTags = (
  section: Pick<Section, "levelTag" | "examTag" | "tag">,
): string[] =>
  Array.from(
    new Set(
      [section.levelTag, section.examTag, section.tag].filter(
        (tag): tag is string => !!tag,
      ),
    ),
  );

export const sectionApi = {
  getSections: (admin?: boolean) =>
    apiClient.get<{ data: Section[] }>(
      `/sections${admin ? "?admin=true" : ""}`,
    ),
  createSection: (data: Omit<Section, "_id">) =>
    apiClient.post<{ data: Section }>("/sections", data),
  updateSection: (id: string, data: Partial<Section>) =>
    apiClient.put<{ data: Section }>(`/sections/${id}`, data),
  deleteSection: (id: string) => apiClient.delete(`/sections/${id}`),
};
