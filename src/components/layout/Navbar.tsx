'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Menu, X, LogOut, User, ShoppingBag } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import TopBanner from './TopBanner';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { totalUnits, openCart } = useCart();
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => setLoggedIn(r.ok))
      .catch(() => setLoggedIn(false));
  }, []);

  const handleSignOut = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setLoggedIn(false);
    window.location.href = '/';
  };

  const CartButton = () => (
    <button
      onClick={openCart}
      className="relative inline-flex items-center justify-center h-10 w-10 rounded-md text-foreground hover:bg-muted transition-colors"
      aria-label={totalUnits > 0 ? `Open cart, ${totalUnits} item${totalUnits !== 1 ? 's' : ''}` : 'Open cart'}
    >
      <ShoppingBag className="h-5 w-5" />
      {totalUnits > 0 && (
        <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px] bg-primary text-primary-foreground glow-pulse font-bold">
          {totalUnits > 99 ? '99+' : totalUnits}
        </span>
      )}
    </button>
  );

  return (
    <>
      <TopBanner />
      <nav
        className={`sticky top-0 left-0 right-0 z-50 backdrop-blur-md transition-all duration-300 ${
          scrolled
            ? 'bg-background/90 border-b border-border shadow-[0_8px_24px_-16px_hsl(var(--primary)/0.25)]'
            : 'bg-background/70 border-b border-border/40'
        }`}
      >
        <div className="container flex items-center justify-between h-16 md:h-20">
          <Link href="/" className="flex items-center">
            <span className="text-xl md:text-2xl font-bold tracking-tight text-foreground" style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>pureform</span>
          </Link>

          {/* Desktop */}
          <div className="hidden md:flex items-center justify-center gap-8 absolute left-1/2 -translate-x-1/2">
            <Link href="/" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Home</Link>
            <Link href="/products" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Catalogue</Link>
            <Link href="/research" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Research</Link>
            <Link href="/lab-reports" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Lab Reports</Link>
            <Link href="/faq" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">FAQs</Link>
            <Link href="/contact" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Contact</Link>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <CartButton />
            {loggedIn === false ? (
              <>
                <Button variant="hero" size="sm" render={<Link href="/login" />}>Log In</Button>
                <Button variant="hero-outline" size="sm" render={<Link href="/signup" />}>Sign Up</Button>
              </>
            ) : loggedIn === true ? (
              <>
                <Button variant="outline" size="sm" onClick={handleSignOut} className="gap-1.5">
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </Button>
                <Button variant="ghost" size="icon" className="rounded-full" render={<Link href="/account" />}>
                  <User className="h-4 w-4" />
                </Button>
              </>
            ) : null}
          </div>

          {/* Mobile */}
          <div className="flex md:hidden items-center gap-2">
            <CartButton />
            <button
              onClick={() => setOpen(!open)}
              className="p-2 text-foreground"
              aria-label={open ? 'Close menu' : 'Toggle menu'}
              aria-expanded={open}
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {open && (
          <div className="md:hidden bg-background/95 backdrop-blur-xl border-b border-border animate-fade-in">
            <div className="container py-6 flex flex-col gap-4 menu-stagger">
              <Link href="/" onClick={() => setOpen(false)} className="text-sm font-medium py-2">Home</Link>
              <Link href="/products" onClick={() => setOpen(false)} className="text-sm font-medium py-2">Catalogue</Link>
              <Link href="/research" onClick={() => setOpen(false)} className="text-sm font-medium py-2">Research</Link>
              <Link href="/lab-reports" onClick={() => setOpen(false)} className="text-sm font-medium py-2">Lab Reports</Link>
              <Link href="/faq" onClick={() => setOpen(false)} className="text-sm font-medium py-2">FAQs</Link>
              <Link href="/contact" onClick={() => setOpen(false)} className="text-sm font-medium py-2">Contact</Link>
              {loggedIn === false ? (
                <>
                  <Link href="/login" onClick={() => setOpen(false)} className="text-sm font-medium py-2">Log In</Link>
                  <Button variant="hero-outline" className="mt-2 w-full" onClick={() => setOpen(false)} render={<Link href="/signup" />}>Sign Up</Button>
                </>
              ) : loggedIn === true ? (
                <>
                  <Link href="/account" onClick={() => setOpen(false)} className="text-sm font-medium py-2 flex items-center gap-2">
                    <User className="h-4 w-4" /> My Account
                  </Link>
                  <Button variant="outline" className="mt-2 w-full gap-1.5" onClick={() => { handleSignOut(); setOpen(false); }}>
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </Button>
                </>
              ) : null}
              <Button variant="hero" className="mt-2 w-full glow-primary glow-primary-hover" onClick={() => setOpen(false)} render={<Link href="/products" />}>Explore Research Materials</Button>
            </div>
          </div>
        )}
      </nav>
    </>
  );
}
