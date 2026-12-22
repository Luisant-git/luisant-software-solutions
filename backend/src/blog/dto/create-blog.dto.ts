import { IsString, IsOptional, IsNotEmpty, IsBoolean } from 'class-validator';

export class CreateBlogDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsOptional()
  slug?: string;

  @IsString()
  @IsNotEmpty()
  excerpt: string;

  @IsString()
  @IsNotEmpty()
  content: string;

  @IsString()
  @IsOptional()
  author?: string;

  @IsString()
  @IsOptional()
  category?: string;

  @IsString()
  @IsOptional()
  readTime?: string;

  @IsString()
  @IsOptional()
  image?: string | null;

  @IsString()
  @IsOptional()
  keywords?: string | null;

  @IsString()
  @IsOptional()
  metaDescription?: string | null;

  @IsBoolean()
  @IsOptional()
  published?: boolean;
}

export class UpdateBlogDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  slug?: string;

  @IsString()
  @IsOptional()
  excerpt?: string;

  @IsString()
  @IsOptional()
  content?: string;

  @IsString()
  @IsOptional()
  author?: string;

  @IsString()
  @IsOptional()
  category?: string;

  @IsString()
  @IsOptional()
  readTime?: string;

  @IsString()
  @IsOptional()
  image?: string | null;

  @IsString()
  @IsOptional()
  keywords?: string | null;

  @IsString()
  @IsOptional()
  metaDescription?: string | null;

  @IsBoolean()
  @IsOptional()
  published?: boolean;
}
