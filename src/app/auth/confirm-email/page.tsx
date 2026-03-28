"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail } from "lucide-react";

export default function ConfirmEmailPage() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const handleEmailConfirmation = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (data.session) {
        // User is already confirmed and logged in
        router.push("/dashboard");
      } else {
        setMessage(
          "Please check your email and click the confirmation link to activate your account."
        );
      }
    };

    handleEmailConfirmation();
  }, [router, supabase.auth]);

  const resendConfirmation = async () => {
    const email = localStorage.getItem("pendingEmail");
    if (!email) {
      setError("No email found. Please try registering again.");
      return;
    }

    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email,
    });

    if (error) {
      setError(error.message);
    } else {
      setMessage("Confirmation email sent! Please check your inbox.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 text-primary">
            <Mail className="h-12 w-12" />
          </div>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900 font-outfit">
            Check your email
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            {message || "We've sent you a confirmation link"}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4">
            <div className="text-red-600 text-sm">{error}</div>
          </div>
        )}

        <div className="space-y-4">
          <button
            onClick={resendConfirmation}
            className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            Resend confirmation email
          </button>

          <div className="text-center">
            <Link
              href="/login"
              className="text-sm text-red-600 hover:text-red-500"
            >
              Back to sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
