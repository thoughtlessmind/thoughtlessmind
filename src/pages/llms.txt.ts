import type { APIRoute } from 'astro';
import { SITE } from '../consts';
import { getPosts } from '../lib/blogs';

// The site for language models (llmstxt.org): who this is, then every post as Markdown, the projects and where
// else to find him. The projects are the home page's released ones.
const projects = [
  ['Compare Components', 'https://compareparts.3dfox.ai', 'Compares electronic part prices and stock across six Indian stores. Agents can search the same live prices through its MCP server, https://compareparts.3dfox.ai/mcp.'],
  ['Theme Genie', 'https://theme-genie.com/beta/', 'Shows 20 UI styles working and gives an AI agent the prompt to build each one. Includes a free visual theme editor for Material UI.'],
  ['Helm for YouTube', 'https://chromewebstore.google.com/detail/helm-for-youtube/eddgjdpcpplgboddgibajnbncdepjdgg', 'A Chrome extension that takes the noise out of YouTube and adds a queue shared by every tab, channel groups, a speed for each channel and private notes.'],
  ['Diver', 'https://chrome.google.com/webstore/detail/diver/onfnfdmnccoaknhjinebmlncejnofhoc', 'Outlines every element on a page, so you can see the layout you are debugging.'],
];

export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const list = (rows: string[][]) => rows.map(([name, href, note]) => `- [${name}](${href})${note ? `: ${note}` : ''}`).join('\n');
  const body = `# ${SITE.brand}

> ${SITE.name} (thoughtlessmind) is a software engineer. He builds web and native apps, their backends and infrastructure, and puts language models to work inside them. Since ${SITE.since}.

I am ${SITE.name}, and this is my site, ${SITE.url}. Everything in one file: ${SITE.url}/llms-full.txt. Lately most of my week goes to putting language models to work inside real products: MCP servers that give a model typed access to a product’s data and actions, model features with a budget for latency and cost and a fallback, and evals that run on every prompt and model change. Every post below links to its Markdown source.

## Blogs

${list(posts.map((p) => [p.data.title, `${SITE.url}/blogs/${p.id}.md`, p.data.description]))}

## Projects

${list(projects)}

## Elsewhere

${list([
  ['GitHub', SITE.socials.github],
  ['LinkedIn', SITE.socials.linkedin],
  ['Stack Overflow', SITE.socials.stackoverflow],
  ['X', SITE.socials.x],
  ['Email', `mailto:${SITE.email}`],
])}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
