"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "@/lib/router";
import { Lock, Mail, ChevronRight, Zap } from "lucide-react";
import { useUser } from "../hooks/useUser";
import axios from "axios";
import { useTranslation } from "../hooks/useTranslation";
import SEO from "../components/SEO";

interface ValidationError {
  message: string;
  errors: Record<string, string[]>;
}

type LoginMode = "user" | "admin";

const Login = () => {
  const [mode, setMode] = useState<LoginMode>("user");
  const [email, setEmail] = useState("");
  const [credential, setCredential] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { login, loginAdmin } = useUser();
  const { t } = useTranslation();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res =
        mode === "admin"
          ? await loginAdmin({ email, password: credential })
          : await login({ email, token: credential.trim().toUpperCase() });

      const role = res.data?.role;
      const isAdmin = role === "admin" || role === "s-admin";

      if (isAdmin) {
        navigate("/admin");
      } else {
        navigate("/test");
      }
    } catch (err) {
      if (axios.isAxiosError<ValidationError>(err)) {
        setError(err.response?.data?.message || "Authentication failed.");
      } else {
        setError("Authentication failed.");
      }
      console.error("Login Error:", err);
    } finally {
      setLoading(false);
    }
  };

  const isUserMode = mode === "user";

  return (
    <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center p-6 relative overflow-hidden font-sans">
      <SEO
        title="Login"
        description="Log in to JLPTX to continue practicing for your Japanese Language Proficiency Test."
        canonical="/auth"
      />
      {/* Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-sky-500/10 blur-[120px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-500/10 blur-[120px] rounded-full" />

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md z-10"
      >
        <div className="bg-white/5 border border-white/10 backdrop-blur-2xl p-10 rounded-[3rem] shadow-2xl relative">
          {/* Header */}
          <div className="flex flex-col items-center mb-8 text-center">
            <div className="w-16 h-16 bg-sky-500/10 rounded-2xl flex items-center justify-center text-sky-500 mb-4 border border-sky-500/20 shadow-lg shadow-sky-500/10">
              <Zap size={28} className="animate-pulse" />
            </div>
            <h1 className="text-3xl font-black italic uppercase tracking-tighter">
              {isUserMode ? "Welcome" : "Admin"}{" "}
              <span className="text-sky-500">{isUserMode ? "Back" : "Access"}</span>
            </h1>
            <p className="mt-3 text-slate-400 text-xs font-medium">
              {isUserMode
                ? "Log in with the email and login code you saved when you created your account."
                : "Sign in with your admin credentials."}
            </p>
          </div>

          {/* Mode toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-black/30 border border-white/10 rounded-2xl mb-8">
            <button
              type="button"
              onClick={() => {
                setMode("user");
                setError("");
                setCredential("");
              }}
              className={`py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                isUserMode
                  ? "bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/20"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("admin");
                setError("");
                setCredential("");
              }}
              className={`py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                !isUserMode
                  ? "bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/20"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Admin
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            {/* Email Field */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">
                {t("email")}
              </label>
              <div className="relative group">
                <Mail
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-sky-500 transition-colors"
                  size={18}
                />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm font-bold placeholder:text-slate-600 focus:outline-none focus:border-sky-500/50 focus:bg-white/10 transition-all"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            {/* Credential Field */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">
                {isUserMode ? "Login Code" : t("password")}
              </label>
              <div className="relative group">
                <Lock
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-sky-500 transition-colors"
                  size={18}
                />
                <input
                  required
                  type="password"
                  value={credential}
                  onChange={(e) => setCredential(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm font-bold placeholder:text-slate-600 focus:outline-none focus:border-sky-500/50 focus:bg-white/10 transition-all"
                  placeholder={isUserMode ? "Enter your login code" : "******"}
                />
              </div>
              {isUserMode && (
                <p className="text-[10px] text-slate-500 ml-2">
                  This is the code that was generated when you created your account.
                </p>
              )}
            </div>

            {error && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-red-500 text-[10px] font-black uppercase text-center tracking-widest bg-red-500/10 py-2 rounded-lg border border-red-500/20"
              >
                {error}
              </motion.p>
            )}

            <button
              disabled={loading}
              className="w-full py-4 bg-sky-500 text-slate-950 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:bg-white transition-all active:scale-95 shadow-lg shadow-sky-500/20 disabled:opacity-60"
            >
              {loading ? "Processing..." : "Login"} <ChevronRight size={16} />
            </button>
          </form>

          {isUserMode && (
            <p className="text-center mt-8 text-slate-400 text-xs">
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={() => navigate("/get-started")}
                className="text-sky-400 font-bold hover:text-white transition-colors"
              >
                Get started
              </button>
            </p>
          )}
        </div>

        <p className="text-center mt-8 text-slate-600 text-[10px] font-black uppercase tracking-[0.2em]">
          {isUserMode ? "JLPTX User Access" : "Authorized Personnel Only"}
        </p>
      </motion.div>
    </div>
  );
};

export default Login;
