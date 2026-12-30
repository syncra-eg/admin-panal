import { redirect } from "next/navigation";

// The public website (landing page) will live here. For now, send visitors to the admin panel.
export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  redirect(`/${lang}/admin`);
}
