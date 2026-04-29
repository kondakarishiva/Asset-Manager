import { Link } from "wouter";
import { ShieldCheck, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center min-h-[70vh] px-4 text-center">
      <div className="relative mb-8">
        <ShieldCheck className="h-32 w-32 text-muted/20" />
        <SearchX className="h-16 w-16 text-primary absolute bottom-0 right-0 transform translate-x-1/4 translate-y-1/4" />
      </div>
      <h1 className="text-4xl md:text-5xl font-black mb-4 tracking-tight">404 - Page Not Found</h1>
      <p className="text-lg text-muted-foreground max-w-md mb-8">
        We couldn't find the page you were looking for. It might have been moved or removed.
      </p>
      <div className="flex gap-4 justify-center">
        <Button asChild size="lg" className="font-bold">
          <Link href="/">Back to Home</Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="font-bold">
          <Link href="/products">Shop Products</Link>
        </Button>
      </div>
    </div>
  );
}
