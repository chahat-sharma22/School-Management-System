"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { forgetPassword } from "@/lib/api/forgetPassword";
import Link from "next/link";


const ForgetPasswordPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!email.trim()) {
      toast.custom((t) => (
        <Toast
          type="error"
          message="Please enter your email address"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      return;
    }

    try {
      setLoading(true);
      await forgetPassword(email);

      toast.custom((t) => (
        <Toast
          type="success"
          message="New password sent to your email"
          onClose={() => toast.dismiss(t.id)}
        />
      ));

      // ✅ Automatically redirect after a short delay
      setTimeout(() => {
        router.push("/login");
      }, 2000);
    } catch {
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to send password. Try again."
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-[#4E99AD]/10 to-gray-100">
      <div className="max-w-md w-full space-y-6 p-8 bg-white rounded-xl shadow-lg">
        <div className="text-center">
          <Image
            src="/App-logo2.png"
            alt="Logo"
            width={60}
            height={60}
            className="mx-auto"
          />
          <h1 className="mt-6 text-3xl font-extrabold text-gray-900">
            Forgot Password
          </h1>
          <p className="mt-2 text-gray-500 text-sm">
            Enter your registered email to reset your password.
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full border border-gray-300 rounded-md px-3 py-2"
            />
          </div>

        <div className="flex flex-col items-center gap-4">
  <Button
    type="submit"
    disabled={loading}
    className="w-1xs mx-auto bg-[#4E99AD] text-white rounded-md py-2 hover:bg-[#4E99AD]/90"
  >
    {loading ? "Sending..." : "Send Password"}
  </Button>

  <Link
    href="/login"
    className="text-[#4E99AD] hover:text-[#4E99AD]/80 text-sm font-medium"
  >
    ← Back to Login
  </Link>
</div>

        </form>
      </div>
    </div>
  );
};

export default ForgetPasswordPage;
