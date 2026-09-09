import { useState, type SubmitEventHandler } from "react";

export function ResetPasswordPage() {
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const [isSuccess, setIsSuccess] = useState(false);

    // Read token from URL query string
    const queryParams = new URLSearchParams(window.location.search);
    const token = queryParams.get("token");

    const handleSubmit : SubmitEventHandler = async (e) => {
        e.preventDefault();
        
        if (newPassword !== confirmPassword) {
            setMessage("Passwords do not match.");
            return;
        }

        if (!token) {
            setMessage("Missing reset token from URL.");
            return;
        }

        setLoading(true);
        setMessage(null);

        try {
            const res = await fetch("/api/v1/reset-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token, newPassword }),
            });

            const data = await res.json();

            if (!res.ok) {
                setMessage(data.message || "Reset failed.");
            } else {
                setIsSuccess(true);
                setMessage(data.message);
            }
        } catch{
            setMessage("Failed to submit request.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-gray-50 p-4">
            <div className="w-95 bg-white rounded-[20px] border border-gray-200 shadow-sm px-10 py-10 flex flex-col">
                <h1 className="text-[24px] font-semibold text-[#171717] text-center">Reset Password</h1>
                <p className="text-[12px] text-gray-400 text-center mt-1 mb-6">
                    Enter your new password below.
                </p>

                {message && (
                    <div className={`mb-4 p-3 border text-xs rounded-lg ${
                        isSuccess 
                            ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
                            : 'bg-red-50 border-red-100 text-red-600'
                    }`}>
                        {message}
                    </div>
                )}

                {!isSuccess ? (
                    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                        <div>
                            <label className="block text-[12px] text-[#333] mb-2">New Password</label>
                            <input
                                type="password"
                                required
                                minLength={6}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full bg-transparent border-0 border-b border-gray-300 pb-2 text-sm outline-none focus:border-black transition-colors"
                            />
                        </div>

                        <div>
                            <label className="block text-[12px] text-[#333] mb-2">Confirm Password</label>
                            <input
                                type="password"
                                required
                                minLength={6}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full bg-transparent border-0 border-b border-gray-300 pb-2 text-sm outline-none focus:border-black transition-colors"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full h-11 mt-4 rounded-full bg-[#18181b] text-white text-[12px] font-medium hover:bg-black transition-all disabled:opacity-60 cursor-pointer"
                        >
                            {loading ? "Updating..." : "Set New Password"}
                        </button>
                    </form>
                ) : (
                    <div className="mt-4 text-center">
                        <a
                            href="/login"
                            className="inline-block w-full py-2.5 rounded-full bg-[#5046e4] text-white text-[12px] font-semibold"
                        >
                            Proceed to Login
                        </a>
                    </div>
                )}
            </div>
        </div>
    );
}