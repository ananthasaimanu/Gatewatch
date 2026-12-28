import GateClient from "@/components/GateClient";
import { CROSSINGS } from "@/lib/seed";

export const dynamicParams = false;

export function generateStaticParams() {
  return CROSSINGS.map((c) => ({ id: c.id }));
}

export default async function GatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <GateClient id={id} />;
}
