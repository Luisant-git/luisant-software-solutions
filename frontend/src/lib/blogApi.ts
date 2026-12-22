import { authApi } from './authApi';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  author: string;
  category: string;
  readTime: string;
  image?: string | null;
  keywords?: string | null;
  metaDescription?: string | null;
  published: boolean;
  adminId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BlogCategory {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export const BLOG_CATEGORIES = [
  'Technology',
  'Web Design',
  'Software Development',
  'Digital Marketing',
  'Business',
  'Product Updates',
] as const;

export const blogApi = {
  async getAll(): Promise<BlogPost[]> {
    const token = authApi.getToken();
    const response = await fetch(`${API_URL}/blog`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch blogs');
    }

    return response.json();
  },

  async getPublic(): Promise<BlogPost[]> {
    const response = await fetch(`${API_URL}/blog/public/all`);

    if (!response.ok) {
      throw new Error('Failed to fetch public blogs');
    }

    return response.json();
  },

  async getBySlug(slug: string): Promise<BlogPost> {
    const response = await fetch(`${API_URL}/blog/${slug}`);

    if (!response.ok) {
      throw new Error('Blog post not found');
    }

    return response.json();
  },

  async create(blog: Partial<BlogPost>): Promise<BlogPost> {
    const token = authApi.getToken();
    const response = await fetch(`${API_URL}/blog`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(blog),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'Failed to create blog');
    }

    return response.json();
  },

  async update(id: string, blog: Partial<BlogPost>): Promise<BlogPost> {
    const token = authApi.getToken();
    const response = await fetch(`${API_URL}/blog/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(blog),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'Failed to update blog');
    }

    return response.json();
  },

  async delete(id: string): Promise<void> {
    const token = authApi.getToken();
    const response = await fetch(`${API_URL}/blog/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to delete blog');
    }
  },

  async getCategories(): Promise<BlogCategory[]> {
    const token = authApi.getToken();
    const response = await fetch(`${API_URL}/blog/categories`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch blog categories');
    }

    return response.json();
  },

  async createCategory(category: { name: string }): Promise<BlogCategory> {
    const token = authApi.getToken();
    const response = await fetch(`${API_URL}/blog/categories`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(category),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'Failed to create blog category');
    }

    return response.json();
  },

  async updateCategory(id: string, category: { name: string }): Promise<BlogCategory> {
    const token = authApi.getToken();
    const response = await fetch(`${API_URL}/blog/categories/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(category),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'Failed to update blog category');
    }

    return response.json();
  },

  async deleteCategory(id: string): Promise<void> {
    const token = authApi.getToken();
    const response = await fetch(`${API_URL}/blog/categories/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to delete blog category');
    }
  },
};
