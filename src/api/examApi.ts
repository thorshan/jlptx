"use client";
import { apiClient } from "./apiClient";
import type { Question } from "./questionApi";

export interface Section<Q = string> {
  _id: string;
  title: string;
  desc: string;
  duration: number;
  // Legacy fields (no longer used for JLPT IRT scoring)
  point?: number;
  minPassedMark?: number;
  questions: Q[];
  levelTag?: string;
  examTag?: string;
  tag?: string; // Legacy single tag
}

export interface Exam<Q = string> {
  _id: string;
  level: "N1" | "N2" | "N3" | "N4" | "N5";
  title: string;
  desc: string;
  category: string;
  // Legacy field (no longer used for JLPT IRT scoring)
  passingScore?: number;
  published?: boolean;
  sections: Section<Q>[];
}

export interface ExamForm {
  level: string;
  title: string;
  desc: string;
  category: string;
  passingScore?: number;
  published?: boolean;
  sections: Section[];
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

// We define a separate type for the data being sent to the server
export type ExamFormData = Omit<Exam, "_id">;

export const examApi = {
  getExams: <Q = string>(admin?: boolean) =>
    apiClient.get<ApiResponse<Exam<Q>[]>>(
      `/exams${admin ? "?admin=true" : ""}`,
    ),

  getExam: <Q = Question>(id: string) =>
    apiClient.get<ApiResponse<Exam<Q>>>(`/exams/${id}`),

  createExam: <Q = string>(data: ExamFormData) =>
    apiClient.post<ApiResponse<Exam<Q>>>("/exams", data),

  updateExam: <Q = string>(id: string, data: Partial<ExamFormData>) =>
    apiClient.put<ApiResponse<Exam<Q>>>(`/exams/${id}`, data),

  deleteExam: (id: string) =>
    apiClient.delete<ApiResponse<null>>(`/exams/${id}`),
};
