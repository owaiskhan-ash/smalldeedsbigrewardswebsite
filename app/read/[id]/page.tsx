import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Reader from '@/components/Reader';
import { getHadith, hadithTitle, hadiths, plainText } from '@/lib/data';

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
  return {
    title: `${h.id}. ${hadithTitle(h)} — Small Deeds, Big Rewards`,
    description: plainText(h).slice(0, 160),
  };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const numeric = Number(id);
  if (!Number.isInteger(numeric) || !getHadith(numeric)) notFound();
  return <Reader id={numeric} />;
}
