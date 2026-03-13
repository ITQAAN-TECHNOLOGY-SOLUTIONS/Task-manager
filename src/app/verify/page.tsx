"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

function VerifyContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Verification token is missing.");
      return;
    }

    const verify = async () => {
      try {
        const res = await fetch(`/api/auth/verify?token=${token}`);
        if (res.ok) {
          setStatus("success");
          setMessage("Email verified successfully! You can now log in.");
          setTimeout(() => router.push("/login?verified=true"), 3000);
        } else {
          const data = await res.json();
          setStatus("error");
          setMessage(data.error || "Verification failed. The link may be expired.");
        }
      } catch (error) {
        setStatus("error");
        setMessage("An error occurred. Please try again later.");
      }
    };

    verify();
  }, [token, router]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full bg-white dark:bg-slate-900 p-10 rounded-3xl shadow-2xl text-center"
      >
        {status === "loading" && (
          <div className="space-y-4">
            <Loader2 className="w-16 h-16 text-orange-500 animate-spin mx-auto" />
            <h1 className="text-2xl font-bold">Verifying your email...</h1>
            <p className="text-slate-500">Please wait while we confirm your account.</p>
          </div>
        )}

        {status === "success" && (
          <div className="space-y-4">
            <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
            <h1 className="text-2xl font-bold text-emerald-600">Verified!</h1>
            <p className="text-slate-600 dark:text-slate-400">{message}</p>
            <Button
              className="w-full bg-orange-500 hover:bg-orange-600 text-white"
              onClick={() => router.push("/login")}
            >
              Go to Login
            </Button>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-4">
            <XCircle className="w-16 h-16 text-rose-500 mx-auto" />
            <h1 className="text-2xl font-bold text-rose-600">Failed</h1>
            <p className="text-slate-600 dark:text-slate-400">{message}</p>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => router.push("/register")}
            >
              Back to Register
            </Button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <VerifyContent />
    </Suspense>
  );
}
