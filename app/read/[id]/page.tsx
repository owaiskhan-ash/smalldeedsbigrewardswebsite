import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Reader from '@/components/Reader';
import { getHadith, hadithTitle, hadiths, plainText } from '@/lib/data';
import { SHARE_IMAGE } from '@/lib/site';

export function generateStaticParams() {
  return hadiths.map((h) => ({ id: String(h.id) }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const h = getHadith(Number(id));
  if (!h) return {};
  const title = `${h.id}. ${hadithTitle(h)}`;
  const description = plainText(h).slice(0, 160);
  return {
    // The layout title template appends "· Small Deeds, Big Rewards".
    title,
    description,
    alternates: { canonical: `/read/${h.id}/` },
    openGraph: {
      title,
      description,
      type: 'article',
      url: `/read/${h.id}/`,
      images: [SHARE_IMAGE],
    },
    twitter: { card: 'summary_large_image', title, description, images: [SHARE_IMAGE.url] },
  };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const numeric = Number(id);
  if (!Number.isInteger(numeric) || !getHadith(numeric)) notFound();
  return <Reader id={numeric} />;
}
