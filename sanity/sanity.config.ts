import { loadEnvConfig } from '@next/env';
import path from 'node:path';
loadEnvConfig(path.resolve(process.cwd(), '..'));
import { structure,postActions } from '../lib/richBlog/StudioActions';
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { blogPattern } from './schemas/postBody';
import post from './schemas/post';
import category from './schemas/category';
import tag from './schemas/tag';
import '../lib/richBlog/rich-blog.css';
export default defineConfig({
  document:{actions:postActions},
  name: 'tjg-blog', title: 'That Josh Guy Blog',
  projectId: process.env.SANITY_STUDIO_PROJECT_ID || process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || '',
  dataset: process.env.SANITY_STUDIO_DATASET || process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
  plugins: [structureTool({structure})], schema: { types: [post, category, tag, blogPattern] },
});
