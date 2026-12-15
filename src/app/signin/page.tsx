import Link from "next/link";

export default function SignInPage() {
  return (
    <div className="min-h-screen bg-primary/5 flex items-center justify-center p-8">
      <div className="bg-white rounded-2xl p-10 shadow-xl max-w-md w-full">
        <h2 className="text-3xl font-bold text-gray-900 text-center mb-8">Sign In</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email
            </label>
            <input
              type="email"
              placeholder="name@example.com"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <input
              type="password"
              placeholder="••••••••"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          
          <div className="flex justify-end">
            <Link 
              href="/signup" 
              className="text-primary text-sm hover:underline">
              Create account
            </Link>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-200 text-center">
          <p className="text-sm text-gray-600">
            Don't have an account? 
            <Link href="/signup" className="font-medium text-primary hover:underline">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}