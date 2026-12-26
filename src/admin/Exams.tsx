"use client";
import { useState, useEffect, useCallback, useMemo, type FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlusCircle,
  Edit3,
  Save,
  XCircle,
  Trash2,
  Clock,
  GraduationCap,
  AlertTriangle,
  Database,
  CheckCircle2,
  GripVertical,
  Maximize2,
  Minimize2,
  Search,
  X,
  FileSpreadsheet,
} from "lucide-react";

import axios from "axios";
import { examApi, type Exam, type Section } from "../api/examApi";
import { questionApi, type Question } from "../api/questionApi";
import { sectionApi, getSectionTags } from "../api/sectionApi";
import { LoadingScreen } from "../components/LoadingScreen";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

const SortableSectionItem = ({
  section,
  onRemove,
}: {
  section: Section;
  onRemove: (id: string) => void;
}) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: section._id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 p-3 bg-white/5 border border-white/5 rounded-xl group hover:border-sky-500/30 transition-all mb-2"
    >
      <button type="button" {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-slate-500 hover:text-sky-500 shrink-0">
        <GripVertical size={16} />
      </button>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold text-slate-200 truncate">{section.title}</p>
        <div className="flex gap-2 text-[8px] font-black mt-1">
          <span className="text-slate-500 uppercase">{section.questions.length} Questions</span>
          <span className="text-sky-500/50">/</span>
          <span className="text-slate-500 uppercase">{section.duration} Mins</span>
        </div>
      </div>
      <button type="button" onClick={() => onRemove(section._id)} className="p-1.5 text-slate-500 hover:text-red-500 transition-colors">
        <XCircle size={14} />
      </button>
    </div>
  );
};

interface ExamForm {
  level: "N1" | "N2" | "N3" | "N4" | "N5" | "";
  title: string;
  desc: string;
  category: string;
  sections: string[];
  published: boolean;
}

interface ValidationError {
  message: string;
  errors: Record<string, string[]>;
}

const emptyForm = (): ExamForm => ({
  level: "",
  title: "",
  desc: "",
  category: "",
  sections: [],
  published: true,
});

const getQuestionId = (question: unknown): string =>
  typeof question === "string" ? question : ((question as { _id?: string })?._id ?? "");

const toCsvCell = (value: string | number) =>
  `"${String(value).replace(/"/g, '""')}"`;

