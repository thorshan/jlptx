"use client";
import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlusCircle,
  Edit3,
  Save,
  XCircle,
  Trash2,
  Clock,
  Target,
  Layers,
  Database,
  AlertTriangle,
  Maximize2,
  Minimize2,
  Search,
  X,
  GripVertical,
} from "lucide-react";
import { sectionApi, getSectionTags, type Section } from "../api/sectionApi";
import { questionApi, type Question, LEVEL_TAGS, EXAM_TYPE_TAGS } from "../api/questionApi";
import { LoadingScreen } from "../components/LoadingScreen";
import axios from "axios";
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

const SortableQuestionItem = ({
  question,
  onRemove,
}: {
  question: Question;
  onRemove: (id: string) => void;
}) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: question._id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div ref={setNodeRef} style={style} className="flex items-center gap-3 p-3 bg-white/5 border border-white/5 rounded-xl group hover:border-sky-500/30 transition-all mb-2">
      <button type="button" {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-slate-500 hover:text-sky-500 shrink-0">
        <GripVertical size={16} />
      </button>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold text-slate-200 truncate">{question.text}</p>
        <div className="flex gap-2 text-[8px] font-black mt-1">
          <span className="text-slate-500 uppercase">{question.category}</span>
          <span className="text-sky-500/50">/</span>
          <span className="text-slate-500 uppercase">{question.module}</span>
        </div>
      </div>
      <button type="button" onClick={() => onRemove(question._id)} className="p-1.5 text-slate-500 hover:text-red-500 transition-colors">
        <XCircle size={14} />
      </button>
    </div>
  );
};

interface ValidationError {
  message: string;
  errors: Record<string, string[]>;
}

const isLevelTag = (tag?: string): tag is string =>
  !!tag && LEVEL_TAGS.some((t) => t === tag);
const isExamTag = (tag?: string): tag is string =>
  !!tag && EXAM_TYPE_TAGS.some((t) => t === tag);

const emptyForm = () => ({
  title: "",
  desc: "",
  duration: 30,
  questions: [] as string[],
  levelTag: "",
  examTag: "",
});

