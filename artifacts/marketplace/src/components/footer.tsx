import { Link } from "wouter";
import { ShieldCheck, Facebook, Twitter, Instagram, Linkedin } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-foreground text-background py-12 mt-auto">
      <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="flex flex-col gap-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl text-primary shrink-0">
            <ShieldCheck className="h-6 w-6" />
            <span>ReNew</span>
          </Link>
          <p className="text-muted text-sm">
            India's most trusted marketplace for certified pre-owned and refurbished electronics. Every device has a story.
          </p>
          <div className="flex items-center gap-4 mt-2 text-muted">
            <a href="#" className="hover:text-primary transition-colors"><Facebook className="h-5 w-5" /></a>
            <a href="#" className="hover:text-primary transition-colors"><Twitter className="h-5 w-5" /></a>
            <a href="#" className="hover:text-primary transition-colors"><Instagram className="h-5 w-5" /></a>
            <a href="#" className="hover:text-primary transition-colors"><Linkedin className="h-5 w-5" /></a>
          </div>
        </div>

        <div>
          <h4 className="font-bold mb-4">Shop Categories</h4>
          <ul className="flex flex-col gap-2 text-sm text-muted">
            <li><Link href="/category/smartphones" className="hover:text-primary transition-colors">Smartphones</Link></li>
            <li><Link href="/category/laptops" className="hover:text-primary transition-colors">Laptops</Link></li>
            <li><Link href="/category/headphones" className="hover:text-primary transition-colors">Audio Gear</Link></li>
            <li><Link href="/category/cameras" className="hover:text-primary transition-colors">Cameras</Link></li>
            <li><Link href="/category/watches" className="hover:text-primary transition-colors">Smartwatches</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold mb-4">Support</h4>
          <ul className="flex flex-col gap-2 text-sm text-muted">
            <li><a href="#" className="hover:text-primary transition-colors">Help Center</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">Track Order</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">Returns & Refunds</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">Warranty Info</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold mb-4">ReNew Certified</h4>
          <p className="text-muted text-sm mb-4">
            Every product goes through our rigorous 40-point inspection before it reaches you.
          </p>
          <div className="flex gap-2">
            <span className="px-3 py-1 bg-background/10 rounded-full text-xs font-bold text-white border border-border/20">Quality Checked</span>
            <span className="px-3 py-1 bg-background/10 rounded-full text-xs font-bold text-white border border-border/20">1 Year Warranty</span>
          </div>
        </div>
      </div>
      <div className="container mx-auto px-4 mt-12 pt-8 border-t border-border/20 text-center text-sm text-muted">
        <p>&copy; {new Date().getFullYear()} ReNew Electronics. All rights reserved.</p>
      </div>
    </footer>
  );
}
