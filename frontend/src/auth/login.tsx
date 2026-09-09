import { useState } from "react";
import { AuthCard, type LoginValues} from "./../../components/auth/authCard"; 
import { useNavigate } from "react-router-dom";


export function LoginPage() {
    const [authError, setAuthError] = useState<string | null>(null);
    const [rememberMe, setRememberMe] = useState(false);
    const navigate = useNavigate();

    const handleLoginSubmit = async (values: LoginValues) => {
        setAuthError(null);

        try {
            const response = await fetch(`/api/v1/signin`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(values),
            });

            const data = await response.json();

            if (!response.ok) {
                setAuthError(data.message || "Invalid username or password");
                return;
            }

            navigate("/dashboard")
        } catch (error) {
            console.error("Login Error:", error);
            setAuthError("Server unreachable. Please try again later.");
        }
    };

    const navigateToRegister = () => {
        navigate("/registration")
    };

    return (
        <div className="min-h-screen w-full flex flex-col items-center justify-center bg-gray-50 p-4">
            {authError && (
                <div className="mb-4 px-4 py-2 bg-red-50 border border-red-200 text-red-600 text-xs rounded-lg shadow-sm animate-in fade-in duration-200">
                    {authError}
                </div>
            )}
            <AuthCard
                mode="login"
                onSubmit={handleLoginSubmit}
                onAlternateAction={navigateToRegister}
                rememberMe={rememberMe}
                setRememberMe={setRememberMe}
            />
        </div>
    );
}