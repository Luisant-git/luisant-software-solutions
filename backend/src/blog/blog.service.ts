import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBlogDto, UpdateBlogDto } from './dto/create-blog.dto';

@Injectable()
export class BlogService {
  constructor(private prisma: PrismaService) {}

  private slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  private async ensureUniqueSlug(baseText: string, excludeId?: string): Promise<string> {
    const base = this.slugify(baseText) || `blog-${Date.now()}`;
    let candidate = base;
    let counter = 1;

    while (true) {
      const existing = await this.prisma.blog.findUnique({ where: { slug: candidate } });
      if (!existing || existing.id === excludeId) {
        return candidate;
      }
      candidate = `${base}-${counter}`;
      counter += 1;
    }
  }

  async create(adminId: string, dto: CreateBlogDto) {
    const slug = await this.ensureUniqueSlug(dto.slug?.trim() || dto.title);

    return this.prisma.blog.create({
      data: {
        title: dto.title,
        slug,
        excerpt: dto.excerpt,
        content: dto.content,
        author: dto.author?.trim() || 'Luisant Software Solutions',
        category: dto.category?.trim() || 'Technology',
        readTime: dto.readTime?.trim() || '5 min read',
        image: dto.image?.trim() || null,
        published: dto.published ?? false,
        adminId,
      },
    });
  }

  async findAll() {
    return this.prisma.blog.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAllPublic() {
    return this.prisma.blog.findMany({
      where: { published: true },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        content: true,
        author: true,
        category: true,
        readTime: true,
        image: true,
        published: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async findBySlug(slug: string) {
    const blog = await this.prisma.blog.findUnique({
      where: { slug },
    });

    if (!blog || !blog.published) {
      throw new NotFoundException('Blog post not found');
    }

    return blog;
  }

  async update(id: string, dto: UpdateBlogDto) {
    const existing = await this.prisma.blog.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Blog post not found');
    }

    const data: any = { ...dto };
    delete data.id;
    delete data.adminId;
    delete data.createdAt;
    delete data.updatedAt;

    if (dto.slug !== undefined || dto.title !== undefined) {
      const targetSlugSource = dto.slug?.trim() || dto.title || existing.title;
      data.slug = await this.ensureUniqueSlug(targetSlugSource, id);
    }

    if (dto.image !== undefined) {
      data.image = dto.image?.trim() || null;
    }

    return this.prisma.blog.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.blog.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Blog post not found');
    }

    return this.prisma.blog.delete({ where: { id } });
  }
}
