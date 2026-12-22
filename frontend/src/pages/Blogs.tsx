import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, FileText } from 'lucide-react';
import { blogApi, BlogPost } from '../lib/blogApi';
import PromoBar from '../components/PromoBar';
import CategoryFilter from '../components/CategoryFilter';

export default function Blogs() {
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBlogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await blogApi.getPublic();
      setBlogs(data.filter((b) => b.published));
    } catch (err) {
      console.error('Failed to load blogs:', err);
      setError('Failed to load blog posts. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBlogs();
  }, []);

  const categories = Array.from(
    new Set(blogs.map((b) => b.category).filter(Boolean))
  ).sort();

  const filteredBlogs =
    activeCategory === 'All'
      ? blogs
      : blogs.filter((b) => b.category === activeCategory);

  if (loading) {
    return (
      <div className="pt-32 pb-20 min-h-screen text-center">
        <div className="inline-block">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
        </div>
        <p className="text-slate-600 mt-4">Loading blogs...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pt-32 pb-20 min-h-screen text-center">
        <h2 className="text-3xl font-bold text-red-500 mb-4">
          Oops! Something went wrong
        </h2>
        <p className="text-slate-500 mb-8 max-w-md mx-auto">{error}</p>
        <button
          onClick={loadBlogs}
          className="bg-primary text-white font-bold py-2 px-6 rounded-full hover:bg-opacity-90 transition-all active:scale-95 shadow-lg shadow-primary/20"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="pt-16 min-h-screen bg-white">
      {/* CTA Strip */}
      <PromoBar />

      {/* Header Section */}
      <section className="py-8 lg:py-12 bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-secondary mb-4">
              Our Blog
            </h1>
            <p className="text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Latest updates, engineering insights, and technology guides from Luisant Software Solutions
            </p>
          </motion.div>
        </div>
      </section>

      {/* Blog Section */}
      <section className="pt-6 pb-10 lg:pt-8 lg:pb-14 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {categories.length > 0 && (
            <CategoryFilter
              categories={categories}
              activeCategory={activeCategory}
              onCategoryChange={setActiveCategory}
            />
          )}

          {filteredBlogs.length > 0 ? (
            <motion.div
              layout
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            >
              {filteredBlogs.map((blog, index) => (
                <motion.div
                  key={blog.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  viewport={{ once: true }}
                  className="group bg-white rounded-xl overflow-hidden border border-slate-100 shadow-lg hover:shadow-2xl transition-all hover:-translate-y-2 flex flex-col"
                >
                  <Link to={`/blog/${blog.slug}`} className="flex flex-col h-full">
                    <div className="relative overflow-hidden w-full h-52 bg-slate-100">
                      {blog.image ? (
                        <img
                          src={blog.image}
                          alt={blog.slug || blog.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                          <FileText size={40} />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>

                    <div className="p-6 flex flex-col flex-grow">
                      <span className="text-xs font-semibold text-primary mb-2">
                        {blog.category}
                      </span>

                      <h3 className="text-lg sm:text-xl font-bold text-secondary mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                        {blog.title}
                      </h3>

                      <p className="text-slate-500 text-sm mb-5 line-clamp-2 leading-relaxed flex-grow">
                        {blog.excerpt}
                      </p>

                      <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-4">
                        <span className="truncate">{blog.author}</span>
                        <span className="shrink-0">
                          {new Date(blog.createdAt).toLocaleDateString('en-US', {
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>

                      <div className="inline-flex items-center gap-1.5 text-primary font-semibold text-sm hover:gap-2.5 transition-all group/btn">
                        Read More
                        <ArrowRight size={15} className="group-hover/btn:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <p className="text-slate-500 text-lg">
                {blogs.length === 0
                  ? 'Blog posts will be available soon.'
                  : 'No blog posts found in this category.'}
              </p>
            </motion.div>
          )}

          {blogs.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center mt-12"
            >
              <p className="text-slate-600 font-medium">
                Showing {filteredBlogs.length} of {blogs.length} articles
              </p>
            </motion.div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 lg:py-24 bg-secondary text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl sm:text-4xl font-bold mb-6">
              Ready to Build Your Next Project?
            </h2>
            <p className="text-lg text-slate-300 mb-8 max-w-2xl mx-auto">
              Let&apos;s discuss how Luisant Software Solutions can help your business grow with modern web and software solutions.
            </p>
            <Link
              to="/contact-us"
              className="inline-block bg-primary text-white font-bold py-3 px-8 rounded-lg hover:bg-primary/90 transition-colors"
            >
              Contact Us
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
