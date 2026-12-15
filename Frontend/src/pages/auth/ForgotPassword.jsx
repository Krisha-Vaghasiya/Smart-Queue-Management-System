
import React, { useState } from "react";
import { Link } from "react-router-dom";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setLoading(true);

    // Password reset API is not connected yet.
    setTimeout(() => {
      setMessage(
        "Password reset is not configured yet. Please contact the QTrack administrator for assistance."
      );
      setLoading(false);
    }, 500);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-lg p-8">
        <h1 className="text-2xl font-bold text-center mb-2">
          Reset password
        </h1>

        <p className="text-gray-500 text-center mb-6">
          Enter your registered email address.
        </p>

        {message ? (
          <div className="p-4 rounded-lg bg-blue-50 text-blue-700 text-sm text-center">
            {message}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="block mb-2 text-sm font-medium"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border rounded-lg px-4 py-3"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Please wait..." : "Send reset link"}
            </button>
          </form>
        )}

        <p className="text-center text-sm mt-6">
          <Link to="/login" className="text-blue-600 hover:underline">
            ← Back to log in
          </Link>
        </p>
      </div>
    </div>
  );
}
