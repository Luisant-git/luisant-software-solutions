import React, { useEffect, useState } from 'react';
import { Plus, Save, Edit3, Trash2, ChevronLeft } from 'lucide-react';
import { blogApi, BlogCategory } from '../lib/blogApi';

export default function BlogCategoryAdmin() {
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await blogApi.getCategories();
      setCategories(data);
    } catch (err: any) {
      console.error('Failed to load blog categories:', err);
      setError(err?.message || 'Failed to load blog categories');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCategory = async () => {
    if (!categoryName.trim()) {
      alert('Please enter a category name.');
      return;
    }

    try {
      setLoading(true);
      if (editingCategoryId) {
        await blogApi.updateCategory(editingCategoryId, {
          name: categoryName.trim(),
        });
      } else {
        await blogApi.createCategory({
          name: categoryName.trim(),
        });
      }
      setCategoryName('');
      setEditingCategoryId(null);
      setShowEditor(false);
      await loadCategories();
    } catch (error: any) {
      alert(error.message || 'Failed to save blog category');
    } finally {
      setLoading(false);
    }
  };

  const handleEditCategory = (category: BlogCategory) => {
    setEditingCategoryId(category.id);
    setCategoryName(category.name);
    setShowEditor(true);
  };

  const handleCancelEdit = () => {
    setEditingCategoryId(null);
    setCategoryName('');
    setShowEditor(false);
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm('Delete this blog category?')) return;

    try {
      setLoading(true);
      await blogApi.deleteCategory(id);
      if (editingCategoryId === id) {
        handleCancelEdit();
      }
      await loadCategories();
    } catch (error: any) {
      alert(error.message || 'Failed to delete blog category');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 lg:gap-10">
      <div className={`lg:col-span-4 space-y-4 ${showEditor ? 'hidden lg:block' : 'block'}`}>
        <button
          type="button"
          onClick={() => {
            setEditingCategoryId(null);
            setCategoryName('');
            setShowEditor(true);
          }}
          className="w-full bg-slate-900 text-white py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2.5 hover:bg-slate-800 transition-all text-sm"
        >
          <Plus size={18} />
          ADD NEW BLOG CATEGORY
        </button>

        <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 shadow-sm max-h-[600px] overflow-y-auto">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">
            Existing Blog Categories
          </h3>
          {error ? (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">
              {error}
            </div>
          ) : loading && categories.length === 0 ? (
            <div className="text-center py-10 text-slate-400">Loading...</div>
          ) : categories.length === 0 ? (
            <div className="text-center py-10 text-slate-400 italic">
              No blog categories added yet.
            </div>
          ) : (
            <div className="space-y-4">
              {categories.map((category) => (
                <div
                  key={category.id}
                  className="flex items-center justify-between gap-4 p-4 bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-800 truncate">{category.name}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleEditCategory(category)}
                      className="inline-flex items-center justify-center h-8 w-8 rounded-full border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all"
                      title="Edit category"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(category.id)}
                      className="inline-flex items-center justify-center h-8 w-8 rounded-full border border-slate-200 bg-slate-50 text-red-600 hover:bg-red-50 hover:text-red-700 transition-all"
                      title="Delete category"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className={`lg:col-span-8 ${showEditor ? 'block' : 'hidden lg:block'}`}>
        {showEditor ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="lg:hidden p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>
                <div>
                  <h2 className="text-xl font-black text-secondary uppercase tracking-tight">
                    Blog Category Editor
                  </h2>
                  <p className="text-xs text-slate-400">
                    {editingCategoryId ? 'Update selected category' : 'Add a new blog category'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="px-4 py-2 rounded-2xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveCategory}
                  disabled={loading}
                  className="bg-primary text-white px-5 py-2.5 rounded-2xl font-bold text-sm flex items-center gap-2 hover:bg-opacity-90 transition-all disabled:opacity-50"
                >
                  <Save size={16} />
                  {editingCategoryId ? 'Update Category' : 'Add Category'}
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                  Category Name
                </label>
                <input
                  type="text"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  placeholder="Enter blog category name"
                  className="w-full px-4 py-3 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 text-secondary"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="hidden lg:flex h-full min-h-[400px] border-2 border-dashed border-slate-100 rounded-3xl flex-col items-center justify-center text-slate-300 p-10 text-center">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
              <Plus size={40} className="text-slate-200" />
            </div>
            <p className="font-bold text-lg mb-2">Select a category or create a new one</p>
            <p className="text-sm max-w-xs">
              Add and manage blog categories from the left column.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
