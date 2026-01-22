
import SignupForm from "@/features/auth/components/SignupForm";

export const metadata = {
  title: "Register | Advanced Auth System",
};

export default function Page() {
  return (
    <main className="mesh-gradient min-h-screen flex items-center justify-center p-4">
      <SignupForm />
    </main>
  );
}

