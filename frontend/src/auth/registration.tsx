import { useState } from "react";
import { AuthCard, type RegisterValues} from "../../components/auth/authCard"; 
import { useNavigate } from "react-router-dom";

export function RegisterPage() {
    const [authError, setAuthError] = useState<string | null>(null);
    const navigate = useNavigate()

    const checkUsernameTaken = async (username: string): Promise<boolean> => {
        try {
            const response = await fetch(`/api/v1/check-username?username=${encodeURIComponent(username)}`);
            const data = await response.json();
            return !data.available;
        } catch (error) {
            console.error("Username check failed:", error);
            return false;
        }
    };

    const handleRegisterSubmit = async (values: RegisterValues) => {
        setAuthError(null);

        try {
            const response = await fetch("/api/v1/signup", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(values),
            });

            const data = await response.json();

            if (!response.ok) {
                setAuthError(data.message || "Failed to create account");
                return;
            }

            navigate("/login")
        } catch (error) {
            console.error("Registration Error:", error);
            setAuthError("Server unreachable. Please try again later.");
        }
    };

    const navigateToLogin = () => {
        navigate("/login")
    };

    return (
        <div className="min-h-screen w-full flex flex-col items-center justify-center bg-gray-50 p-4">
            {authError && (
                <div className="mb-4 px-4 py-2 bg-red-50 border border-red-200 text-red-600 text-xs rounded-lg shadow-sm animate-in fade-in duration-200">
                    {authError}
                </div>
            )}
            <AuthCard
                mode="register"
                onSubmit={handleRegisterSubmit}
                onAlternateAction={navigateToLogin}
                checkEmailTaken={checkUsernameTaken}
            />
        </div>
    );
}