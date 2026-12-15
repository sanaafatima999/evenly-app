import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-primary/5 min-h-screen flex items-center justify-center p-8">
      <div className="bg-white rounded-2xl p-10 shadow-xl max-w-md w-full text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Welcome to Evenly
        </h1>
        <p className="text-gray-600 text-lg mb-8">
          Track and split shared expenses among friends, roommates, couples, and travel groups
        </p>
        <div className="space-y-4">
          <Link
            href="/signin"
            className="inline-block bg-primary text-white px-6 py-3 rounded-xl font-medium hover:opacity-90 transition-opacity">
            Sign In
          </Link>
          <Link
            href="/signup"
            className="inline-block bg-white text-gray-900 px-6 py-3 rounded-xl border border-gray-300 font-medium hover:bg-gray-50 transition-colors">
            Sign Up
          </Link>
        </div>
      </div>
    </main>
  );
}