/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useParams, Link } from "react-router-dom";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { portfolioApi, Portfolio, getCategoryName, getStatusLabelStyle } from "../lib/portfolioApi";
import { ArrowRight, ExternalLink } from "lucide-react";

export default function PortfolioDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPortfolio = async () => {
      try {
        setLoading(true);
        if (slug) {
          const data = await portfolioApi.getBySlug(slug);
          setPortfolio(data);
        }
      } catch (error) {
        console.error("Failed to load portfolio:", error);
      } finally {
        setLoading(false);
      }
    };

    loadPortfolio();
  }, [slug]);

  // Function to safely render HTML content
  const createMarkup = (html: string) => {
    // Clean up common issues in the HTML
    let cleanedHtml = html;
    
    // Remove empty paragraphs
    cleanedHtml = cleanedHtml.replace(/<p>\s*<\/p>/g, '');
    cleanedHtml = cleanedHtml.replace(/<p><br\s*\/?><\/p>/g, '');
    
    // Fix nested paragraphs
    const fixNestedPTags = (html: string): string => {
      let previousHtml = '';
      let currentHtml = html;
      
      // Keep removing nested p tags until no more changes
      while (previousHtml !== currentHtml) {
        previousHtml = currentHtml;
        // Remove p tags that are directly inside other p tags
        currentHtml = currentHtml.replace(/<p>([^<]*<p>.*?<\/p>[^<]*)<\/p>/gs, '$1');
        // Remove p tags that wrap block elements
        currentHtml = currentHtml.replace(/<p>(<div>|<ul>|<ol>|<h[1-6]>)/gi, '$1');
        currentHtml = currentHtml.replace(/(<\/div>|<\/ul>|<\/ol>|<\/h[1-6]>)<\/p>/gi, '$1');
      }
      
      return currentHtml;
    };
    
    cleanedHtml = fixNestedPTags(cleanedHtml);
    
    // Fix malformed list items
    cleanedHtml = cleanedHtml.replace(/<p><ol>/g, '<ol>');
    cleanedHtml = cleanedHtml.replace(/<\/ol><\/p>/g, '</ol>');
    cleanedHtml = cleanedHtml.replace(/<p><ul>/g, '<ul>');
    cleanedHtml = cleanedHtml.replace(/<\/ul><\/p>/g, '</ul>');
    
    // Fix font size attributes - convert to inline styles
    cleanedHtml = cleanedHtml.replace(/<font size="([1-7])">/g, (match, size) => {
      const fontSizeMap: Record<string, string> = {
        '1': '10px',
        '2': '12px',
        '3': '14px',
        '4': '16px',
        '5': '18px',
        '6': '20px',
        '7': '24px'
      };
      return `<span style="font-size: ${fontSizeMap[size] || '14px'};">`;
    });
    cleanedHtml = cleanedHtml.replace(/<\/font>/g, '</span>');
    
    // Ensure proper heading structure
    cleanedHtml = cleanedHtml.replace(/<p><h([1-6])>/g, '<h$1>');
    cleanedHtml = cleanedHtml.replace(/<\/h([1-6])><\/p>/g, '</h$1>');
    
    // Clean up empty spans
    cleanedHtml = cleanedHtml.replace(/<span style="[^"]*"><\/span>/g, '');
    
    // Ensure content is wrapped in div for proper rendering
    cleanedHtml = `<div class="prose-content">${cleanedHtml}</div>`;
    
    return { __html: cleanedHtml };
  };

  const renderHighlightedText = (text: string) => {
    const colonIdx = text.indexOf(":");
    if (colonIdx > 0 && text[colonIdx + 1] !== "/") {
      const heading = text.slice(0, colonIdx + 1);
      const rest = text.slice(colonIdx + 1);
      return (
        <>
          <strong className="font-bold text-secondary">{heading}</strong>
          {rest}
        </>
      );
    }
    return text;
  };

  if (loading) {
    return (
      <div className="pt-32 pb-20 min-h-screen text-center">
        <div className="inline-block">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
        <p className="text-slate-600 mt-4">Loading portfolio...</p>
      </div>
    );
  }

  if (!portfolio) {
    return (
      <div className="pt-32 pb-20 min-h-screen text-center">
        <h2 className="text-3xl font-bold text-secondary mb-4">
          Portfolio Not Found
        </h2>
        <p className="text-slate-500 mb-8">
          The portfolio you're looking for doesn't exist.
        </p>
        <Link to="/portfolio" className="text-primary font-bold hover:underline">
          Back to Portfolio
        </Link>
      </div>
    );
  }

  return (
    <div className="pt-16 min-h-screen bg-white">
      {/* Hero Section with Image */}
      <section className="relative h-96 sm:h-[500px] lg:h-[600px] overflow-hidden bg-slate-100">
        <img
          src={portfolio.image}
          alt={portfolio.title}
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

        {/* Overlay Content */}
        <div className="absolute inset-0 flex items-end">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full pb-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="inline-block text-xs font-bold text-white bg-primary px-3 py-1 rounded-full uppercase tracking-widest">
                  {getCategoryName(portfolio.category)}
                </span>
                {portfolio.statusLabel && (
                  <span
                    className={`inline-block text-xs font-bold px-3 py-1 rounded-full uppercase tracking-widest shadow-sm ${getStatusLabelStyle(
                      portfolio.statusLabel
                    )}`}
                  >
                    {portfolio.statusLabel}
                  </span>
                )}
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">
                {portfolio.title}
              </h1>
              {portfolio.clientName?.trim() && (
                <p className="text-lg text-slate-200">
                  Client: <span className="font-semibold">{portfolio.clientName}</span>
                </p>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Content Section */}
      <section className="py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-3 gap-12">
            {/* Main Content */}
            <div className="lg:col-span-2">
              {/* Description */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="mb-12"
              >
                <h2 className="text-2xl sm:text-3xl font-bold text-secondary mb-6">
                  Project Overview
                </h2>
                {/* Use dangerouslySetInnerHTML with cleaned HTML */}
                <div 
                  className="prose prose-lg max-w-none text-slate-600"
                  dangerouslySetInnerHTML={createMarkup(portfolio.description)}
                />
              </motion.div>

              {/* Case Study */}
              {portfolio.caseStudy?.trim() && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className="mb-12"
                >
                  <h2 className="text-2xl sm:text-3xl font-bold text-secondary mb-6">
                    Case Study
                  </h2>
                  <div
                    className="prose prose-lg max-w-none text-slate-600"
                    dangerouslySetInnerHTML={createMarkup(portfolio.caseStudy)}
                  />
                </motion.div>
              )}

              {/* Features */}
              {portfolio.features && portfolio.features.filter(f => f.trim() !== "").length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className="mb-12"
                >
                  <h2 className="text-2xl sm:text-3xl font-bold text-secondary mb-6">
                    Key Features
                  </h2>
                  <ul className="space-y-4">
                    {portfolio.features.filter(f => f.trim() !== "").map((feature, i) => (
                      <motion.li
                        key={i}
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.1 }}
                        viewport={{ once: true }}
                        className="flex items-start gap-4"
                      >
                        <div className="w-6 h-6 rounded-lg bg-primary flex items-center justify-center text-white mt-1 shrink-0">
                          <span className="text-sm font-bold">✓</span>
                        </div>
                        <span className="text-slate-600 text-lg leading-relaxed">
                          {renderHighlightedText(feature)}
                        </span>
                      </motion.li>
                    ))}
                  </ul>
                </motion.div>
              )}

              {/* Results */}
              {portfolio.results && portfolio.results.filter(r => r.trim() !== "").length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className="mb-12"
                >
                  <h2 className="text-2xl sm:text-3xl font-bold text-secondary mb-6">
                    Results & Outcomes
                  </h2>
                  <div className="grid sm:grid-cols-2 gap-6">
                    {portfolio.results.filter(r => r.trim() !== "").map((result, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        viewport={{ once: true }}
                        className="relative group"
                      >
                        <div className="absolute inset-0 bg-gradient-to-br from-primary to-primary/60 rounded-lg blur-sm opacity-20 group-hover:opacity-30 transition-opacity" />
                        <div className="relative bg-white p-6 rounded-lg border-2 border-primary/20 hover:border-primary/40 transition-all shadow-lg hover:shadow-xl">
                          <div className="flex items-start gap-4">
                            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-white font-bold text-lg shrink-0 shadow-lg">
                              {i + 1}
                            </div>
                            <p className="text-slate-700 text-base leading-relaxed font-medium pt-1">
                              {renderHighlightedText(result)}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Gallery */}
              {portfolio.images && portfolio.images.filter(img => img.trim() !== "").length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className="mb-12"
                >
                  <h2 className="text-2xl sm:text-3xl font-bold text-secondary mb-6">
                    Project Gallery
                  </h2>
                  <div className="grid sm:grid-cols-2 gap-6">
                    {portfolio.images.filter(img => img.trim() !== "").map((image, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, scale: 0.9 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        transition={{ delay: i * 0.1 }}
                        viewport={{ once: true }}
                        className="rounded-xl overflow-hidden shadow-lg"
                      >
                        <img
                          src={image}
                          alt={`${portfolio.title} - Image ${i + 1}`}
                          className="w-full h-64 object-cover hover:scale-110 transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-1">
              {((portfolio.platforms && portfolio.platforms.filter(p => p.trim() !== "").length > 0) ||
                (portfolio.technologies && portfolio.technologies.filter(t => t.trim() !== "").length > 0) ||
                portfolio.link?.trim()) && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className="bg-slate-50 p-8 rounded-xl border border-slate-100 mb-8 sticky top-24"
                >
                  {portfolio.platforms && portfolio.platforms.filter(p => p.trim() !== "").length > 0 && (
                    <div className={`${portfolio.technologies?.some(t => t.trim() !== "") ? "mb-8 pb-8 border-b border-slate-200" : ""}`}>
                      <h3 className="text-lg font-bold text-secondary mb-6">
                        Platforms Used
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {portfolio.platforms.filter(p => p.trim() !== "").map((platform, i) => (
                          <span
                            key={i}
                            className="text-xs font-semibold text-teal-700 bg-teal-500/10 px-3 py-1.5 rounded-lg"
                          >
                            {platform}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {portfolio.technologies && portfolio.technologies.filter(t => t.trim() !== "").length > 0 && (
                    <>
                      <h3 className="text-lg font-bold text-secondary mb-6">
                        Technologies Used
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {portfolio.technologies.filter(t => t.trim() !== "").map((tech, i) => (
                          <span
                            key={i}
                            className="text-xs font-semibold text-primary bg-primary/10 px-3 py-1.5 rounded-lg"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </>
                  )}

                  {/* Live Link */}
                  {portfolio.link?.trim() && (
                    <div className={`mt-8 ${portfolio.technologies && portfolio.technologies.filter(t => t.trim() !== "").length > 0 ? "pt-8 border-t border-slate-200" : ""}`}>
                      <a
                        href={portfolio.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-primary font-bold hover:gap-3 transition-all group"
                      >
                        Visit Live Project
                        <ExternalLink size={16} className="group-hover:translate-x-1 transition-transform" />
                      </a>
                    </div>
                  )}

                  {/* CTA */}
                  <div className={`mt-8 ${portfolio.link?.trim() || (portfolio.technologies && portfolio.technologies.filter(t => t.trim() !== "").length > 0) ? "pt-8 border-t border-slate-200" : ""}`}>
                    <Link
                      to="/customer-enquiry-form"
                      className="block w-full bg-primary text-white py-3 rounded-lg font-bold text-center hover:bg-opacity-90 transition-all active:scale-95"
                    >
                      Start Similar Project
                    </Link>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Custom styles for rich text content */}
      <style>{`
        .prose-content {
          max-width: 100%;
        }
        .prose-content h1 {
          font-size: 2.5rem;
          font-weight: 700;
          margin-top: 1.5rem;
          margin-bottom: 1rem;
          color: #1e293b;
        }
        .prose-content h2 {
          font-size: 2rem;
          font-weight: 700;
          margin-top: 1.5rem;
          margin-bottom: 1rem;
          color: #1e293b;
        }
        .prose-content h3 {
          font-size: 1.5rem;
          font-weight: 600;
          margin-top: 1.25rem;
          margin-bottom: 0.75rem;
          color: #1e293b;
        }
        .prose-content p {
          margin-bottom: 1rem;
          line-height: 1.75;
        }
        .prose-content ul, .prose-content ol {
          margin-bottom: 1rem;
          padding-left: 1.5rem;
        }
        .prose-content ul {
          list-style-type: disc;
        }
        .prose-content ol {
          list-style-type: decimal;
        }
        .prose-content li {
          margin-bottom: 0.5rem;
          line-height: 1.75;
        }
        .prose-content strong, .prose-content b {
          font-weight: 700;
          color: #0f172a;
        }
        .prose-content em, .prose-content i {
          font-style: italic;
        }
        .prose-content u {
          text-decoration: underline;
        }
        .prose-content a {
          color: #2563eb;
          text-decoration: underline;
        }
        .prose-content a:hover {
          color: #1d4ed8;
        }
        .prose-content img {
          max-width: 100%;
          height: auto;
          border-radius: 0.5rem;
          margin: 1rem 0;
        }
        .prose-content blockquote {
          border-left: 4px solid #e2e8f0;
          padding-left: 1rem;
          font-style: italic;
          margin: 1rem 0;
          color: #475569;
        }
        .prose-content code {
          background-color: #f1f5f9;
          padding: 0.2rem 0.4rem;
          border-radius: 0.25rem;
          font-family: monospace;
          font-size: 0.875em;
        }
        .prose-content pre {
          background-color: #1e293b;
          color: #e2e8f0;
          padding: 1rem;
          border-radius: 0.5rem;
          overflow-x: auto;
          margin: 1rem 0;
        }
        .prose-content pre code {
          background-color: transparent;
          color: inherit;
          padding: 0;
        }
      `}</style>
    </div>
  );
}