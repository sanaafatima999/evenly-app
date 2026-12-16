import ExpenseDetailClient from "./detail-client";

// This route needs its URL parameter before it can render anything, so it is
// intentionally blocking rather than prerendered with a placeholder.
export const instant = false;

// Next.js 16: route params are async and resolved on the server, then handed to
// the client component as a plain prop. This keeps `useParams()` out of
// prerendering and lets the detail page build statically.
export default async function ExpenseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ExpenseDetailClient id={id} />;
}
