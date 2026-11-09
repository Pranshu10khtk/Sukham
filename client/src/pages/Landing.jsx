import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sun,
  CheckCircle2,
  Calendar,
  Sparkles,
  Shield,
  ArrowRight,
  Leaf,
  Layers,
  Heart,
  Menu,
  X,
} from 'lucide-react';
import SukhamLogo from '../components/SukhamLogo';
import { useAuth } from '../context/AuthContext';

export default function Landing() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="landing-page-wrapper">
      {/* Main Navbar */}
      <header className="landing-navbar">
        <div className="landing-container nav-container">
          {/* Brand Logo */}
          <Link to="/" className="landing-brand-link" aria-label="Sukham Home">
            <div className="brand-symbol">
              <SukhamLogo size={34} variant="icon" />
            </div>
            <div className="brand-name-group">
              <span className="brand-name">Sukham</span>

            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="landing-nav-links">
            <a href="#features" className="nav-link">Features</a>
            <a href="#how-it-works" className="nav-link">How It Works</a>
            <a href="#philosophy" className="nav-link">Philosophy</a>
          </nav>

          {/* Header Action Buttons */}
          <div className="landing-nav-actions">
            {user ? (
              <Link to="/dashboard" className="btn-primary-calm">
                <span>Go to Dashboard</span>
                <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary-calm">
                  Log In
                </Link>
                <Link to="/signup" className="btn-primary-calm">
                  <span>Get Started</span>
                  <ArrowRight size={16} />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            className="mobile-nav-toggle"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="landing-mobile-menu">
            <a
              href="#features"
              className="mobile-nav-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="mobile-nav-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              How It Works
            </a>
            <a
              href="#philosophy"
              className="mobile-nav-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              Philosophy
            </a>
            <div className="mobile-menu-buttons">
              {user ? (
                <Link
                  to="/dashboard"
                  className="btn-primary-calm full-width"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="btn-secondary-calm full-width"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Log In
                  </Link>
                  <Link
                    to="/signup"
                    className="btn-primary-calm full-width"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Get Started Free
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="landing-hero">
        <div className="landing-container hero-container">
          <div className="hero-content">
            <div className="hero-badge">
              <Leaf size={15} className="hero-badge-icon" />
              <span>Mindful Task Management</span>
            </div>

            <h1 className="hero-title">
              Make space for what matters.
            </h1>

            <p className="hero-subtitle">
              A calmer way to organize your tasks, build meaningful routines, and focus on what matters most.
            </p>

            <div className="hero-actions">
              <Link to="/signup" className="btn-hero-primary">
                <span>Start for Free</span>
                <ArrowRight size={18} />
              </Link>
              <Link to="/login" className="btn-hero-secondary">
                <span>Sign In to Your Space</span>
              </Link>
            </div>

            <div className="hero-trust-points">
              <div className="trust-point">
                <CheckCircle2 size={16} className="trust-icon" />
                <span>Zero overwhelming notifications</span>
              </div>
              <div className="trust-point">
                <Shield size={16} className="trust-icon" />
                <span>Private & secure task flow</span>
              </div>
              <div className="trust-point">
                <Heart size={16} className="trust-icon" />
                <span>Designed for mindful peace</span>
              </div>
            </div>
          </div>

          {/* Hero Visual Preview Card */}
          <div className="hero-visual">
            <div className="hero-preview-card">
              <div className="preview-card-header">
                <div className="preview-window-dots">
                  <span className="dot dot-sage" />
                  <span className="dot dot-amber" />
                  <span className="dot dot-forest" />
                </div>
                <div className="preview-date-badge">
                  <Sun size={14} color="#A16A1E" />
                  <span>My Day Focus</span>
                </div>
              </div>

              <div className="preview-greeting">
                <h3>Good morning. Take a breath.</h3>
                <p>3 peaceful intentions scheduled for today</p>
              </div>



              {/* Mock Tasks Showcase */}
              <div className="preview-tasks-list">
                <div className="preview-task-item done">
                  <div className="mock-checkbox done">
                    <CheckCircle2 size={16} />
                  </div>
                  <div className="mock-task-info">
                    <span className="mock-task-title done">Morning meditation & herbal tea</span>
                    <span className="mock-task-meta">Health • Completed</span>
                  </div>
                </div>

                <div className="preview-task-item active">
                  <div className="mock-checkbox active" />
                  <div className="mock-task-info">
                    <span className="mock-task-title">Design mindful UI components</span>
                    <span className="mock-task-meta">Work • High Priority</span>
                  </div>
                  <span className="preview-tag-high">Today</span>
                </div>

                <div className="preview-task-item">
                  <div className="mock-checkbox" />
                  <div className="mock-task-info">
                    <span className="mock-task-title">Evening walk in the park</span>
                    <span className="mock-task-meta">Personal • 6:00 PM</span>
                  </div>
                  <span className="preview-tag-low">Pending</span>
                </div>
              </div>

              <div className="preview-card-footer">
                <div className="footer-status">
                  <Sparkles size={15} color="var(--forest-primary)" />
                  <span>Peaceful mind state active</span>
                </div>
                <span className="footer-progress">1 of 3 finished</span>
              </div>
            </div>
          </div>
        </div>
      </section>



      {/* Features Section */}
      <section id="features" className="landing-features">
        <div className="landing-container">
          <div className="section-header text-center">
            <span className="section-eyebrow">A BETTER WAY TO PLAN YOUR DAY</span>
            <h2 className="section-title">A little more focus, a little less stress</h2>
            <p className="section-subtitle">
              Life gets busy. Sukham helps you keep track of what matters, focus on today, and take things one step at a time.
            </p>
          </div>

          <div className="features-grid">
            {/* Feature 1 */}
            <div className="feature-card">
              <div className="feature-icon-wrapper" style={{ backgroundColor: '#FEF6EB', color: '#A16A1E' }}>
                <Sun size={24} />
              </div>
              <h3 className="feature-title">Focus on Today</h3>
              <p className="feature-description">
                Start your day with a clear mind. See what needs to be done today without worrying about everything else.
              </p>
            </div>


            {/* Feature 2 */}
            <div className="feature-card">
              <div className="feature-icon-wrapper" style={{ backgroundColor: '#E8EEE3', color: '#315C45' }}>
                <Layers size={24} />
              </div>
              <h3 className="feature-title">Keep Things Organized</h3>
              <p className="feature-description">
                Keep your study, work, health, and personal tasks in one place. Everything has its own space.
              </p>
            </div>


            {/* Feature 3 */}
            <div className="feature-card">
              <div className="feature-icon-wrapper" style={{ backgroundColor: '#FDF1EE', color: '#B84737' }}>
                <Calendar size={24} />
              </div>
              <h3 className="feature-title">Know What Matters Most</h3>
              <p className="feature-description">
                Not every task needs your attention right away. Set priorities and focus on what matters first.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="feature-card">
              <div className="feature-icon-wrapper" style={{ backgroundColor: '#EEF5F0', color: '#315C45' }}>
                <Shield size={24} />
              </div>
              <h3 className="feature-title">Your Tasks, Your Space</h3>
              <p className="feature-description">
                Your tasks are personal. Keep them private and manage your day in a space that is yours.
              </p>
            </div>
          </div>
        </div>
      </section>




      {/* How It Works Section */}
      <section id="how-it-works" className="landing-how-it-works">
        <div className="landing-container">
          <div className="section-header text-center">
            <span className="section-eyebrow">HOW IT WORKS</span>
            <h2 className="section-title">A simple way to get through your day</h2>
            <p className="section-subtitle">
              Add your tasks, plan your day, and check things off as you go. That's all there is to it.
            </p>
          </div>

          <div className="steps-row">
            <div className="step-card">
              <div className="step-number">01</div>
              <h3 className="step-title">Add Your Tasks</h3>
              <p className="step-description">
                Got something to do? Add it to Sukham whenever it comes to mind. Give it a name, choose a category, and set a due date if you need one.
              </p>
            </div>

            <div className="step-connector" />

            <div className="step-card">
              <div className="step-number">02</div>
              <h3 className="step-title">Plan Your Day</h3>
              <p className="step-description">
                Open My Day and decide what you want to focus on. Pick a few important tasks and take them one at a time.
              </p>
            </div>

            <div className="step-connector" />

            <div className="step-card">
              <div className="step-number">03</div>
              <h3 className="step-title">Get Things Done</h3>
              <p className="step-description">
                Finish a task and mark it as complete. See how far you've come, and feel good about the progress you're making.
              </p>
            </div>
          </div>
        </div>
      </section>


      {/* Philosophy Section */}
      <section id="philosophy" className="landing-philosophy">
        <div className="landing-container">
          <div className="philosophy-box">
            <div className="philosophy-icon">
              <SukhamLogo size={36} variant="icon" />
            </div>
            <span className="section-eyebrow">OUR PHILOSOPHY</span>
            <h2 className="philosophy-quote">You don't have to do it all.</h2>
            <p className="section-subtitle">
              A little more clarity. A little less pressure.
            </p>
            <div className="philosophy-text">
              <p>
                Sukham (सुखम्) is about finding ease in the way we live and work.
              </p>
              <p>
                We believe productivity shouldn't mean filling every moment of your day. It's about knowing what matters, making time for it, and being okay with the things that can wait.
              </p>
              <p>
                That's why we built Sukham — a simple place to organize your day, focus on what matters, and take things one step at a time.
              </p>
              <p>
                Because a good day isn't about doing everything. It's about making progress in your own way.
              </p>
            </div>
            <div className="philosophy-cta">
              <Link to="/signup" className="btn-hero-primary">
                <span>Create Your Account</span>
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>


      {/* Footer */}
      <footer className="landing-footer">
        <div className="landing-container footer-content">
          <div className="footer-brand">
            <div className="brand-symbol">
              <SukhamLogo size={28} variant="icon" />
            </div>
            <span className="footer-brand-title">Sukham</span>
            <p className="footer-motto">
              Mindful task flow for thoughtful individuals.
            </p>
          </div>

          <div className="footer-links-group">
            <span className="footer-links-heading">Navigation</span>
            <Link to="/" className="footer-link">Home</Link>
            <Link to="/login" className="footer-link">Login</Link>
            <Link to="/signup" className="footer-link">Sign Up</Link>
            <Link to="/dashboard" className="footer-link">Dashboard</Link>
          </div>

          <div className="footer-links-group">
            <span className="footer-links-heading">Views</span>
            <Link to="/dashboard/my-day" className="footer-link">My Day</Link>
            <Link to="/dashboard/tasks" className="footer-link">All Tasks</Link>
            <Link to="/dashboard/categories" className="footer-link">Categories</Link>
            <Link to="/dashboard/settings" className="footer-link">Settings</Link>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="landing-container footer-bottom-container">
            <p>© {new Date().getFullYear()} Sukham. All rights reserved.</p>
            <div className="footer-social-links" aria-label="Social media login and signup">
              <a
                href="https://www.instagram.com/accounts/login/"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-link"
                aria-label="Instagram Login & Sign Up"
                title="Instagram"
              >
                <svg
                  width={18}
                  height={18}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>

              <a
                href="https://x.com/login"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-link"
                aria-label="X (formerly Twitter) Login & Sign Up"
                title="X"
              >
                <svg
                  width={16}
                  height={16}
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>

              <a
                href="https://www.linkedin.com/login"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-link"
                aria-label="LinkedIn Login & Sign Up"
                title="LinkedIn"
              >
                <svg
                  width={17}
                  height={17}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                  <rect width="4" height="12" x="2" y="9" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

