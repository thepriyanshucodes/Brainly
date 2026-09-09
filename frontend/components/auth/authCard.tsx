import {
    type SubmitEventHandler,
    useEffect,
    useState,
    type ChangeEvent,
    type Dispatch,
    type SetStateAction,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";
import { useDebounce } from "./../hook"
import { useNavigate } from "react-router-dom";

type AuthMode = "login" | "register";

export interface LoginValues {
    username: string;
    password: string;
    rememberMe : boolean;
}

export interface RegisterValues {
    name: string;
    username: string;
    email: string;
    password: string;
}

interface AuthCardProps<T extends LoginValues | RegisterValues> {
    mode: AuthMode;
    onSubmit: (values: T) => Promise<void> | void;
    onAlternateAction: () => void;
    checkEmailTaken?: (email: string) => Promise<boolean>;
    rememberMe? : boolean;
    setRememberMe? : Dispatch<SetStateAction<boolean>>
}

export function AuthCard<T extends LoginValues | RegisterValues>({
    mode,
    onSubmit,
    onAlternateAction,
    checkEmailTaken,
    rememberMe = false,
    setRememberMe = () => {}
}: AuthCardProps<T>) {
    const isLogin = mode === "login";

    // Form state

    const [name, setName] = useState("");
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    // UI state

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    // Error state

    const [usernameError, setUsernameError] = useState(false);
    const [emailError, setEmailError] = useState(false);
    const [passwordError, setPasswordError] = useState(false);

    // Debounced email

    const debouncedEmail = useDebounce(email, 500);

    // Check whether email is already taken

    useEffect(() => {
        if (isLogin || !checkEmailTaken) return;

        const checkEmailAvailability = checkEmailTaken;

        if (!debouncedEmail || !debouncedEmail.includes("@")) {
            return;
        }

        let cancelled = false;

        async function checkEmail() {
            try {
                const taken = await checkEmailAvailability(debouncedEmail);

                if (!cancelled) {
                    setEmailError(taken);
                }
            } catch {
                if (!cancelled) {
                    setEmailError(false);
                }
            }
        }

        checkEmail();

        return () => {
            cancelled = true;
        };
    }, [
        debouncedEmail,
        checkEmailTaken,
        isLogin,
    ]);

    // Input helpers

    function handleUsernameChange(
        e: ChangeEvent<HTMLInputElement>
    ) {
        setUsername(e.target.value);

        // Remove backend error as soon as user edits.
        setUsernameError(false);
    }

    function handleEmailChange(
        e: ChangeEvent<HTMLInputElement>
    ) {
        setEmail(e.target.value);

        // Remove previous "taken" state.
        setEmailError(false);
    }

    function handlePasswordChange(
        e: ChangeEvent<HTMLInputElement>
    ) {
        setPassword(e.target.value);

        setPasswordError(false);
    }

    // Submit

    const handleSubmit: SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();

        // Registration cannot continue
        // if email is already taken.
        if (!isLogin && emailError) {
            return;
        }

        setLoading(true);

        try {
            if (isLogin) {
                await onSubmit({
                    username,
                    password,
                    rememberMe
                } as T);
            } else {
                await onSubmit({
                    name,
                    username,
                    email,
                    password,
                } as T);
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <div
            className="
                w-95
                min-h-140
                max-h-160
                bg-white
                rounded-[20px]
                border
                border-gray-200
                shadow-sm
                px-12
                py-10
                flex
                flex-col

            "
        >
            {/* Logo */}

            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="flex justify-center mb-6"
            >
                <div className="w-10 h-10 flex items-center justify-center">
                    <div className="relative w-7 h-7 rotate-45">
                        <div className="absolute left-0 top-0 w-4 h-4 bg-black rounded-xs" />
                        <div className="absolute right-0 bottom-0 w-4 h-4 bg-black rounded-xs" />
                    </div>
                </div>
            </motion.div>

            {/* Heading */}

            <div className="text-center mb-8">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={mode}
                        initial={{
                            opacity: 0,
                            y: 8,
                        }}
                        animate={{
                            opacity: 1,
                            y: 0,
                        }}
                        exit={{
                            opacity: 0,
                            y: -8,
                        }}
                        transition={{
                            duration: 0.2,
                        }}
                    >
                        <h1 className="text-[28px] font-semibold tracking-[-0.03em] text-[#171717]">
                            {isLogin
                                ? "Welcome back!"
                                : "Create an account"}
                        </h1>

                        <p className="text-[11px] text-gray-400 mt-1">
                            {isLogin
                                ? "Please enter your details"
                                : "Please enter your details"}
                        </p>
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* Form */}

            <form
                onSubmit={handleSubmit}
                className="flex flex-col flex-1"
            >
                <div className="space-y-5">

                    {/* NAME - REGISTER ONLY */}

                    {!isLogin && (
                        <InputField
                            label="Name"
                            value={name}
                            onChange={(e) =>
                                setName(e.target.value)
                            }
                            placeholder="Your name"
                        />
                    )}

                    {/* USERNAME */}

                    <motion.div
                        animate={
                            usernameError
                                ? {
                                    x: [0, -7, 7, -6, 6, -3, 3, 0],
                                }
                                : {
                                    x: 0,
                                }
                        }
                        transition={
                            usernameError
                                ? {
                                duration: 0.45,
                                ease: "easeInOut",
                                    }
                                : undefined
                            }
                    >
                        <InputField
                            label="Username"
                            value={username}
                            onChange={handleUsernameChange}
                            error={usernameError}
                            placeholder="Username"
                        />

                        {usernameError && (
                            <ErrorMessage>
                                Username is incorrect
                            </ErrorMessage>
                        )}
                    </motion.div>

                    {/* EMAIL - REGISTER ONLY */}

                    {!isLogin && (
                        <motion.div
                            animate={
                                emailError
                                    ? {
                                        x: [0, -7, 7, -6, 6, -3, 3, 0],
                                    }
                                    : {
                                        x: 0,
                                    }
                            }
                            transition={
                                emailError
                                    ? {
                                        duration: 0.45,
                                        ease: "easeInOut",
                                    }
                                    : undefined
                            }
                        >
                            <InputField
                                label="Email"
                                type="email"
                                value={email}
                                onChange={handleEmailChange}
                                error={emailError}
                                placeholder="Email"
                            />

                            {emailError && (
                                <ErrorMessage>
                                    This email is already
                                    registered
                                </ErrorMessage>
                            )}
                        </motion.div>
                    )}

                    {/* PASSWORD */}

                    <motion.div
                        animate={
                            passwordError
                                ? {
                                    x: [0, -7, 7, -6, 6, -3, 3, 0],
                                }
                                : {
                                    x: 0,
                                }
                        }
                        transition={
                            passwordError
                                ? {
                                    duration: 0.45,
                                    ease: "easeInOut",
                                }
                                : undefined
                        }
                    >
                        <div>
                            <label
                                className={`
                                    block
                                    text-[12px]
                                    mb-2
                                    ${
                                        passwordError
                                            ? "text-red-500"
                                            : "text-[#333]"
                                    }
                                `}
                            >
                                Password
                            </label>

                            <div className="relative">
                                <input
                                    type={
                                        showPassword
                                            ? "text"
                                            : "password"
                                    }
                                    value={password}
                                    onChange={
                                        handlePasswordChange
                                    }
                                    className={`
                                        w-full
                                        bg-transparent
                                        border-0
                                        border-b
                                        outline-none
                                        pb-2
                                        pr-8
                                        text-sm
                                        transition-colors
                                        ${
                                            passwordError
                                                ? "border-red-500 text-red-500 focus:border-red-500"
                                                : "border-gray-300 text-gray-900 focus:border-black"
                                        }
                                    `}
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword(
                                            (value) => !value
                                        )
                                    }
                                    className={`
                                        absolute
                                        right-0
                                        bottom-2
                                        ${
                                            passwordError
                                                ? "text-red-500"
                                                : "text-gray-500 hover:text-black"
                                        }
                                    `}
                                >
                                    {showPassword ? (
                                        <EyeOff size={15} />
                                    ) : (
                                        <Eye size={15} />
                                    )}
                                </button>
                            </div>
                        </div>

                        {passwordError && (
                            <ErrorMessage>
                                Password is incorrect
                            </ErrorMessage>
                        )}
                    </motion.div>
                </div>

                {/* Remember / Forgot - LOGIN ONLY */}

                {isLogin && (
                    <div className="flex items-center justify-between mt-4 text-[10px] text-gray-400">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                                type="checkbox"
                                className="accent-black"
                                checked={rememberMe}
                                onChange={(e) => setRememberMe(e.target.checked)}
                            />

                            Remember me
                        </label>

                        <button
                            type="button"
                            className="hover:text-black transition-colors"
                            onClick={() => navigate("/forget-password")}
                        >
                            Forgot password?
                        </button>
                    </div>
                )}

                {/* Submit */}

                <button
                    type="submit"
                    disabled={loading || emailError}
                    className="
                        w-full
                        h-11
                        mt-7
                        rounded-full
                        bg-[#18181b]
                        text-white
                        text-[12px]
                        font-medium
                        hover:bg-black
                        transition-all
                        disabled:opacity-60
                        disabled:cursor-not-allowed
                    "
                >
                    {loading ? (
                        <span
                            className="
                                inline-block
                                w-4
                                h-4
                                border-2
                                border-white/30
                                border-t-white
                                rounded-full
                                animate-spin
                            "
                        />
                    ) : (
                        isLogin ? "Log in" : "Sign Up"
                    )}
                </button>

                {/* Alternate action */}

                <div className="mt-auto text-center pt-8">
                    <p className="text-[10px] text-gray-400">
                        {isLogin
                            ? "Don't have an account?"
                            : "Already have an account?"}{" "}

                        <button
                            type="button"
                            onClick={onAlternateAction}
                            className="
                                text-gray-700
                                hover:text-black
                                transition-colors
                            "
                        >
                            {isLogin
                                ? "Sign Up"
                                : "Log in"}
                        </button>
                    </p>
                </div>
            </form>
        </div>
    );
}

interface InputFieldProps {
    label: string;
    value: string;
    onChange: (
        e: ChangeEvent<HTMLInputElement>
    ) => void;

    type?: string;
    placeholder?: string;
    error?: boolean;
}

function InputField({
    label,
    value,
    onChange,
    type = "text",
    error = false,
}: InputFieldProps) {
    return (
        <div>
            <label
                className={`
                    block
                    text-[12px]
                    mb-2
                    ${
                        error
                            ? "text-red-500"
                            : "text-[#333]"
                    }
                `}
            >
                {label}
            </label>

            <input
                type={type}
                value={value}
                onChange={onChange}
                className={`
                    w-full
                    bg-transparent
                    border-0
                    border-b
                    outline-none
                    pb-2
                    text-sm
                    transition-colors
                    ${
                        error
                            ? "border-red-500 text-red-500 focus:border-red-500"
                            : "border-gray-300 text-gray-900 focus:border-black"
                    }
                `}
            />
        </div>
    );
}

function ErrorMessage({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <motion.p
            initial={{
                opacity: 0,
                y: -4,
            }}
            animate={{
                opacity: 1,
                y: 0,
            }}
            className="text-[9px] text-red-500 mt-1"
        >
            {children}
        </motion.p>
    );
}