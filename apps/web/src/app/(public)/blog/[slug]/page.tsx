import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShareButton, Subscribe } from "@/components/site/blog";
import { JsonLd } from "@/components/site/json-ld";
import { POSTS } from "@/lib/catalog";
import { BRAND, shortDate } from "@/lib/site";
import { Suspense } from "react";
import Loading from "@/app/(public)/loading";
import { Glass } from "@/components/glass";

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = POSTS.find((x) => x.slug === slug);
  return p
    ? { title: p.title, description: p.excerpt }
    : { title: "Article not found" };
}

export default function PostPage({ params }: PageProps<"/blog/[slug]">) {
  return (
    <Suspense fallback={<Loading />}>
      <PostPageBody params={params} />
    </Suspense>
  );
}

/* Reads the URL params inside Suspense so the route shell stays shared and navigation is instant. */
async function PostPageBody({
  params,
}: Pick<PageProps<"/blog/[slug]">, "params">) {
  const { slug } = await params;
  const post = POSTS.find((x) => x.slug === slug);
  if (!post) notFound();
  const more = POSTS.filter((p) => p.slug !== post.slug).slice(0, 2);

  return (
    <article className="mx-auto max-w-3xl px-5 sm:px-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          datePublished: post.date,
          publisher: { "@type": "Organization", name: BRAND },
        }}
      />
      <Link
        href="/blog"
        className="text-sm font-bold text-brand-deep hover:underline"
      >
        ← All articles
      </Link>
      <p className="mt-6 text-sm font-bold text-muted">
        {post.category} · {post.mins} min read · {shortDate(post.date)}
      </p>
      <h1 className="mt-2 text-[clamp(2rem,1.4rem+2.6vw,3.3rem)] font-extrabold leading-[1.06] tracking-[-0.035em]">
        {post.title}
      </h1>
      <div className="mt-5 flex items-center gap-3">
        <ShareButton
          title={post.title}
          path={`/blog/${post.slug}`}
          className="!bg-ink !text-white"
        />
        <span className="text-sm text-muted">
          Share this with a friend who needs it
        </span>
      </div>
      <div className="mt-10 space-y-5 text-lg leading-[1.75] text-ink/85">
        <p className="text-xl font-semibold text-ink">{post.excerpt}</p>
        <p>
          This article is being edited by our tutors and the full version will
          be here soon. In the meantime, the short version: pick a fixed time
          each week, protect it like a class, and review your mistakes before
          you add new problems.
        </p>
        <blockquote className="rounded-[24px] border-l-4 border-brand bg-brand-soft/70 p-5 font-hand text-2xl leading-snug text-ink">
          Consistency beats intensity. Three focused evenings a week will take
          you further than one panicked weekend.
        </blockquote>
        <p>
          If you want a plan built around your timetable, our free demo classes
          are a good place to start.
        </p>
      </div>
      <h2 className="mt-14 text-xl font-extrabold">Read next</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {more.map((p) => (
          <li key={p.slug}>
            <Link
              href={`/blog/${p.slug}`}
              className="wob relative lift block h-full rounded-[24px] p-5 font-extrabold leading-snug"
            >
              <Glass most={24} />
              {p.title}
            </Link>
          </li>
        ))}
      </ul>
      <Subscribe />
    </article>
  );
}
