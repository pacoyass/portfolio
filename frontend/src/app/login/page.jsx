
import LoginForm from "@/features/auth/components/LoginForm";

export const metadata = {
  title: "Login | Advanced Auth System",
};

export default function Page() {
  return (
    <main className="mesh-gradient min-h-screen flex items-center justify-center p-4">
      <LoginForm />
    </main>
  );
}

