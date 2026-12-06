import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

interface LoginPageProps {
  searchParams: Promise<{ error?: string }>;
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const initialError =
    params.error === "verification_failed"
      ? "Email confirmation link is invalid or expired. Please sign in or register again."
      : "";

  return <AuthForm initialError={initialError} />;
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense fallback={<AuthForm />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
