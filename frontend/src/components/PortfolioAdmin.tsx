import React, { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import {
  Plus,
  Trash2,
  Save,
  Image as ImageIcon,
  Bold,
  Italic,
  List,
  ListOrdered,
  Link2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Edit3,
  ChevronLeft,
  ChevronDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { portfolioApi, Portfolio, getCategoryName, sortPortfolios, PORTFOLIO_STATUS_LABELS, getStatusLabelStyle } from "../lib/portfolioApi";
import { uploadApi } from "../lib/uploadApi";

export default function PortfolioAdmin() {
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [editingPortfolio, setEditingPortfolio] = useState<Partial<Portfolio> | null>(null);
  const [loading, setLoading] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const [filteredCategories, setFilteredCategories] = useState<string[]>([]);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isLabelOpen, setIsLabelOpen] = useState(false);
  const descriptionRef = useRef<HTMLDivElement | null>(null);
  const caseStudyRef = useRef<HTMLDivElement | null>(null);
  const selectionRef = useRef<Range | null>(null);
  const caseStudySelectionRef = useRef<Range | null>(null);

  useEffect(() => {
    loadPortfolios();
    loadCategories();
  }, []);

  useEffect(() => {
    const onSelectionChange = () => {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return;
      const range = selection.getRangeAt(0);
      if (descriptionRef.current?.contains(selection.anchorNode)) {
        selectionRef.current = range.cloneRange();
      } else if (caseStudyRef.current?.contains(selection.anchorNode)) {
        caseStudySelectionRef.current = range.cloneRange();
      }
    };

    document.addEventListener("selectionchange", onSelectionChange);
    return () => document.removeEventListener("selectionchange", onSelectionChange);
  }, []);

  useEffect(() => {
    if (!descriptionRef.current) return;
    if (!editingPortfolio) {
      descriptionRef.current.innerHTML = "";
      return;
    }

    const descriptionHtml = editingPortfolio.description || "<p><br></p>";
    if (descriptionRef.current.innerHTML !== descriptionHtml) {
      descriptionRef.current.innerHTML = descriptionHtml;
    }
  }, [editingPortfolio?.id, editingPortfolio?.description]);

  useEffect(() => {
    if (!caseStudyRef.current) return;
    if (!editingPortfolio) {
      caseStudyRef.current.innerHTML = "";
      return;
    }

    const caseStudyHtml = editingPortfolio.caseStudy || "<p><br></p>";
    if (caseStudyRef.current.innerHTML !== caseStudyHtml) {
      caseStudyRef.current.innerHTML = caseStudyHtml;
    }
  }, [editingPortfolio?.id, editingPortfolio?.caseStudy]);

  useEffect(() => {
    if (editingPortfolio?.category) {
      setCategorySearch(getCategoryName(editingPortfolio.category));
    } else {
      setCategorySearch("");
    }
  }, [editingPortfolio?.category]);

  useEffect(() => {
    setFilteredCategories(
      categories.filter((category) =>
        category.toLowerCase().includes(categorySearch.toLowerCase()),
      ),
    );
  }, [categorySearch, categories]);

  const loadPortfolios = async () => {
    try {
      setLoading(true);
      const data = await portfolioApi.getAll();
      setPortfolios(sortPortfolios(data));
    } catch (error) {
      console.error("Failed to load portfolios:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await portfolioApi.getCategories();
      setCategories(data.map((category) => category.name));
    } catch (error) {
      console.error("Failed to load portfolio categories:", error);
    }
  };

  const handleSave = async () => {
    if (!editingPortfolio?.title || !editingPortfolio?.slug || !editingPortfolio?.category) {
      alert("Please fill in title, slug, and category");
      return;
    }

    try {
      setLoading(true);

      // Clean up optional fields and arrays
      const cleanedPlatforms = (editingPortfolio.platforms || [])
        .map(p => p.trim())
        .filter(p => p !== "");

      const cleanedTechs = (editingPortfolio.technologies || [])
        .map(t => t.trim())
        .filter(t => t !== "");

      const cleanedFeatures = (editingPortfolio.features || [])
        .map(f => f.trim())
        .filter(f => f !== "");

      const cleanedResults = (editingPortfolio.results || [])
        .map(r => r.trim())
        .filter(r => r !== "");

      const cleanedImages = (editingPortfolio.images || [])
        .map(img => img.trim())
        .filter(img => img !== "");

      const parsedOrder = typeof editingPortfolio.order === "number"
        ? editingPortfolio.order
        : editingPortfolio.order
        ? parseInt(String(editingPortfolio.order), 10)
        : 0;

      // Create clean portfolio object without system fields
      const portfolioToSave: any = {
        title: editingPortfolio.title,
        slug: editingPortfolio.slug,
        description: editingPortfolio.description || "",
        category: editingPortfolio.category,
        image: editingPortfolio.image || "",
        images: cleanedImages,
        clientName: editingPortfolio.clientName?.trim() || null,
        platforms: cleanedPlatforms,
        technologies: cleanedTechs,
        features: cleanedFeatures,
        link: editingPortfolio.link?.trim() || null,
        caseStudy: editingPortfolio.caseStudy?.trim() || null,
        results: cleanedResults,
        order: isNaN(parsedOrder) ? 0 : parsedOrder,
        statusLabel: editingPortfolio.statusLabel?.trim() || null,
        isActive: editingPortfolio.isActive ?? true,
      };

      if (editingPortfolio.id) {
        await portfolioApi.update(editingPortfolio.id, portfolioToSave);
      } else {
        await portfolioApi.create(portfolioToSave);
      }
      setEditingPortfolio(null);
      await loadPortfolios();
    } catch (error: any) {
      alert(error.message || "Failed to save portfolio");
    } finally {
      setLoading(false);
    }
  };

  const handleMovePortfolio = async (portfolio: Portfolio, direction: "up" | "down") => {
    const sorted = sortPortfolios(portfolios);
    const currentIndex = sorted.findIndex(p => p.id === portfolio.id);
    if (currentIndex === -1) return;
    const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;

    const targetPortfolio = sorted[targetIndex];
    const newOrderCurrent = targetIndex + 1;
    const newOrderTarget = currentIndex + 1;

    try {
      setLoading(true);
      await Promise.all([
        portfolioApi.update(portfolio.id, {
          title: portfolio.title,
          slug: portfolio.slug,
          description: portfolio.description,
          category: getCategoryName(portfolio.category),
          image: portfolio.image,
          images: portfolio.images || [],
          clientName: portfolio.clientName || undefined,
          technologies: portfolio.technologies || [],
          features: portfolio.features || [],
          link: portfolio.link || undefined,
          caseStudy: portfolio.caseStudy || undefined,
          results: portfolio.results || [],
          order: newOrderCurrent,
          statusLabel: portfolio.statusLabel || null,
          isActive: portfolio.isActive ?? true,
        }),
        portfolioApi.update(targetPortfolio.id, {
          title: targetPortfolio.title,
          slug: targetPortfolio.slug,
          description: targetPortfolio.description,
          category: getCategoryName(targetPortfolio.category),
          image: targetPortfolio.image,
          images: targetPortfolio.images || [],
          clientName: targetPortfolio.clientName || undefined,
          technologies: targetPortfolio.technologies || [],
          features: targetPortfolio.features || [],
          link: targetPortfolio.link || undefined,
          caseStudy: targetPortfolio.caseStudy || undefined,
          results: targetPortfolio.results || [],
          order: newOrderTarget,
          statusLabel: targetPortfolio.statusLabel || null,
          isActive: targetPortfolio.isActive ?? true,
        }),
      ]);
      await loadPortfolios();
    } catch (err: any) {
      alert(err.message || "Failed to update portfolio order");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (portfolio: Portfolio) => {
    const nextActive = !(portfolio.isActive ?? true);
    try {
      setLoading(true);
      await portfolioApi.update(portfolio.id, {
        isActive: nextActive,
      });
      await loadPortfolios();
    } catch (err: any) {
      alert(err.message || "Failed to update portfolio status");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this portfolio?")) return;

    try {
      setLoading(true);
      await portfolioApi.delete(id);
      await loadPortfolios();
    } catch (error: any) {
      alert(error.message || "Failed to delete portfolio");
    } finally {
      setLoading(false);
    }
  };

  const saveEditorSelectionFor = (
    editorRef: React.RefObject<HTMLDivElement | null>,
    selRef: React.MutableRefObject<Range | null>
  ) => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    const anchorNode = selection.anchorNode;
    const focusNode = selection.focusNode;
    if (
      !editorRef.current?.contains(anchorNode) &&
      !editorRef.current?.contains(focusNode)
    ) {
      return;
    }
    selRef.current = range.cloneRange();
  };

  const execEditorCommandFor = (
    editorRef: React.RefObject<HTMLDivElement | null>,
    field: "description" | "caseStudy",
    command: string,
    value?: string
  ) => {
    if (!editorRef.current) return;

    editorRef.current.focus();

    // ✅ ensure block exists
    document.execCommand("formatBlock", false, "p");

    if (command === "createLink") {
      const url = window.prompt("Enter URL", "https://");
      if (!url) return;
      document.execCommand("createLink", false, url);
    } else {
      document.execCommand(command, false, value ?? null);
    }

    const html = editorRef.current.innerHTML;
    setEditingPortfolio((prev) => (prev ? { ...prev, [field]: html } : prev));
  };

  const handleRichTextInput = (
    editorRef: React.RefObject<HTMLDivElement | null>,
    selRef: React.MutableRefObject<Range | null>,
    field: "description" | "caseStudy"
  ) => {
    if (!editorRef.current || !editingPortfolio) return;
    const html = editorRef.current.innerHTML;
    setEditingPortfolio({ ...editingPortfolio, [field]: html });
    saveEditorSelectionFor(editorRef, selRef);
  };

  const renderRichTextToolbar = (
    editorRef: React.RefObject<HTMLDivElement | null>,
    selRef: React.MutableRefObject<Range | null>,
    field: "description" | "caseStudy"
  ) => (
    <div className="flex flex-wrap items-center gap-2 rounded-3xl bg-slate-100 p-2">
      <select
        onMouseDown={() => saveEditorSelectionFor(editorRef, selRef)}
        onChange={(e) => execEditorCommandFor(editorRef, field, "fontSize", e.target.value)}
        className="h-10 rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
        defaultValue="3"
      >
        <option value="2">12</option>
        <option value="3">14</option>
        <option value="4">16</option>
        <option value="5">18</option>
        <option value="6">20</option>
      </select>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          saveEditorSelectionFor(editorRef, selRef);
        }}
        onClick={() => execEditorCommandFor(editorRef, field, "formatBlock", "<h1>")}
        className="h-10 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all"
      >
        H1
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          saveEditorSelectionFor(editorRef, selRef);
        }}
        onClick={() => execEditorCommandFor(editorRef, field, "formatBlock", "<h2>")}
        className="h-10 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all"
      >
        H2
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          saveEditorSelectionFor(editorRef, selRef);
        }}
        onClick={() => execEditorCommandFor(editorRef, field, "formatBlock", "<h3>")}
        className="h-10 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all"
      >
        H3
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          saveEditorSelectionFor(editorRef, selRef);
        }}
        onClick={() => execEditorCommandFor(editorRef, field, "formatBlock", "<p>")}
        className="h-10 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all"
      >
        Normal
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          saveEditorSelectionFor(editorRef, selRef);
        }}
        onClick={() => execEditorCommandFor(editorRef, field, "bold")}
        className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
        title="Bold"
      >
        <Bold size={16} />
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          saveEditorSelectionFor(editorRef, selRef);
        }}
        onClick={() => execEditorCommandFor(editorRef, field, "italic")}
        className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
        title="Italic"
      >
        <Italic size={16} />
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          saveEditorSelectionFor(editorRef, selRef);
        }}
        onClick={() => execEditorCommandFor(editorRef, field, "underline")}
        className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
        title="Underline"
      >
        <u className="text-lg">U</u>
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          saveEditorSelectionFor(editorRef, selRef);
        }}
        onClick={() => execEditorCommandFor(editorRef, field, "justifyLeft")}
        className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
        title="Align left"
      >
        <AlignLeft size={16} />
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          saveEditorSelectionFor(editorRef, selRef);
        }}
        onClick={() => execEditorCommandFor(editorRef, field, "justifyCenter")}
        className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
        title="Align center"
      >
        <AlignCenter size={16} />
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          saveEditorSelectionFor(editorRef, selRef);
        }}
        onClick={() => execEditorCommandFor(editorRef, field, "justifyRight")}
        className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
        title="Align right"
      >
        <AlignRight size={16} />
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          saveEditorSelectionFor(editorRef, selRef);
        }}
        onClick={() => execEditorCommandFor(editorRef, field, "justifyFull")}
        className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
        title="Justify"
      >
        <AlignJustify size={16} />
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          saveEditorSelectionFor(editorRef, selRef);
        }}
        onClick={() => execEditorCommandFor(editorRef, field, "insertUnorderedList")}
        className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
        title="Bullet list"
      >
        <List size={16} />
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          saveEditorSelectionFor(editorRef, selRef);
        }}
        onClick={() => execEditorCommandFor(editorRef, field, "insertOrderedList")}
        className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
        title="Numbered list"
      >
        <ListOrdered size={16} />
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          saveEditorSelectionFor(editorRef, selRef);
        }}
        onClick={() => execEditorCommandFor(editorRef, field, "createLink")}
        className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
        title="Insert link"
      >
        <Link2 size={16} />
      </button>
    </div>
  );

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && editingPortfolio) {
      try {
        setLoading(true);
        const result = await uploadApi.uploadFile(file);
        setEditingPortfolio({ ...editingPortfolio, image: result.url });
      } catch (error: any) {
        alert(error.message || "Failed to upload image");
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 lg:gap-10">
      <div className={`lg:col-span-4 space-y-4 ${editingPortfolio ? "hidden lg:block" : "block"}`}>
        <button
          onClick={() =>
            setEditingPortfolio({
              id: "",
              title: "",
              slug: "",
              description: "",
              category: "",
              image: "",
              images: [],
              clientName: "",
              platforms: [""],
              technologies: [""],
              features: [""],
              link: "",
              caseStudy: "",
              results: [""],
              order: (portfolios.length || 0) + 1,
              statusLabel: "",
              isActive: true,
              adminId: "",
              createdAt: "",
              updatedAt: "",
            })
          }
          disabled={loading}
          className="w-full bg-slate-900 text-white py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2.5 hover:bg-slate-800 transition-all disabled:opacity-50 text-sm"
        >
          <Plus size={18} />
          ADD NEW PORTFOLIO
        </button>

        <div className="bg-slate-50 p-6 rounded-xl border border-slate-100 space-y-2 max-h-[600px] overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">
              Existing Portfolios
            </h3>
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                Active: {portfolios.filter(p => p.isActive !== false).length}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                Inactive: {portfolios.filter(p => p.isActive === false).length}
              </span>
            </div>
          </div>
          {loading && <div className="text-center py-10 text-slate-400">Loading...</div>}
          {!loading && portfolios.length === 0 && (
            <div className="text-center py-10 text-slate-400 italic">No portfolios added yet.</div>
          )}
          {!loading &&
            sortPortfolios(portfolios).map((p, index, arr) => (
              <div
                key={p.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white rounded-3xl border border-slate-100 shadow-sm transition-all hover:shadow-md"
              >
                <div className="min-w-0 flex items-center gap-3">
                  <span
                    className="inline-flex items-center justify-center min-w-7 h-7 px-2 rounded-full bg-slate-900 text-white text-xs font-black shadow-sm shrink-0"
                    title={`Display Order: #${index + 1}`}
                  >
                    #{p.order && p.order > 0 ? p.order : index + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-secondary truncate">{p.title}</div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="text-xs text-slate-400">{getCategoryName(p.category) || 'Uncategorized'}</span>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(p)}
                        disabled={loading}
                        title="Click to toggle Active / Inactive"
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider transition-colors ${
                          p.isActive === false
                            ? "bg-red-100 text-red-700 hover:bg-red-200"
                            : "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                        }`}
                      >
                        {p.isActive === false ? "Inactive" : "Active"}
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                  <button
                    onClick={() => handleMovePortfolio(p, "up")}
                    disabled={loading || index === 0}
                    className="inline-flex items-center justify-center h-8 w-8 rounded-full border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    title="Move Up (1st, 2nd, 3rd...)"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    onClick={() => handleMovePortfolio(p, "down")}
                    disabled={loading || index === arr.length - 1}
                    className="inline-flex items-center justify-center h-8 w-8 rounded-full border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    title="Move Down"
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    onClick={() => {
                      // Normalize category to string when editing
                      const normalizedPortfolio = {
                        ...p,
                        category: getCategoryName(p.category)
                      };
                      setEditingPortfolio(normalizedPortfolio);
                    }}
                    className="inline-flex items-center justify-center h-8 w-8 rounded-full border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all"
                    title="Edit portfolio"
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="inline-flex items-center justify-center h-8 w-8 rounded-full border border-slate-200 bg-slate-50 text-red-600 hover:bg-red-50 hover:text-red-700 transition-all"
                    title="Delete portfolio"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
        </div>
      </div>

      <div className={`lg:col-span-8 ${!editingPortfolio ? "hidden lg:block" : "block"}`}>
        {editingPortfolio ? (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white border-2 border-primary/10 rounded-xl px-4 pb-4 sm:px-6 sm:pb-6 pt-0 shadow-2xl max-h-[80vh] overflow-y-auto"
          >
            <div className="sticky top-0 bg-white pt-4 sm:pt-6 pb-4 mb-6 border-b border-slate-100 z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 -mx-4 px-4 sm:-mx-6 sm:px-6">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setEditingPortfolio(null)}
                  className="lg:hidden p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>
                <h2 className="text-xl font-black text-secondary uppercase tracking-tight italic">
                  Portfolio Editor
                </h2>
              </div>
              <button
                onClick={handleSave}
                disabled={loading}
                className="bg-primary text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-opacity-90 transition-all shadow-lg shadow-primary/20 disabled:opacity-50 text-sm"
              >
                <Save size={16} /> {loading ? "SAVING..." : "SAVE PORTFOLIO"}
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-4 mb-6 text-secondary">
              <div className="space-y-1">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Project Title
                </label>
                <input
                  type="text"
                  value={editingPortfolio.title || ""}
                  onChange={(e) => setEditingPortfolio({ ...editingPortfolio, title: e.target.value })}
                  className="w-full px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  URL Slug
                </label>
                <input
                  type="text"
                  value={editingPortfolio.slug || ""}
                  onChange={(e) =>
                    setEditingPortfolio({
                      ...editingPortfolio,
                      slug: e.target.value.toLowerCase().replace(/\s+/g, "-"),
                    })
                  }
                  className="w-full px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4 mb-6 text-secondary">
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Category
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={categorySearch}
                    onChange={(e) => {
                      const value = e.target.value;
                      setCategorySearch(value);
                      setIsCategoryOpen(true);
                      if (editingPortfolio) {
                        setEditingPortfolio({ ...editingPortfolio, category: value });
                      }
                    }}
                    onFocus={() => setIsCategoryOpen(true)}
                    placeholder="Search categories"
                    className="w-full px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
                    <ChevronDown size={16} />
                  </span>
                  {isCategoryOpen && filteredCategories.length > 0 && (
                    <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg max-h-56 overflow-y-auto">
                      {filteredCategories.map((category) => (
                        <button
                          key={category}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            if (editingPortfolio) {
                              setEditingPortfolio({ ...editingPortfolio, category });
                            }
                            setCategorySearch(category);
                            setIsCategoryOpen(false);
                          }}
                          className="w-full px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50"
                        >
                          {category}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <p className="text-xs text-slate-400">
                  Search an existing category or create one in the Categories admin tab.
                </p>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Client Name (Optional)
                </label>
                <input
                  type="text"
                  value={editingPortfolio.clientName || ""}
                  onChange={(e) =>
                    setEditingPortfolio({ ...editingPortfolio, clientName: e.target.value })
                  }
                  className="w-full px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center justify-between">
                  <span>Display Order</span>
                  <span className="text-[10px] text-slate-400 font-normal">1 = 1st, 2 = 2nd...</span>
                </label>
                <input
                  type="number"
                  min={1}
                  placeholder="e.g. 1"
                  value={editingPortfolio.order && editingPortfolio.order > 0 ? editingPortfolio.order : ""}
                  onChange={(e) =>
                    setEditingPortfolio({
                      ...editingPortfolio,
                      order: e.target.value === "" ? 0 : parseInt(e.target.value, 10),
                    })
                  }
                  className="w-full px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20 text-secondary"
                />
                <p className="text-xs text-slate-400">
                  Sets order on the portfolio page.
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4 mb-6 text-secondary">
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Project Label (Optional)
                </label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsLabelOpen((prev) => !prev)}
                    onBlur={() => setTimeout(() => setIsLabelOpen(false), 150)}
                    className="w-full flex items-center justify-between px-4 py-2 text-sm font-medium rounded-xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all text-secondary cursor-pointer min-h-[42px]"
                  >
                    {editingPortfolio.statusLabel ? (
                      <span
                        className={`text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider ${getStatusLabelStyle(
                          editingPortfolio.statusLabel
                        )}`}
                      >
                        {editingPortfolio.statusLabel}
                      </span>
                    ) : (
                      <span className="text-slate-400">None</span>
                    )}
                    <ChevronDown size={16} className={`text-slate-400 transition-transform ${isLabelOpen ? "rotate-180" : ""}`} />
                  </button>

                  {isLabelOpen && (
                    <div className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl py-1.5">
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setEditingPortfolio({ ...editingPortfolio, statusLabel: "" });
                          setIsLabelOpen(false);
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm text-slate-500 hover:bg-slate-50 flex items-center justify-between"
                      >
                        <span>None</span>
                      </button>
                      {PORTFOLIO_STATUS_LABELS.map((label) => (
                        <button
                          key={label}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setEditingPortfolio({ ...editingPortfolio, statusLabel: label });
                            setIsLabelOpen(false);
                          }}
                          className="w-full px-4 py-2 text-left hover:bg-slate-50 flex items-center justify-between"
                        >
                          <span
                            className={`text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider ${getStatusLabelStyle(
                              label
                            )}`}
                          >
                            {label}
                          </span>
                          {editingPortfolio.statusLabel === label && (
                            <span className="text-xs font-bold text-primary">Selected</span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Status
                </label>
                <div className="relative">
                  <select
                    value={editingPortfolio.isActive === false ? "inactive" : "active"}
                    onChange={(e) =>
                      setEditingPortfolio({
                        ...editingPortfolio,
                        isActive: e.target.value === "active",
                      })
                    }
                    className="w-full appearance-none px-4 py-2.5 pr-10 text-sm font-medium rounded-xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all text-secondary cursor-pointer"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <ChevronDown size={16} />
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1 mb-6 text-secondary">
              <div className="flex flex-col gap-3">
                <div>
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    Description
                  </label>
                  <p className="text-xs text-slate-500 mt-1">Use the toolbar to format the project description.</p>
                </div>
                {renderRichTextToolbar(descriptionRef, selectionRef, "description")}
              </div>
              <div className="rounded-3xl border border-slate-200 bg-slate-50 shadow-sm">
                <div
                  ref={descriptionRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={() => handleRichTextInput(descriptionRef, selectionRef, "description")}
                  onBlur={() => handleRichTextInput(descriptionRef, selectionRef, "description")}
                  onFocus={() => saveEditorSelectionFor(descriptionRef, selectionRef)}
                  onMouseUp={() => saveEditorSelectionFor(descriptionRef, selectionRef)}
                  onKeyUp={() => saveEditorSelectionFor(descriptionRef, selectionRef)}
                  onPointerUp={() => saveEditorSelectionFor(descriptionRef, selectionRef)}
                  className="min-h-[200px] w-full px-4 py-4 text-sm rounded-3xl bg-transparent outline-none whitespace-pre-wrap"
                />
              </div>
            </div>

            <div className="space-y-1 mb-6 text-secondary">
              <div className="flex flex-col gap-3">
                <div>
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    Case Study (Optional)
                  </label>
                  <p className="text-xs text-slate-500 mt-1">Use the toolbar to format the case study.</p>
                </div>
                {renderRichTextToolbar(caseStudyRef, caseStudySelectionRef, "caseStudy")}
              </div>
              <div className="rounded-3xl border border-slate-200 bg-slate-50 shadow-sm">
                <div
                  ref={caseStudyRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={() => handleRichTextInput(caseStudyRef, caseStudySelectionRef, "caseStudy")}
                  onBlur={() => handleRichTextInput(caseStudyRef, caseStudySelectionRef, "caseStudy")}
                  onFocus={() => saveEditorSelectionFor(caseStudyRef, caseStudySelectionRef)}
                  onMouseUp={() => saveEditorSelectionFor(caseStudyRef, caseStudySelectionRef)}
                  onKeyUp={() => saveEditorSelectionFor(caseStudyRef, caseStudySelectionRef)}
                  onPointerUp={() => saveEditorSelectionFor(caseStudyRef, caseStudySelectionRef)}
                  className="min-h-[160px] w-full px-4 py-4 text-sm rounded-3xl bg-transparent outline-none whitespace-pre-wrap"
                />
              </div>
            </div>

            <div className="space-y-2 mb-6">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Platforms Used
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setEditingPortfolio({
                      ...editingPortfolio,
                      platforms: [...(editingPortfolio.platforms || []), ""],
                    })
                  }
                  className="text-xs font-black text-primary uppercase tracking-widest hover:underline"
                >
                  + Add Platform
                </button>
              </div>
              {editingPortfolio.platforms?.map((platform, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Web, Android, iOS"
                    value={platform}
                    onChange={(e) => {
                      const newPlatforms = [...(editingPortfolio.platforms || [])];
                      newPlatforms[idx] = e.target.value;
                      setEditingPortfolio({ ...editingPortfolio, platforms: newPlatforms });
                    }}
                    className="flex-grow px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none text-secondary"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setEditingPortfolio({
                        ...editingPortfolio,
                        platforms: editingPortfolio.platforms?.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-slate-300 hover:text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2 mb-6">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Technologies Used
                </label>
                <button
                  onClick={() =>
                    setEditingPortfolio({
                      ...editingPortfolio,
                      technologies: [...(editingPortfolio.technologies || []), ""],
                    })
                  }
                  className="text-xs font-black text-primary uppercase tracking-widest hover:underline"
                >
                  + Add Tech
                </button>
              </div>
              {editingPortfolio.technologies?.map((tech, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. React, TypeScript, NestJS, PostgreSQL"
                    value={tech}
                    onChange={(e) => {
                      const newTechs = [...(editingPortfolio.technologies || [])];
                      newTechs[idx] = e.target.value;
                      setEditingPortfolio({ ...editingPortfolio, technologies: newTechs });
                    }}
                    className="flex-grow px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none text-secondary"
                  />
                  <button
                    onClick={() =>
                      setEditingPortfolio({
                        ...editingPortfolio,
                        technologies: editingPortfolio.technologies?.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-slate-300 hover:text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2 mb-6">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Features
                </label>
                <button
                  onClick={() =>
                    setEditingPortfolio({
                      ...editingPortfolio,
                      features: [...(editingPortfolio.features || []), ""],
                    })
                  }
                  className="text-xs font-black text-primary uppercase tracking-widest hover:underline"
                >
                  + Add Feature
                </button>
              </div>
              {editingPortfolio.features?.map((feature, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Heading: Description"
                    value={feature}
                    onChange={(e) => {
                      const newFeatures = [...(editingPortfolio.features || [])];
                      newFeatures[idx] = e.target.value;
                      setEditingPortfolio({ ...editingPortfolio, features: newFeatures });
                    }}
                    className="flex-grow px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none text-secondary"
                  />
                  <button
                    onClick={() =>
                      setEditingPortfolio({
                        ...editingPortfolio,
                        features: editingPortfolio.features?.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-slate-300 hover:text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2 mb-6">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Results (Optional)
                </label>
                <button
                  onClick={() =>
                    setEditingPortfolio({
                      ...editingPortfolio,
                      results: [...(editingPortfolio.results || []), ""],
                    })
                  }
                  className="text-xs font-black text-primary uppercase tracking-widest hover:underline"
                >
                  + Add Result
                </button>
              </div>
              {editingPortfolio.results?.map((result, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Heading: Description"
                    value={result}
                    onChange={(e) => {
                      const newResults = [...(editingPortfolio.results || [])];
                      newResults[idx] = e.target.value;
                      setEditingPortfolio({ ...editingPortfolio, results: newResults });
                    }}
                    className="flex-grow px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none text-secondary"
                  />
                  <button
                    onClick={() =>
                      setEditingPortfolio({
                        ...editingPortfolio,
                        results: editingPortfolio.results?.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-slate-300 hover:text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2 mb-6 pt-6 border-t border-slate-200">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                Project Image
              </label>
              <div className="flex items-center gap-6">
                <div className="w-full h-40 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden">
                  {editingPortfolio.image ? (
                    <img src={editingPortfolio.image} className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon size={32} className="text-slate-200" />
                  )}
                </div>
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
                id="portfolio-image-upload"
              />
              <label
                htmlFor="portfolio-image-upload"
                className="inline-block bg-slate-100 text-slate-600 px-4 py-2 text-sm rounded-xl font-bold cursor-pointer hover:bg-slate-200 transition-all"
              >
                UPLOAD PROJECT IMAGE
              </label>
            </div>

            <div className="space-y-1 mb-6 text-secondary">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                Live Project Link (Optional)
              </label>
              <input
                type="url"
                placeholder="https://example.com"
                value={editingPortfolio.link || ""}
                onChange={(e) => setEditingPortfolio({ ...editingPortfolio, link: e.target.value })}
                className="w-full px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none text-secondary"
              />
            </div>
          </motion.div>
        ) : (
          <div className="hidden lg:block h-full">
            <div className="h-full min-h-[400px] border-2 border-dashed border-slate-100 rounded-xl flex flex-col items-center justify-center text-slate-300 p-10 text-center">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                <Plus size={40} className="text-slate-200" />
              </div>
              <p className="font-bold text-lg mb-2">Select a portfolio or create a new one</p>
              <p className="text-sm max-w-xs">
                Use the list on the left to manage portfolio projects shown on your website.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
