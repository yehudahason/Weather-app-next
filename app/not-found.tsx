import Link from "next/link";

export default function NotFound() {
  return (
    <main className="nf">
      <p>404</p>
      <h1>Page not found</h1>
      <Link href="/" className="nf-link">
        Back Home
      </Link>
    </main>
  );
}
