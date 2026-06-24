import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { toast } from "sonner";

export default function AdminLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await login(email, pwd);
      toast.success("Welcome back.");
      navigate("/admin");
    } catch (err) {
      const d = err.response?.data?.detail;
      toast.error(typeof d === "string" ? d : "Login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#161615] flex">
      <div className="hidden md:block md:w-1/2 relative overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1579492450119-80542d516179?crop=entropy&cs=srgb&fm=jpg&q=85&w=1400"
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/35" />
        <div className="relative z-10 h-full p-12 flex flex-col justify-between text-[#F7F7F5]">
          <Link to="/" data-testid="login-back-home" className="font-display text-xl">
            Moretti<span className="text-white/60">.</span>Studio
          </Link>
          <p className="font-display text-3xl leading-tight max-w-md">
            The studio control room. <br/>
            Private to the principal.
          </p>
        </div>
      </div>
      <div className="w-full md:w-1/2 flex items-center justify-center p-8 md:p-16">
        <form
          onSubmit={onSubmit}
          data-testid="admin-login-form"
          className="w-full max-w-sm"
        >
          <p className="text-xs uppercase tracking-[0.25em] text-[#5C5C58] mb-3">Admin</p>
          <h1 className="font-display text-4xl mb-10 tracking-tight">Sign in.</h1>
          <label className="block text-xs uppercase tracking-[0.22em] text-[#5C5C58] mb-2">Email</label>
          <input
            data-testid="login-email-input"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border-b border-[#161615] bg-transparent py-3 mb-8 focus:outline-none focus:border-[#161615]"
          />
          <label className="block text-xs uppercase tracking-[0.22em] text-[#5C5C58] mb-2">Password</label>
          <input
            data-testid="login-password-input"
            type="password"
            required
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
            className="w-full border-b border-[#161615] bg-transparent py-3 mb-12 focus:outline-none focus:border-[#161615]"
          />
          <button
            data-testid="login-submit-btn"
            disabled={busy}
            className="w-full bg-[#161615] text-[#F7F7F5] py-4 text-xs uppercase tracking-[0.22em] hover:bg-[#333] transition-colors duration-300 disabled:opacity-50"
          >
            {busy ? "Signing in..." : "Enter Studio"}
          </button>
        </form>
      </div>
    </div>
  );
}
