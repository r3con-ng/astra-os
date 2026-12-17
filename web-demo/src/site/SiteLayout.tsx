import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  ArrowUpRight,
  ExternalLink,
  Github,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BrandWordmark } from '../components/Brand';
import { BRAND } from '../config/branding';
import { cx } from '../core/format';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/roadmap', label: 'Roadmap' },
  { to: '/contribute', label: 'Contribute' },
  { to: '/privacy', label: 'Privacy' },
] as const;

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, left: 0, behavior: reduce ? 'auto' : 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export function SiteLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <div className="site">
      <ScrollToTop />
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="site-header">
        <div className="site-header-inner">
          <Link to="/" className="site-brand">
            <BrandWordmark />
          </Link>

          <nav className="site-nav" aria-label="Primary">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={'end' in link ? link.end : false}
                className={({ isActive }) => cx('site-nav-link', isActive && 'is-active')}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="site-header-actions">
            <span className="site-status-pill" title={BRAND.statusDetail}>
              <i aria-hidden="true" />
              Phase 1A alpha
            </span>
            <Link to="/demo" className="btn btn-primary btn-sm site-header-cta">
              Open demo <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <button
              type="button"
              className="site-menu-btn"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="site-mobile-nav"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            >
              {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div id="site-mobile-nav" className="site-mobile-nav">
            <nav aria-label="Mobile">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={'end' in link ? link.end : false}
                  className={({ isActive }) => cx('site-mobile-link', isActive && 'is-active')}
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>
            <div className="site-mobile-actions">
              <Link to="/demo" className="btn btn-primary">
                Open the live demo <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <a className="btn btn-ghost" href={BRAND.github} target="_blank" rel="noopener noreferrer nofollow">
                <Github size={16} aria-hidden="true" /> GitHub <ExternalLink size={13} aria-hidden="true" />
              </a>
            </div>
            <p className="site-mobile-note">
              <ShieldCheck size={13} aria-hidden="true" /> Phase 1A infrastructure alpha · No bootable ISO yet
            </p>
          </div>
        )}
      </header>

      <main id="main" className="site-main" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <div className="site-footer-brand">
            <BrandWordmark />
            <p>{BRAND.subline}</p>
            <div className="site-footer-status">
              <span className="site-status-pill">
                <i aria-hidden="true" /> {BRAND.status}
              </span>
              <span>{BRAND.statusDetail}</span>
            </div>
          </div>

          <div className="site-footer-cols">
            <div className="site-footer-col">
              <h2>Explore</h2>
              <Link to="/demo">Desktop demo</Link>
              <Link to="/about">About the project</Link>
              <Link to="/roadmap">Roadmap</Link>
              <Link to="/contribute">Contribute</Link>
            </div>
            <div className="site-footer-col">
              <h2>Project</h2>
              <a href={BRAND.github} target="_blank" rel="noopener noreferrer nofollow">
                GitHub repository <ExternalLink size={11} aria-hidden="true" />
              </a>
              <a href={BRAND.githubIssues} target="_blank" rel="noopener noreferrer nofollow">
                Issues &amp; ideas <ExternalLink size={11} aria-hidden="true" />
              </a>
              <Link to="/privacy">Privacy &amp; local data</Link>
              <Link to="/404">Not found page</Link>
            </div>
            <div className="site-footer-col site-footer-col-wide">
              <h2>An honest note</h2>
              <p>{BRAND.independence}</p>
            </div>
          </div>
        </div>
        <div className="site-footer-bottom">
          <span>© {new Date().getFullYear()} Astra OS contributors · Independent educational project</span>
          <span>
            Built with React, TypeScript &amp; Vite · Web Demo {BRAND.version.replace(' web concept', '')}
          </span>
        </div>
      </footer>
    </div>
  );
}
