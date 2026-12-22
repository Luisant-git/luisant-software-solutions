import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, Calendar, Clock, User } from 'lucide-react';
import { blogApi, BlogPost } from '../lib/blogApi';

export default function BlogDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [blog, setBlog] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadBlog = async () => {
      try {
        setLoading(true);
        if (slug) {
          const data = await blogApi.getBySlug(slug);
          setBlog(data);
        }
      } catch (error) {
        console.error('Failed to load blog post:', error);
      } finally {
        setLoading(false);
      }
    };

    loadBlog();
  }, [slug]);

  useEffect(() => {
    if (!blog) return;

    const previousTitle = document.title;
    document.title = `${blog.title} | Luisant Software Solutions`;

    const setMetaTag = (name: string, content: string) => {
      let meta = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = name;
        document.head.appendChild(meta);
      }
      meta.content = content;
    };

    const descriptionText = (blog.metaDescription || blog.excerpt || '').trim();
    if (descriptionText) {
      setMetaTag('description', descriptionText);
    }

    if (blog.keywords?.trim()) {
      setMetaTag('keywords', blog.keywords.trim());
    }

    return () => {
      document.title = previousTitle;
    };
  }, [blog]);

  if (loading) {
    return (
      <div className="pt-32 pb-20 min-h-screen text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
        <p className="text-slate-600 mt-4">Loading article...</p>
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="pt-32 pb-20 min-h-screen text-center">
        <h2 className="text-3xl font-bold text-secondary mb-4">Blog Post Not Found</h2>
        <p className="text-slate-500 mb-8">The article you are looking for does not exist.</p>
        <Link to="/blog" className="text-primary font-bold hover:underline">
          Back to Blog
        </Link>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20 min-h-screen bg-white">
      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-primary mb-8 transition-colors"
        >
          <ArrowLeft size={16} /> Back to Blog
        </Link>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <span className="inline-block text-xs font-bold text-white bg-primary px-3 py-1 rounded-full uppercase tracking-widest mb-4">
            {blog.category}
          </span>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-secondary mb-6 leading-tight">
            {blog.title}
          </h1>

          <p className="text-lg text-slate-600 mb-6 leading-relaxed">{blog.excerpt}</p>

          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-500 font-medium pb-8 mb-8 border-b border-slate-100">
            <span className="inline-flex items-center gap-2">
              <User size={16} className="text-primary" /> {blog.author}
            </span>
            <span className="inline-flex items-center gap-2">
              <Clock size={16} className="text-primary" /> {blog.readTime}
            </span>
            <span className="inline-flex items-center gap-2">
              <Calendar size={16} className="text-primary" />{' '}
              {new Date(blog.createdAt).toLocaleDateString()}
            </span>
          </div>

          {blog.image && (
            <div className="mb-10 rounded-2xl overflow-hidden shadow-xl bg-slate-100">
              <img
                src={blog.image}
                alt={blog.slug || blog.title}
                className="w-full max-h-[500px] object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          )}

          <div
            className="prose prose-lg max-w-none text-slate-700 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: blog.content }}
          />
        </motion.div>
      </article>
    </div>
  );
}
