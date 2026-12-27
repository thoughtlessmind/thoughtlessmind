import type { APIRoute, GetStaticPaths } from 'astro';
import { SITE } from '../../consts';
import { getPosts, type Post } from '../../lib/blogs';

// Each post as raw Markdown at /blogs/<slug>.md, for agents and the post page's "Copy as Markdown".
export const getStaticPaths = (async () =>
  (await getPosts()).map((post) => ({ params: { slug: post.id }, props: { post } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ post: Post }> = ({ props: { post } }) =>
  new Response(`# ${post.data.title}\n\n${post.data.description}\n\nBy ${SITE.name}, ${post.data.date.toISOString().slice(0, 10)}. Original: ${SITE.url}/blogs/${post.id}\n\n${post.body?.trim() ?? ''}\n`, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
