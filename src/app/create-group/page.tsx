import Link from "next/link";

export default function CreateGroupPage() {
  return (
    <div className="min-h-screen bg-primary/5 flex items-center justify-center p-8">
      <div className="bg-white rounded-2xl p-10 shadow-xl max-w-md w-full">
        <h2 className="text-3xl font-bold text-gray-900 text-center mb-8">Create Group</h2>
        
        <form className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Group Name
            </label>
            <input
              type="text"
              placeholder "e.g., Travel Group, Roomies"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              rows={3}
              placeholder="Optional description"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none resize-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Members (comma-separated emails)
            </label>
            <textarea
              rows={3}
              placeholder="member1@example.com, member2@example.com"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none resize-none"
            />
          </div>
          
          <div className="flex justify-end">
            <p className="text-sm text-gray-600">
              <Link href="/" className="font-medium text-primary hover:underline">
                Back home
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}