const Sections = () => {
  const [sections, setSections] = useState<Section[]>([]);
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isEnlarged, setIsEnlarged] = useState(false);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);

  const [filterCategory, setFilterCategory] = useState<string>("All");
  const [filterModule, setFilterModule] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sectionsFilterLevelTag, setSectionsFilterLevelTag] = useState("All");
  const [sectionsFilterExamTag, setSectionsFilterExamTag] = useState("All");

  const [form, setForm] = useState(emptyForm());

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setForm((prev) => {
        const oldIndex = prev.questions.indexOf(active.id as string);
        const newIndex = prev.questions.indexOf(over.id as string);
        return { ...prev, questions: arrayMove(prev.questions, oldIndex, newIndex) };
      });
    }
  };

  const categories = useMemo(() => ["All", ...new Set(allQuestions.map((q) => q.category).filter(Boolean))], [allQuestions]);
  const modules = useMemo(() => ["All", ...new Set(allQuestions.map((q) => q.module).filter(Boolean))], [allQuestions]);
  const levelTagOptions = useMemo(
    () => [
      "All",
      ...new Set([
        ...LEVEL_TAGS,
        ...sections.map((s) => s.levelTag).filter(Boolean) as string[],
        ...sections.map((s) => s.tag).filter(isLevelTag),
      ]),
    ],
    [sections],
  );
  const examTagOptions = useMemo(
    () => [
      "All",
      ...new Set([
        ...EXAM_TYPE_TAGS,
        ...sections.map((s) => s.examTag).filter(Boolean) as string[],
        ...sections.map((s) => s.tag).filter(isExamTag),
      ]),
    ],
    [sections],
  );

  const filteredQuestions = allQuestions.filter((q) => {
    const categoryMatch = filterCategory === "All" || q.category === filterCategory;
    const moduleMatch = filterModule === "All" || q.module === filterModule;
    return categoryMatch && moduleMatch;
  });

  const filteredSectionsEntries = sections.filter((s) => {
    const searchLower = searchQuery.toLowerCase();
    const tags = getSectionTags(s);
    const matchesSearch =
      s.title.toLowerCase().includes(searchLower) ||
      tags.some((tag) => tag.toLowerCase().includes(searchLower));
    const matchesLevel =
      sectionsFilterLevelTag === "All" || tags.includes(sectionsFilterLevelTag);
    const matchesExam =
      sectionsFilterExamTag === "All" || tags.includes(sectionsFilterExamTag);
    return matchesSearch && matchesLevel && matchesExam;
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [secRes, qRes] = await Promise.all([sectionApi.getSections(true), questionApi.getQuestions(true)]);
      setSections(secRes.data.data || []);
      setAllQuestions(qRes.data.data || []);
    } catch (error) {
      if (axios.isAxiosError<ValidationError>(error)) console.error("API Error:", error.response);
      else console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const resetForm = () => {
    setForm(emptyForm());
    setEditingId(null);
    setIsFormOpen(false);
    setIsEnlarged(false);
    setFilterCategory("All");
    setFilterModule("All");
  };

  const openCreate = () => {
    setForm(emptyForm());
    setEditingId(null);
    setFilterCategory("All");
    setFilterModule("All");
    setIsFormOpen(true);
  };

  const handleEdit = (section: Section) => {
    setEditingId(section._id);
    const questionIds = section.questions.map((q: string | Question) => (typeof q === "string" ? q : q._id));
    setForm({
      title: section.title,
      desc: section.desc || "",
      duration: section.duration,
      questions: questionIds,
      levelTag: section.levelTag || (isLevelTag(section.tag) ? section.tag : ""),
      examTag: section.examTag || (isExamTag(section.tag) ? section.tag : ""),
    });
    setIsFormOpen(true);
  };

  const toggleQuestionSelection = (qId: string) => {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.includes(qId) ? prev.questions.filter((id) => id !== qId) : [...prev.questions, qId],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    try {
      if (editingId) {
        const res = await sectionApi.updateSection(editingId, form);
        setSections((prev) => prev.map((s) => (s._id === editingId ? res.data.data : s)));
      } else {
        const res = await sectionApi.createSection(form);
        setSections((prev) => [...prev, res.data.data]);
      }
      resetForm();
    } catch (error) {
      if (axios.isAxiosError<ValidationError>(error)) console.error("Submission Error:", error.response);
      else console.error(error);
    } finally {
      setIsProcessing(false);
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
      await sectionApi.deleteSection(itemToDelete);
      setSections((prev) => prev.filter((s) => s._id !== itemToDelete));
    } catch (error) {
      if (axios.isAxiosError<ValidationError>(error)) console.error("Delete Error:", error.response);
      else console.error(error);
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
              <Layers className="text-sky-500" size={32} /> Sections
            </h1>
            <p className="text-slate-500 text-xs font-black uppercase tracking-[0.3em] mt-2">Section Management</p>
          </motion.div>
          <button onClick={openCreate} className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-sky-500 text-slate-950 font-black uppercase tracking-widest text-[10px] hover:bg-sky-400 transition-all shadow-lg shadow-sky-500/20">
            <PlusCircle size={16} /> New Section
          </button>
        </header>

        <section className="w-full">
          <div className="shrink-0 mb-6 flex flex-col gap-4 px-2">
            <div className="flex justify-between items-end">
              <div>
                <h2 className="text-xl font-black italic uppercase tracking-tight">Section Entries</h2>
                <p className="text-[10px] font-black text-sky-500 uppercase tracking-widest">Active Sections: {sections.length}</p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1 group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-sky-500 transition-colors" size={16} />
                <input
                  type="text"
                  placeholder="SEARCH SECTIONS..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-10 text-[10px] font-bold tracking-widest focus:outline-none focus:border-sky-500/50 transition-all placeholder:text-slate-600"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
                    <X size={14} />
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={sectionsFilterLevelTag}
                  onChange={(e) => setSectionsFilterLevelTag(e.target.value)}
                  className="min-w-[160px] flex-1 bg-white/5 border border-white/10 rounded-2xl py-3 px-4 text-[10px] font-black uppercase tracking-widest focus:outline-none focus:border-sky-500/50 appearance-none cursor-pointer"
                >
                  {levelTagOptions.map((tag) => (<option key={tag} value={tag} className="bg-[#020617]">{tag === "All" ? "ALL LEVELS" : tag.toUpperCase()}</option>))}
                </select>
                <select
                  value={sectionsFilterExamTag}
                  onChange={(e) => setSectionsFilterExamTag(e.target.value)}
                  className="min-w-[180px] flex-1 bg-white/5 border border-white/10 rounded-2xl py-3 px-4 text-[10px] font-black uppercase tracking-widest focus:outline-none focus:border-sky-500/50 appearance-none cursor-pointer"
                >
                  {examTagOptions.map((tag) => (<option key={tag} value={tag} className="bg-[#020617]">{tag === "All" ? "ALL EXAMS" : tag.toUpperCase()}</option>))}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-4 pr-2 custom-scrollbar">
            <AnimatePresence mode="popLayout">
              {filteredSectionsEntries.map((s) => (
                <motion.div layout key={s._id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white/5 border border-white/5 backdrop-blur-md p-6 rounded-[2rem] flex justify-between items-center group hover:bg-sky-500/[0.03] transition-all">
                  <div className="flex-1 min-w-0 pr-4">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-black text-lg truncate text-white uppercase italic tracking-tight">{s.title}</h3>
                      {getSectionTags(s).map((tag) => (
                        <span
                          key={tag}
                          className={`text-[8px] font-black uppercase px-2 py-0.5 rounded border ${
                            isExamTag(tag)
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                              : "bg-sky-500/10 text-sky-500 border-sky-500/20"
                          }`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    {s.desc && <p className="text-[11px] text-slate-400 mb-2 line-clamp-2">{s.desc}</p>}
                    <div className="flex flex-wrap gap-3 mt-3">
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <Database size={12} className="text-sky-500/50" />
                        <span className="text-[10px] font-black uppercase">{s.questions.length} Q's</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <Clock size={12} className="text-sky-500/50" />
                        <span className="text-[10px] font-black uppercase">{s.duration} Mins</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <Target size={12} className="text-sky-500/50" />
                        <span className="text-[10px] font-black uppercase">JLPT IRT Scaled Scoring</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0">
                    <button disabled={isProcessing} onClick={() => handleEdit(s)} className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl text-sky-400 transition-all active:scale-90 disabled:opacity-40"><Edit3 size={18} /></button>
                    <button disabled={isProcessing} onClick={() => openDeleteModal(s._id)} className="p-3 bg-white/5 hover:bg-red-500/10 rounded-2xl text-red-500 transition-all active:scale-90 disabled:opacity-40"><Trash2 size={18} /></button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {filteredSectionsEntries.length === 0 && (
              <div className="py-20 text-center border-2 border-dashed border-white/5 rounded-[2.5rem]">
                <p className="text-slate-600 text-xs font-black uppercase tracking-widest">No matching sections found</p>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* CREATE / EDIT MODAL */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={resetForm} className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative bg-[#0f172a] border border-white/10 p-6 md:p-8 rounded-[2rem] max-w-6xl w-full shadow-2xl max-h-[92vh] overflow-y-auto custom-scrollbar">
              <div className="flex items-start justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-black uppercase tracking-widest text-sky-500 flex items-center gap-2">
                    {editingId ? <Edit3 size={18} /> : <PlusCircle size={18} />}
                    {editingId ? "Update Section" : "Create Section"}
                  </h2>
                  <p className="text-slate-500 text-xs mt-2">Configure section details and question order.</p>
                </div>
                <button onClick={resetForm} className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all"><X size={18} /></button>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-slate-500 ml-2">Title</label>
                    <input className="w-full bg-slate-950/50 p-4 rounded-2xl border border-white/5 outline-none focus:border-sky-500/50 transition-all text-sm font-bold text-white" placeholder="Section Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-slate-500 ml-2">Level Tag</label>
                    <select
                      className="w-full bg-slate-950/50 p-4 rounded-2xl border border-white/5 outline-none focus:border-sky-500/50 transition-all text-sm font-bold text-sky-400 appearance-none"
                      value={form.levelTag}
                      onChange={(e) => setForm({ ...form, levelTag: e.target.value })}
                    >
                      <option value="">Select level</option>
                      {levelTagOptions.filter((tag) => tag !== "All").map((tag) => (
                        <option key={tag} value={tag}>{tag}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-slate-500 ml-2">Exam Tag</label>
                    <select
                      className="w-full bg-slate-950/50 p-4 rounded-2xl border border-white/5 outline-none focus:border-emerald-500/50 transition-all text-sm font-bold text-emerald-400 appearance-none"
                      value={form.examTag}
                      onChange={(e) => setForm({ ...form, examTag: e.target.value })}
                    >
                      <option value="">Select exam</option>
                      {examTagOptions.filter((tag) => tag !== "All").map((tag) => (
                        <option key={tag} value={tag}>{tag}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-500 ml-2">Description</label>
                  <textarea className="w-full bg-slate-950/50 p-4 rounded-2xl border border-white/5 outline-none focus:border-sky-500/50 transition-all text-sm min-h-[80px] font-medium text-slate-300 resize-none" placeholder="Brief summary..." value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-slate-500 ml-2 flex items-center gap-1"><Clock size={10} /> Duration (min)</label>
                    <input className="w-full bg-slate-950/50 p-4 rounded-2xl border border-white/5 outline-none focus:border-sky-500/50 transition-all text-sm font-bold text-sky-400" type="number" value={form.duration} onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })} />
                  </div>
                  <div className="space-y-2">
                    <div className="rounded-2xl border border-sky-500/20 bg-sky-500/5 p-4 h-full">
                      <p className="text-[10px] font-black uppercase tracking-widest text-sky-400">JLPT IRT Scoring</p>
                      <p className="mt-2 text-[11px] text-slate-400 leading-relaxed">Pass/fail is calculated using JLPT-style scaled scoring (IRT/Rasch-based). Section points are not used.</p>
                    </div>
                  </div>
                </div>

                {form.questions.length > 0 && (
                  <div className="flex flex-col gap-3 shrink-0">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-black uppercase text-sky-400">Question Order (Drag to Reorder)</label>
                      <button type="button" onClick={() => setIsEnlarged(true)} className="p-1.5 bg-sky-500/10 text-sky-500 rounded-lg hover:bg-sky-500/20 transition-all flex items-center gap-2 text-[10px] font-black uppercase">
                        <Maximize2 size={14} /> Enlarge
                      </button>
                    </div>
                    <div className="bg-slate-950/30 p-3 rounded-[1.5rem] border border-white/5 max-h-[280px] overflow-y-auto custom-scrollbar">
                      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                        <SortableContext items={form.questions} strategy={verticalListSortingStrategy}>
                          {form.questions.map((qId) => {
                            const q = allQuestions.find((qu) => qu._id === qId);
                            if (!q) return null;
                            return <SortableQuestionItem key={q._id} question={q} onRemove={toggleQuestionSelection} />;
                          })}
                        </SortableContext>
                      </DndContext>
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-3 min-h-[160px]">
                  <div className="flex justify-between items-end px-1">
                    <label className="text-[10px] font-black uppercase text-slate-500">Questions Bank</label>
                    <span className="text-[9px] font-black text-sky-500 uppercase">{form.questions.length} Selected</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 bg-slate-950/30 p-3 rounded-2xl border border-white/5">
                    <div className="space-y-1">
                      <label className="text-[8px] font-black uppercase text-slate-500">Category</label>
                      <select className="w-full bg-slate-950/50 p-2 rounded-xl border border-white/5 outline-none text-[10px] font-bold text-sky-400 appearance-none" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
                        {categories.map((c) => (<option key={c} value={c}>{c}</option>))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[8px] font-black uppercase text-slate-500">Module</label>
                      <select className="w-full bg-slate-950/50 p-2 rounded-xl border border-white/5 outline-none text-[10px] font-bold text-sky-400 appearance-none" value={filterModule} onChange={(e) => setFilterModule(e.target.value)}>
                        {modules.map((m) => (<option key={m} value={m}>{m}</option>))}
                      </select>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto border border-white/5 rounded-[1.5rem] bg-slate-950/30 p-2 space-y-1 custom-scrollbar max-h-[260px]">
                    {filteredQuestions.map((q) => (
                      <div key={q._id} onClick={() => toggleQuestionSelection(q._id)} className={`p-3 rounded-xl cursor-pointer text-[11px] flex justify-between items-start transition-all ${form.questions.includes(q._id) ? "bg-sky-500/20 border border-sky-500/40 text-sky-400" : "hover:bg-white/5 border border-transparent text-slate-500"}`}>
                        <div className="pr-2">
                          <span className="line-clamp-2 font-medium">{q.text}</span>
                          <div className="flex gap-2 text-[8px] uppercase font-black mt-1 opacity-60">
                            <span>{q.category}</span>
                            <span>{q.module}</span>
                          </div>
                        </div>
                        {form.questions.includes(q._id) && <div className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0 mt-1.5 shadow-[0_0_8px_#0ea5e9]" />}
                      </div>
                    ))}
                    {filteredQuestions.length === 0 && (
                      <div className="py-10 text-center text-[10px] text-slate-600 font-black uppercase">No questions match filters</div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button type="submit" disabled={isProcessing} className={`flex-1 py-4 rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 ${editingId ? "bg-white text-slate-950" : "bg-sky-500 text-slate-950 hover:bg-sky-400 shadow-lg shadow-sky-500/20"}`}>
                    <Save size={16} /> {isProcessing ? "Processing" : editingId ? "Update Section" : "Create Section"}
                  </button>
                  <button type="button" onClick={resetForm} className="px-6 py-4 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-black uppercase tracking-widest text-[10px] transition-all">Cancel</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRM MODAL */}
      <AnimatePresence>
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsDeleteModalOpen(false)} className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="relative bg-[#0f172a] border border-white/10 p-8 rounded-[2.5rem] max-w-sm w-full shadow-2xl overflow-hidden">
              <div className="relative z-10 text-center">
                <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 text-red-500 shadow-[0_0_20px_rgba(239,68,68,0.1)]">
                  <AlertTriangle size={32} />
                </div>
                <h3 className="text-xl font-black italic uppercase mb-2">Confirm Purge</h3>
                <p className="text-slate-400 text-xs font-medium leading-relaxed mb-8 px-4">Are you sure you want to delete this section? This action will remove the module from the exam bank.</p>
                <div className="flex flex-col gap-3">
                  <button disabled={isProcessing} onClick={confirmDelete} className="w-full py-4 bg-red-500 hover:bg-red-600 text-slate-950 font-black uppercase tracking-widest text-[10px] rounded-2xl transition-all shadow-lg shadow-red-500/20 disabled:opacity-50">{isProcessing ? "Processing" : "Confirm Deletion"}</button>
                  <button disabled={isProcessing} onClick={() => setIsDeleteModalOpen(false)} className="w-full py-4 bg-white/5 hover:bg-white/10 text-white font-black uppercase tracking-widest text-[10px] rounded-2xl transition-all disabled:opacity-40">Cancel Action</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ENLARGED DND MODAL */}
      <AnimatePresence>
        {isEnlarged && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 md:p-12">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsEnlarged(false)} className="absolute inset-0 bg-slate-950/95 backdrop-blur-xl" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative bg-[#020617] border border-sky-500/20 w-full max-w-6xl h-[90vh] rounded-[3rem] shadow-3xl flex flex-col p-8 md:p-12 overflow-hidden">
              <div className="flex justify-between items-center mb-8 shrink-0">
                <div>
                  <h2 className="text-3xl font-black italic uppercase text-white flex items-center gap-4"><Maximize2 className="text-sky-500" size={24} /> REORDER QUESTIONS</h2>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">Manage entry sequence for: {form.title || "Untitled Section"}</p>
                </div>
                <button onClick={() => setIsEnlarged(false)} className="p-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl transition-all active:scale-95 flex items-center gap-2 font-black uppercase text-xs"><Minimize2 size={18} /> Close View</button>
              </div>
              <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar bg-slate-950/50 p-6 rounded-[2rem] border border-white/5">
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                  <SortableContext items={form.questions} strategy={verticalListSortingStrategy}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {form.questions.map((qId) => {
                        const q = allQuestions.find((qu) => qu._id === qId);
                        if (!q) return null;
                        return <SortableQuestionItem key={q._id} question={q} onRemove={toggleQuestionSelection} />;
                      })}
                    </div>
                  </SortableContext>
                </DndContext>
              </div>
              <div className="mt-8 shrink-0 flex justify-end">
                <p className="text-[10px] font-black uppercase text-sky-500 italic">Total Questions: {form.questions.length}</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(14, 165, 233, 0.2); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(14, 165, 233, 0.4); }
      `}</style>
    </div>
  );
};

export default Sections;
