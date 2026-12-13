import Studio from "./Studio";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string; id?: string }>;
}) {
  const params = await searchParams;
  return <Studio en={params.lang === "en"} id={params.id} />;
}
