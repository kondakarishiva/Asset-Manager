import { useAuth } from "@workspace/replit-auth-web";
import { useEffect } from "react";
import { useLocation } from "wouter";

export default function Login() {
  const { isAuthenticated, login, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        setLocation("/");
      } else {
        login();
      }
    }
  }, [isLoading, isAuthenticated, login, setLocation]);

  return (
    <div className="flex-1 flex items-center justify-center min-h-[60vh]">
      <div className="text-center flex flex-col items-center gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        <h2 className="text-2xl font-bold tracking-tight">Redirecting to login...</h2>
        <p className="text-muted-foreground">Please wait while we securely authenticate you.</p>
      </div>
    </div>
  );
}