const Exams = () => {
  const [exams, setExams] = useState<Exam[]>([]);
  const [availableSections, setAvailableSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isEnlarged, setIsEnlarged] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const [filterTag, setFilterTag] = useState<string>("All");
  const [form, setForm] = useState<ExamForm>(emptyForm());

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setForm((prev) => {
        const oldIndex = prev.sections.indexOf(active.id as string);
        const newIndex = prev.sections.indexOf(over.id as string);
        return { ...prev, sections: arrayMove(prev.sections, oldIndex, newIndex) };
      });
    }
  };

  const handleApiError = (error: unknown) => {
    if (axios.isAxiosError<ValidationError>(error)) {
      console.error("API Error:", error.response?.data || error.message);
    } else {
      console.error(error);
    }
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [examRes, sectionRes] = await Promise.all([
        examApi.getExams(true),
        sectionApi.getSections(true),
      ]);
      setExams(examRes.data?.data || []);
      setAvailableSections(sectionRes.data?.data || []);
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredSections = useMemo(() => {
    if (filterTag === "All" || !filterTag) return availableSections;
    const query = filterTag.toLowerCase();
    return availableSections.filter((s) =>
      getSectionTags(s).some((tag) => tag.toLowerCase().includes(query)),
    );
  }, [availableSections, filterTag]);

  const resetForm = () => {
    setForm(emptyForm());
    setEditingId(null);
    setIsFormOpen(false);
    setIsEnlarged(false);
    setFilterTag("All");
  };

  const openCreate = () => {
    setForm(emptyForm());
    setEditingId(null);
    setFilterTag("All");
    setIsFormOpen(true);
  };

  const handleEdit = (exam: Exam) => {
    setEditingId(exam._id);
    const sectionIds = exam.sections.map((s: string | Section) => (typeof s === "string" ? s : s._id));
    setForm({
      level: exam.level,
      title: exam.title,
      desc: exam.desc || "",
      category: exam.category,
      sections: sectionIds,
      published: exam.published ?? true,
    });
    setFilterTag("All");
    setIsFormOpen(true);
  };

  const toggleSectionSelection = (sectionId: string) => {
    setForm((prev) => ({
      ...prev,
      sections: prev.sections.includes(sectionId)
        ? prev.sections.filter((id) => id !== sectionId)
        : [...prev.sections, sectionId],
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    try {
      const selectedSectionObjects = form.sections
        .map((id) => availableSections.find((s) => s._id === id))
        .filter((s): s is Section => !!s);

      const dataToSend = {
        ...form,
        level: form.level as "N1" | "N2" | "N3" | "N4" | "N5",
        sections: selectedSectionObjects,
      };

      if (editingId) {
        const res = await examApi.updateExam(editingId, dataToSend);
        setExams((prev) => prev.map((ex) => (ex._id === editingId ? res.data.data : ex)));
      } else {
        const res = await examApi.createExam(dataToSend);
        setExams((prev) => [...prev, res.data.data]);
      }
      resetForm();
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportAnswers = async () => {
    if (form.sections.length === 0) return;
    setIsExporting(true);
    try {
      const questionsRes = await questionApi.getQuestions(true);
      const questionsById = new Map<string, Question>(
        (questionsRes.data?.data ?? []).map((q) => [q._id, q]),
      );

      const header = [
        "Exam",
        "Level",
        "Section No.",
        "Section",
        "Question No.",
        "Question",
        "Correct Option",
        "Correct Answer",
      ]
        .map(toCsvCell)
        .join(",");

      const rows: string[] = [];
      let questionNo = 0;

      form.sections.forEach((sectionId, sectionIdx) => {
        const section = availableSections.find((s) => s._id === sectionId);
        if (!section) return;

        section.questions.forEach((questionRef) => {
          const question = questionsById.get(getQuestionId(questionRef));
          if (!question) return;

          questionNo += 1;
          rows.push(
            [
              form.title || "Untitled Exam",
              form.level,
              sectionIdx + 1,
              section.title,
              questionNo,
              question.text,
              question.correctOptionIndex + 1,
              question.options[question.correctOptionIndex] ?? "",
            ]
              .map(toCsvCell)
              .join(","),
          );
        });
      });

      if (rows.length === 0) return;

      const csv = [header, ...rows].join("\r\n");
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${(form.title || "exam").replace(/[\\/:*?"<>|]/g, "_")}_correct_answers.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 0);
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsExporting(false);
    }
  };

  const openDeleteModal = (id: string) => {
    setItemToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    setIsProcessing(true);
    try {
      await examApi.deleteExam(itemToDelete);
      setExams((prev) => prev.filter((ex) => ex._id !== itemToDelete));
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsDeleteModalOpen(false);
      setItemToDelete(null);
      setIsProcessing(false);
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="bg-transparent text-white flex flex-col font-sans overflow-hidden text-[13px]">
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-5%] w-[50%] h-[50%] bg-sky-500/5 blur-[120px] rounded-full" />
      </div>

      <main className="relative z-10 p-6 md:p-12 max-w-6xl mx-auto w-full flex flex-col">
        <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-4xl font-black tracking-tighter italic flex items-center gap-4 text-white uppercase">
              <GraduationCap className="text-sky-500" size={32} />
              Exams
            </h1>
            <p className="text-slate-500 text-xs font-black uppercase tracking-[0.3em] mt-2">Exam Management</p>
          </motion.div>
          <button onClick={openCreate} className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-sky-500 text-slate-950 font-black uppercase tracking-widest text-[10px] hover:bg-sky-400 transition-all shadow-lg shadow-sky-500/20">
            <PlusCircle size={16} /> New Exam
          </button>
        </header>

        <section className="w-full">
          <div className="shrink-0 mb-8 flex justify-between items-end px-2">
            <div>
              <h2 className="text-xl font-black italic uppercase">Exam Entries</h2>
              <p className="text-[10px] font-black text-sky-500 uppercase tracking-widest">Active Exams: {exams.length}</p>
            </div>
          </div>

          <div className="space-y-4">
            <AnimatePresence mode="popLayout">
              {exams.map((exam) => (
                <motion.div
                  layout
                  key={exam._id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="bg-white/5 border border-white/5 backdrop-blur-md p-6 rounded-[2rem] flex justify-between items-center group hover:bg-sky-500/[0.03] transition-all"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-sky-500 text-[9px] font-black bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20">{exam.level}</span>
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded border ${(exam.published ?? true) ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" : "text-amber-400 bg-amber-500/10 border-amber-500/20"}`}>
                        {(exam.published ?? true) ? "Published" : "Draft"}
                      </span>
                      <h3 className="font-black text-lg truncate uppercase italic group-hover:text-sky-400 transition-colors">{exam.title}</h3>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-2 font-black uppercase tracking-wider italic flex items-center gap-2 flex-wrap">
                      <span>{exam.sections.length} Modules • {exam.category}</span>
                      <span className="text-sky-500/30">|</span>
                      <span className="text-sky-500 flex items-center gap-1"><Database size={10} /> JLPT IRT Scaled Scoring</span>
                    </p>
                    {exam.desc && <p className="text-[11px] text-slate-400 mt-2 line-clamp-2">{exam.desc}</p>}
                  </div>
                  <div className="flex gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity ml-4">
                    <button disabled={isProcessing} onClick={() => handleEdit(exam)} className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl text-sky-400 transition-all disabled:opacity-40">
                      <Edit3 size={16} />
                    </button>
                    <button disabled={isProcessing} onClick={() => openDeleteModal(exam._id)} className="p-3 bg-white/5 hover:bg-red-500/10 rounded-2xl text-red-500 transition-all disabled:opacity-40">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>
      </main>

      {/* CREATE / EDIT MODAL */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={resetForm} className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative bg-[#0f172a] border border-white/10 p-6 md:p-8 rounded-[2rem] max-w-5xl w-full shadow-2xl max-h-[92vh] overflow-y-auto custom-scrollbar">
              <div className="flex items-start justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-black uppercase tracking-widest text-sky-500 flex items-center gap-2">
                    {editingId ? <Edit3 size={18} /> : <PlusCircle size={18} />}
                    {editingId ? "Update Exam" : "Create Exam"}
                  </h2>
                  <p className="text-slate-500 text-xs mt-2">Configure exam details and section order.</p>
                </div>
                <button onClick={resetForm} className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all">
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500 ml-2">Title</label>
                  <input className="w-full bg-slate-950/50 p-4 rounded-2xl border border-white/5 outline-none focus:border-sky-500 transition-all font-bold" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500 ml-2">Description</label>
                  <textarea className="w-full bg-slate-950/50 p-4 rounded-2xl border border-white/5 outline-none focus:border-sky-500 transition-all font-medium text-slate-300 min-h-[70px] resize-none" value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-black uppercase text-slate-500 ml-2">Category</label>
                  <div className="flex flex-wrap gap-2">
                    {["JLPT Old Questions", "Level Test", "Custom Test"].map((cat) => (
                      <button key={cat} type="button" onClick={() => setForm({ ...form, category: cat })} className={`px-3 py-2 rounded-xl text-[9px] font-black uppercase border transition-all ${form.category === cat ? "bg-sky-500 border-sky-400 text-slate-950" : "bg-white/5 border-white/5 text-slate-500"}`}>
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500 ml-2 text-center block">Level</label>
                  <div className="flex gap-1">
                    {(["N5", "N4", "N3", "N2", "N1"] as const).map((lvl) => (
                      <button key={lvl} type="button" onClick={() => setForm({ ...form, level: lvl })} className={`flex-1 py-3 rounded-xl text-[10px] font-black border transition-all ${form.level === lvl ? "bg-white text-slate-950" : "bg-white/5 border-white/5 text-slate-500"}`}>
                        {lvl}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-500 mt-2 ml-2">Pass/fail uses official JLPT scaled-score rules (IRT-based) for the selected level.</p>
                </div>

                <div className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-white/5 bg-slate-950/30">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-300">Publish to /test</p>
                    <p className="text-[10px] text-slate-500 mt-1">Published exams are visible to students on the test page.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, published: !prev.published }))}
                    className={`relative inline-flex h-7 w-12 items-center rounded-full border transition-all ${form.published ? "bg-emerald-500/80 border-emerald-400/50" : "bg-white/10 border-white/10"}`}
                    aria-pressed={form.published}
                    aria-label="Toggle exam published"
                  >
                    <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${form.published ? "translate-x-6" : "translate-x-1"}`} />
                  </button>
                </div>

                {form.sections.length > 0 && (
                  <div className="flex flex-col gap-3 shrink-0">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-black uppercase text-sky-400">Section Order (Drag to Reorder)</label>
                      <button type="button" onClick={() => setIsEnlarged(true)} className="p-1.5 bg-sky-500/10 text-sky-500 rounded-lg hover:bg-sky-500/20 transition-all flex items-center gap-2 text-[10px] font-black uppercase">
                        <Maximize2 size={14} /> Enlarge
                      </button>
                    </div>
                    <div className="bg-slate-950/30 p-3 rounded-[1.5rem] border border-white/5 max-h-[280px] overflow-y-auto custom-scrollbar">
                      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                        <SortableContext items={form.sections} strategy={verticalListSortingStrategy}>
                          {form.sections.map((sId) => {
                            const s = availableSections.find((sec) => sec._id === sId);
                            if (!s) return null;
                            return <SortableSectionItem key={s._id} section={s} onRemove={toggleSectionSelection} />;
                          })}
                        </SortableContext>
                      </DndContext>
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-3 min-h-[150px]">
                  <label className="text-[10px] font-black uppercase text-slate-400 flex justify-between px-2">
                    <span>Add Sections</span>
                    <span className="text-sky-500 italic">{form.sections.length} Selected</span>
                  </label>

                  <div className="px-2 py-3 bg-slate-950/30 rounded-2xl border border-white/5 shrink-0">
                    <label className="text-[9px] text-slate-600 font-black w-full mb-1 ml-1 uppercase block">Search by Tag</label>
                    <div className="relative">
                      <input type="text" placeholder="Type to filter sections by tag..." className="w-full bg-slate-950/50 p-3 rounded-xl border border-white/5 outline-none focus:border-sky-500/50 transition-all text-[11px] font-bold text-sky-400 pl-10" value={filterTag === "All" ? "" : filterTag} onChange={(e) => setFilterTag(e.target.value || "All")} />
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                      {filterTag !== "All" && (
                        <button type="button" onClick={() => setFilterTag("All")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-sky-500 transition-colors">
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto border border-white/5 rounded-[2rem] bg-slate-950/30 p-2 flex flex-col gap-2 custom-scrollbar max-h-[260px]">
                    {filteredSections.map((s: Section) => {
                      const isSelected = form.sections.includes(s._id);
                      return (
                        <div key={s._id} onClick={() => toggleSectionSelection(s._id)} className={`p-4 rounded-[1.5rem] cursor-pointer flex justify-between items-center transition-all ${isSelected ? "bg-sky-500/10 border border-sky-500/40" : "bg-white/5 border border-transparent hover:border-white/10"}`}>
                          <div>
                            <span className={`font-black uppercase italic ${isSelected ? "text-sky-400" : "text-slate-400"}`}>{s.title}</span>
                            {getSectionTags(s).map((tag) => (
                              <span key={tag} className="ml-2 text-[8px] font-black uppercase bg-white/5 px-2 py-0.5 rounded text-slate-500 border border-white/5">{tag}</span>
                            ))}
                            <div className="flex gap-3 text-[8px] font-black uppercase text-slate-600 mt-1">
                              <span className="flex items-center gap-1"><Database size={8} /> {s.questions.length} Qs</span>
                              <span className="flex items-center gap-1"><Clock size={8} /> {s.duration}m</span>
                            </div>
                          </div>
                          {isSelected && <CheckCircle2 size={16} className="text-sky-400" />}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleExportAnswers}
                    disabled={isExporting || form.sections.length === 0}
                    title={form.sections.length === 0 ? "Add at least one section to export answers" : "Download the correct answers as CSV"}
                    className="px-6 py-4 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-black uppercase tracking-widest text-[10px] transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed border border-emerald-500/20"
                  >
                    <FileSpreadsheet size={16} /> {isExporting ? "Exporting..." : "Export Answers (CSV)"}
                  </button>
                  <button type="submit" disabled={isProcessing} className={`flex-1 py-4 rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 ${editingId ? "bg-white text-slate-950" : "bg-sky-500 text-slate-950"}`}>
                    <Save size={16} /> {isProcessing ? "Processing" : editingId ? "Update Exam" : "Create Exam"}
                  </button>
                  <button type="button" onClick={resetForm} className="px-6 py-4 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-black uppercase tracking-widest text-[10px] transition-all">Cancel</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DELETE MODAL */}
      <AnimatePresence>
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-slate-950/90 backdrop-blur-md">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-[#0f172a] border border-red-500/20 p-10 rounded-[3rem] max-w-sm w-full text-center shadow-2xl">
              <AlertTriangle className="text-red-500 mx-auto mb-6" size={48} />
              <h3 className="text-xl font-black italic uppercase mb-2 text-white">Confirm Purge</h3>
              <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-8 leading-loose">This protocol is irreversible. Proceed with erasure?</p>
              <div className="flex flex-col gap-3">
                <button disabled={isProcessing} onClick={confirmDelete} className="w-full py-4 bg-red-500 text-slate-950 font-black uppercase tracking-widest text-[10px] rounded-2xl disabled:opacity-50">
                  {isProcessing ? "Processing" : "Confirm Delete"}
                </button>
                <button disabled={isProcessing} onClick={() => setIsDeleteModalOpen(false)} className="w-full py-4 bg-white/5 text-white font-black uppercase tracking-widest text-[10px] rounded-2xl disabled:opacity-40">Abort</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ENLARGED DND MODAL */}
      <AnimatePresence>
        {isEnlarged && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 md:p-12 text-[13px]">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsEnlarged(false)} className="absolute inset-0 bg-slate-950/95 backdrop-blur-xl" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative bg-[#020617] border border-sky-500/20 w-full max-w-6xl h-[90vh] rounded-[3rem] shadow-3xl flex flex-col p-8 md:p-12 overflow-hidden">
              <div className="flex justify-between items-center mb-8 shrink-0">
                <div>
                  <h2 className="text-3xl font-black italic uppercase text-white flex items-center gap-4">
                    <Maximize2 className="text-sky-500" size={24} /> REORDER SECTIONS
                  </h2>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">System Architecture for: {form.title || "Untitled Exam"}</p>
                </div>
                <button onClick={() => setIsEnlarged(false)} className="p-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl transition-all active:scale-95 flex items-center gap-2 font-black uppercase text-xs">
                  <Minimize2 size={18} /> Exit View
                </button>
              </div>
              <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar bg-slate-950/50 p-6 rounded-[2rem] border border-white/5">
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                  <SortableContext items={form.sections} strategy={verticalListSortingStrategy}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {form.sections.map((sId) => {
                        const s = availableSections.find((sec) => sec._id === sId);
                        if (!s) return null;
                        return <SortableSectionItem key={s._id} section={s} onRemove={toggleSectionSelection} />;
                      })}
                    </div>
                  </SortableContext>
                </DndContext>
              </div>
              <div className="mt-8 shrink-0 flex justify-between items-center">
                <p className="text-[10px] font-black uppercase text-sky-500 italic">Total Active Modules: {form.sections.length}</p>
                <button onClick={() => setIsEnlarged(false)} className="px-8 py-3 bg-white text-slate-950 rounded-xl font-black uppercase text-[10px] shadow-lg active:scale-95 transition-all">Save & Return</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 3px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(14, 165, 233, 0.2); border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default Exams;
