import React, { useState } from "react";

export function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        try {
            const res = await fetch("/api/v1/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
            });
            const data = await res.json();
            setMessage(data.message);
        } catch{
            setMessage("Failed to connect to the server.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-gray-50 p-4">
            <div className="w-95 bg-white rounded-[20px] border border-gray-200 shadow-sm px-10 py-10 flex flex-col">
                <h1 className="text-[24px] font-semibold text-[#171717] text-center">Forgot Password</h1>
                <p className="text-[12px] text-gray-400 text-center mt-1 mb-6">
                    Enter your email to receive a password reset link.
                </p>

                {message && (
                    <div className="mb-4 p-3 bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs rounded-lg">
                        {message}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                    <div>
                        <label className="block text-[12px] text-[#333] mb-2">Email Address</label>
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="your@email.com"
                            className="w-full bg-transparent border-0 border-b border-gray-300 pb-2 text-sm outline-none focus:border-black transition-colors"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full h-11 mt-4 rounded-full bg-[#18181b] text-white text-[12px] font-medium hover:bg-black transition-all disabled:opacity-60 cursor-pointer"
                    >
                        {loading ? "Sending..." : "Send Reset Link"}
                    </button>
                </form>

                <div className="mt-8 text-center">
                    <a href="/login" className="text-[11px] text-gray-500 hover:text-black">
                        ← Back to Log in
                    </a>
                </div>
            </div>
        </div>
    );
}