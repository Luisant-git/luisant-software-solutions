import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Plus,
  Trash2,
  Save,
  Edit3,
  ChevronLeft,
  ChevronDown,
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Link2,
  FileText,
} from 'lucide-react';
import { blogApi, BlogPost, BLOG_CATEGORIES } from '../lib/blogApi';
import { uploadApi } from '../lib/uploadApi';

export default function BlogAdmin() {
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<string[]>([...BLOG_CATEGORIES]);
  const [editingBlog, setEditingBlog] = useState<Partial<BlogPost> | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const contentRef = useRef<HTMLDivElement | null>(null);
  const selectionRef = useRef<Range | null>(null);

  useEffect(() => {
    loadBlogs();
    loadCategories();
  }, []);

  useEffect(() => {
    const onSelectionChange = () => {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return;
      const range = selection.getRangeAt(0);
      if (contentRef.current?.contains(selection.anchorNode)) {
        selectionRef.current = range.cloneRange();
      }
    };

    document.addEventListener('selectionchange', onSelectionChange);
    return () => document.removeEventListener('selectionchange', onSelectionChange);
  }, []);

  useEffect(() => {
    if (!contentRef.current) return;
    if (!editingBlog) {
      contentRef.current.innerHTML = '';
      return;
    }

    const html = editingBlog.content || '<p><br></p>';
    if (contentRef.current.innerHTML !== html) {
      contentRef.current.innerHTML = html;
    }
  }, [editingBlog?.id, !!editingBlog]);

  const loadBlogs = async () => {
    try {
      setLoading(true);
      const data = await blogApi.getAll();
      setBlogs(data);
    } catch (error) {
      console.error('Failed to load blogs:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await blogApi.getCategories();
      if (data.length > 0) {
        setCategories(data.map((c) => c.name));
      } else {
        setCategories([...BLOG_CATEGORIES]);
      }
    } catch (error) {
      console.error('Failed to load blog categories:', error);
    }
  };

  const saveSelection = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    if (contentRef.current?.contains(selection.anchorNode)) {
      selectionRef.current = range.cloneRange();
    }
  };

  const execCommand = (command: string, value?: string) => {
    if (!contentRef.current) return;
    contentRef.current.focus();
    document.execCommand('formatBlock', false, 'p');

    if (command === 'createLink') {
      if (selectionRef.current) {
        const selection = window.getSelection();
        if (selection) {
          selection.removeAllRanges();
          selection.addRange(selectionRef.current);
        }
      }
      const url = window.prompt('Enter URL', 'https://');
      if (!url) return;
      document.execCommand('createLink', false, url);
    } else {
      document.execCommand(command, false, value ?? null);
    }

    const html = contentRef.current.innerHTML;
    setEditingBlog((prev) => (prev ? { ...prev, content: html } : prev));
  };

  const handleContentInput = () => {
    if (!contentRef.current || !editingBlog) return;
    const html = contentRef.current.innerHTML;
    setEditingBlog({ ...editingBlog, content: html });
    saveSelection();
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingBlog) return;
    try {
      setUploadingImage(true);
      const result = await uploadApi.uploadFile(file);
      setEditingBlog({ ...editingBlog, image: result.url });
    } catch (error: any) {
      alert(error.message || 'Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async () => {
    if (!editingBlog?.title?.trim() || !editingBlog?.excerpt?.trim()) {
      alert('Please enter both Title and Excerpt');
      return;
    }

    const latestContent = contentRef.current?.innerHTML || editingBlog.content || '';
    const plainContent = latestContent.replace(/<[^>]+>/g, '').trim();
    if (!plainContent) {
      alert('Please enter blog Content');
      return;
    }

    try {
      setLoading(true);
      const payload = {
        title: editingBlog.title.trim(),
        slug: editingBlog.slug?.trim() || undefined,
        excerpt: editingBlog.excerpt.trim(),
        content: latestContent,
        author: editingBlog.author?.trim() || 'Luisant Software Solutions',
        category: editingBlog.category || BLOG_CATEGORIES[0],
        readTime: editingBlog.readTime?.trim() || '5 min read',
        image: editingBlog.image?.trim() || null,
        keywords: editingBlog.keywords?.trim() || null,
        metaDescription: editingBlog.metaDescription?.trim() || null,
        published: Boolean(editingBlog.published),
      };

      if (editingBlog.id) {
        await blogApi.update(editingBlog.id, payload);
      } else {
        await blogApi.create(payload);
      }

      setEditingBlog(null);
      await loadBlogs();
    } catch (error: any) {
      alert(error.message || 'Failed to save blog');
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePublished = async (blog: BlogPost) => {
    try {
      setLoading(true);
      await blogApi.update(blog.id, { published: !blog.published });
      await loadBlogs();
    } catch (error: any) {
      alert(error.message || 'Failed to update publish status');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this blog post?')) return;
    try {
      setLoading(true);
      await blogApi.delete(id);
      if (editingBlog?.id === id) {
        setEditingBlog(null);
      }
      await loadBlogs();
    } catch (error: any) {
      alert(error.message || 'Failed to delete blog');
    } finally {
      setLoading(false);
    }
  };

  const publishedCount = blogs.filter((b) => b.published).length;
  const draftCount = blogs.length - publishedCount;

  return (
    <div className="grid lg:grid-cols-12 gap-6 lg:gap-10">
      {/* Left Sidebar: Add + Existing Blogs */}
      <div className={`lg:col-span-4 space-y-4 ${editingBlog ? 'hidden lg:block' : 'block'}`}>
        <button
          onClick={() =>
            setEditingBlog({
              id: '',
              title: '',
              slug: '',
              excerpt: '',
              content: '',
              author: 'Luisant Software Solutions',
              category: categories[0] || BLOG_CATEGORIES[0],
              readTime: '5 min read',
              image: '',
              keywords: '',
              metaDescription: '',
              published: false,
            })
          }
          disabled={loading}
          className="w-full bg-slate-900 text-white py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2.5 hover:bg-slate-800 transition-all disabled:opacity-50 text-sm"
        >
          <Plus size={18} />
          ADD NEW BLOG
        </button>

        <div className="bg-slate-50 p-6 rounded-xl border border-slate-100 space-y-2 max-h-[600px] overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">
              Existing Blogs
            </h3>
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                Published: {publishedCount}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                Draft: {draftCount}
              </span>
            </div>
          </div>

          {loading && blogs.length === 0 && (
            <div className="text-center py-10 text-slate-400">Loading...</div>
          )}
          {!loading && blogs.length === 0 && (
            <div className="text-center py-10 text-slate-400 italic">No blogs added yet.</div>
          )}

          {blogs.map((blog) => (
            <div
              key={blog.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white rounded-3xl border border-slate-100 shadow-sm transition-all hover:shadow-md"
            >
              <div className="min-w-0">
                <div className="font-bold text-secondary truncate">{blog.title}</div>
                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                  <span className="text-xs text-slate-400">{blog.category}</span>
                  <button
                    type="button"
                    onClick={() => handleTogglePublished(blog)}
                    disabled={loading}
                    title="Click to toggle Published / Draft"
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider transition-colors ${
                      blog.published
                        ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                        : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                    }`}
                  >
                    {blog.published ? 'Published' : 'Draft'}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                <button
                  onClick={() => setEditingBlog({ ...blog })}
                  className="inline-flex items-center justify-center h-8 w-8 rounded-full border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all"
                  title="Edit blog"
                >
                  <Edit3 size={15} />
                </button>
                <button
                  onClick={() => handleDelete(blog.id)}
                  className="inline-flex items-center justify-center h-8 w-8 rounded-full border border-slate-200 bg-slate-50 text-red-600 hover:bg-red-50 hover:text-red-700 transition-all"
                  title="Delete blog"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Column: Inline Blog Editor */}
      <div className={`lg:col-span-8 ${!editingBlog ? 'hidden lg:block' : 'block'}`}>
        {editingBlog ? (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white border-2 border-primary/10 rounded-xl px-4 pb-6 sm:px-6 sm:pb-6 pt-0 shadow-2xl max-h-[80vh] overflow-y-auto"
          >
            <div className="sticky top-0 bg-white pt-4 sm:pt-6 pb-4 mb-6 border-b border-slate-100 z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 -mx-4 px-4 sm:-mx-6 sm:px-6">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setEditingBlog(null)}
                  className="lg:hidden p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>
                <h2 className="text-xl font-black text-secondary uppercase tracking-tight italic">
                  Blog Editor
                </h2>
              </div>
              <button
                onClick={handleSave}
                disabled={loading || uploadingImage}
                className="bg-primary text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-opacity-90 transition-all shadow-lg shadow-primary/20 disabled:opacity-50 text-sm"
              >
                <Save size={16} /> {loading ? 'SAVING...' : 'SAVE BLOG'}
              </button>
            </div>

            <div className="space-y-5 text-secondary">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    Title
                  </label>
                  <input
                    type="text"
                    placeholder="Enter blog title"
                    value={editingBlog.title || ''}
                    onChange={(e) => {
                      const nextTitle = e.target.value;
                      setEditingBlog({
                        ...editingBlog,
                        title: nextTitle,
                        slug:
                          editingBlog.id || editingBlog.slug
                            ? editingBlog.slug
                            : nextTitle
                                .toLowerCase()
                                .trim()
                                .replace(/[^a-z0-9]+/g, '-')
                                .replace(/(^-|-$)/g, ''),
                      });
                    }}
                    className="w-full px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    URL Slug
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. my-blog-post"
                    value={editingBlog.slug || ''}
                    onChange={(e) =>
                      setEditingBlog({
                        ...editingBlog,
                        slug: e.target.value.toLowerCase().replace(/\s+/g, '-'),
                      })
                    }
                    className="w-full px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Excerpt
                </label>
                <textarea
                  rows={3}
                  placeholder="Brief summary shown on the blog card"
                  value={editingBlog.excerpt || ''}
                  onChange={(e) => setEditingBlog({ ...editingBlog, excerpt: e.target.value })}
                  className="w-full px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Content
                </label>
                <div className="flex flex-wrap items-center gap-2 rounded-3xl bg-slate-100 p-2">
                  <select
                    onMouseDown={saveSelection}
                    onChange={(e) => execCommand('fontSize', e.target.value)}
                    defaultValue="3"
                    className="h-10 rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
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
                      saveSelection();
                    }}
                    onClick={() => execCommand('formatBlock', '<h1>')}
                    className="h-10 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all"
                  >
                    H1
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      saveSelection();
                    }}
                    onClick={() => execCommand('formatBlock', '<h2>')}
                    className="h-10 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all"
                  >
                    H2
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      saveSelection();
                    }}
                    onClick={() => execCommand('formatBlock', '<h3>')}
                    className="h-10 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all"
                  >
                    H3
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      saveSelection();
                    }}
                    onClick={() => execCommand('formatBlock', '<p>')}
                    className="h-10 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all"
                  >
                    Normal
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      saveSelection();
                    }}
                    onClick={() => execCommand('bold')}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
                    title="Bold"
                  >
                    <Bold size={16} />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      saveSelection();
                    }}
                    onClick={() => execCommand('italic')}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
                    title="Italic"
                  >
                    <Italic size={16} />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      saveSelection();
                    }}
                    onClick={() => execCommand('underline')}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
                    title="Underline"
                  >
                    <u className="text-lg">U</u>
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      saveSelection();
                    }}
                    onClick={() => execCommand('justifyLeft')}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
                    title="Align left"
                  >
                    <AlignLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      saveSelection();
                    }}
                    onClick={() => execCommand('justifyCenter')}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
                    title="Align center"
                  >
                    <AlignCenter size={16} />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      saveSelection();
                    }}
                    onClick={() => execCommand('justifyRight')}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
                    title="Align right"
                  >
                    <AlignRight size={16} />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      saveSelection();
                    }}
                    onClick={() => execCommand('justifyFull')}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
                    title="Justify"
                  >
                    <AlignJustify size={16} />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      saveSelection();
                    }}
                    onClick={() => execCommand('insertUnorderedList')}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
                    title="Bullet list"
                  >
                    <List size={16} />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      saveSelection();
                    }}
                    onClick={() => execCommand('insertOrderedList')}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
                    title="Numbered list"
                  >
                    <ListOrdered size={16} />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      saveSelection();
                    }}
                    onClick={() => execCommand('createLink')}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-200 transition-all"
                    title="Insert hyperlink"
                  >
                    <Link2 size={16} />
                  </button>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-slate-50 shadow-sm">
                  <div
                    ref={contentRef}
                    contentEditable
                    suppressContentEditableWarning
                    onInput={handleContentInput}
                    onBlur={handleContentInput}
                    onFocus={saveSelection}
                    onMouseUp={saveSelection}
                    onKeyUp={saveSelection}
                    className="min-h-[200px] w-full px-4 py-4 text-sm rounded-3xl bg-transparent outline-none whitespace-pre-wrap"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    Author
                  </label>
                  <input
                    type="text"
                    value={editingBlog.author || ''}
                    onChange={(e) => setEditingBlog({ ...editingBlog, author: e.target.value })}
                    className="w-full px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    Category
                  </label>
                  <div className="relative">
                    <select
                      value={editingBlog.category || categories[0] || BLOG_CATEGORIES[0]}
                      onChange={(e) => setEditingBlog({ ...editingBlog, category: e.target.value })}
                      className="w-full appearance-none px-4 py-2 pr-10 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                      {Array.from(
                        new Set([
                          ...categories,
                          ...(editingBlog.category ? [editingBlog.category] : []),
                        ])
                      ).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={16}
                      className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    Read Time
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 5 min read"
                    value={editingBlog.readTime || ''}
                    onChange={(e) => setEditingBlog({ ...editingBlog, readTime: e.target.value })}
                    className="w-full px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    SEO Keywords
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. keyword1, keyword2, keyword3"
                    value={editingBlog.keywords || ''}
                    onChange={(e) => setEditingBlog({ ...editingBlog, keywords: e.target.value })}
                    className="w-full px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    Meta Description
                  </label>
                  <input
                    type="text"
                    placeholder="Short summary for search engines"
                    value={editingBlog.metaDescription || ''}
                    onChange={(e) =>
                      setEditingBlog({ ...editingBlog, metaDescription: e.target.value })
                    }
                    className="w-full px-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest block">
                  Featured Image
                </label>
                <div className="flex flex-wrap items-center gap-4">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    id="blog-image-upload"
                  />
                  <label
                    htmlFor="blog-image-upload"
                    className="inline-block bg-slate-100 text-slate-600 px-4 py-2 text-sm rounded-xl font-bold cursor-pointer hover:bg-slate-200 transition-all"
                  >
                    {uploadingImage ? 'UPLOADING...' : 'UPLOAD BLOG IMAGE'}
                  </label>
                  {editingBlog.image && (
                    <div className="w-28 h-16 rounded-xl overflow-hidden border border-slate-200">
                      <img
                        src={editingBlog.image}
                        alt="Blog preview"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 text-sm font-bold text-secondary cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={Boolean(editingBlog.published)}
                  onChange={(e) => setEditingBlog({ ...editingBlog, published: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary"
                />
                Published (Show on Blog page)
              </label>
            </div>
          </motion.div>
        ) : (
          <div className="hidden lg:block h-full">
            <div className="h-full min-h-[400px] border-2 border-dashed border-slate-100 rounded-xl flex flex-col items-center justify-center text-slate-300 p-10 text-center">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                <FileText size={36} className="text-slate-200" />
              </div>
              <p className="font-bold text-lg mb-2">Select a blog post or create a new one</p>
              <p className="text-sm max-w-xs">
                Use the list on the left to manage blog articles shown on your website.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
