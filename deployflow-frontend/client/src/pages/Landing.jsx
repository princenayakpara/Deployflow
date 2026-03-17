import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/Landing.css';

const logsData = [
  { text: "> deployflow deploy --prod", class: "log-cmd" },
  { text: "DeployFlow CLI v1.0.4", delay: 300 },
  { text: "✓ Found package.json (ReactApp)", class: "log-success", delay: 600 },
  { text: "⚙ Building application...", delay: 400 },
  { text: "  - Installing dependencies...", delay: 800 },
  { text: "  - Compiling assets...", delay: 1200 },
  { text: "✓ Build completed in 1.2s", class: "log-success", delay: 800 },
  { text: "⚙ Uploading to global edge network...", delay: 400 },
  { text: "✓ Asset routing configured", class: "log-success", delay: 700 },
  { text: "✓ SSL certificate generated automatically", class: "log-success", delay: 500 },
  { text: " ", delay: 200 },
  { text: "🚀 SUCCESS! Deployed to:", class: "log-success", delay: 300 },
  { text: "https://myapp.deployflow.app", class: "log-cmd", delay: 200 }
];

export default function Landing() {
  const [navScrolled, setNavScrolled] = useState(false);
  const [isAnnual, setIsAnnual] = useState(false);
  
  const heroLogsRef = useRef(null);
  const demoLogsRef = useRef(null);
  const scrollTerminalRun = useRef(false);



  useEffect(() => {
    // Add font links to document dynamically if they don't exist
    if (!document.getElementById('landing-fonts')) {
      const link = document.createElement('link');
      link.id = 'landing-fonts';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&family=Syne:wght@400;600;700;800&family=Inter:wght@400;500;600&display=swap';
      document.head.appendChild(link);
    }

    const handleScroll = () => {
      setNavScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const runTerminalAnimation = async (container) => {
    if (!container) return;
    container.innerHTML = '';
    for (const log of logsData) {
      if (!container) return;
      await new Promise(r => setTimeout(r, log.delay || 100));
      const p = document.createElement('div');
      p.className = `log-line ${log.class || ''}`;
      p.textContent = log.text;
      container.appendChild(p);
      
      requestAnimationFrame(() => {
        setTimeout(() => p.style.opacity = '1', 10);
      });
      container.scrollTop = container.scrollHeight;
    }
  };

  // Removed animateSteps in favor of scroll-driven logic in useEffect

  const animateStats = () => {
    const stats = document.querySelectorAll('.landing-page .stat-num');
    stats.forEach(stat => {
      if (stat.getAttribute('data-animated')) return;
      stat.setAttribute('data-animated', 'true');
      const target = parseFloat(stat.getAttribute('data-target'));
      const duration = 2000;
      const start = performance.now();
      
      const update = (time) => {
        const elapsed = time - start;
        const progress = Math.min(elapsed / duration, 1);
        const easeOutQuart = 1 - Math.pow(1 - progress, 4);
        const current = (target * easeOutQuart).toFixed(target % 1 === 0 ? 0 : 2);
        
        stat.innerText = target === 99.99 ? "99.99" : current;
        if (progress < 1) requestAnimationFrame(update);
      };
      requestAnimationFrame(update);
    });
  };

  useEffect(() => {
    const handleScrollSteps = () => {
      const section = document.getElementById('how-it-works');
      const fill = document.getElementById('step-fill');
      const steps = document.querySelectorAll('.landing-page .step');
      
      if (!section || !fill) return;

      const rect = section.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      
      // Calculate progress: starts when section top is at 80% of viewport, 
      // ends when section top is at 20% of viewport
      const start = windowHeight * 0.8;
      const end = windowHeight * 0.2;
      let progress = (start - rect.top) / (start - end);
      progress = Math.max(0, Math.min(1, progress));

      fill.style.width = `${progress * 100}%`;

      // Activate circles based on progress
      steps.forEach((step, idx) => {
        const threshold = (idx) / (steps.length - 1);
        if (progress >= threshold) {
          step.classList.add('active');
        } else {
          step.classList.remove('active');
        }
      });
    };

    window.addEventListener('scroll', handleScrollSteps);
    // Trigger once on mount
    handleScrollSteps();

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
          if (entry.target.id === 'demo') {
            animateStats();
            if(!scrollTerminalRun.current && demoLogsRef.current) {
              runTerminalAnimation(demoLogsRef.current);
              scrollTerminalRun.current = true;
            }
          }
        }
      });
    }, { threshold: 0.1 });

    const elements = document.querySelectorAll('.landing-page .reveal, .landing-page #demo');
    elements.forEach(el => observer.observe(el));

    // Run hero terminal after mount
    setTimeout(() => {
      if (heroLogsRef.current) runTerminalAnimation(heroLogsRef.current);
    }, 1000);

    return () => {
      window.removeEventListener('scroll', handleScrollSteps);
      elements.forEach(el => observer.unobserve(el));
    };
  }, []);

  return (
    <div className="landing-page">
      {/* 1. Navbar */}
      <nav id="navbar" className={navScrolled ? 'scrolled' : ''}>
        <div className="nav-container">
          <Link to="/" className="logo">
            <div className="logo-icon">DF</div>
            <span className="logo-text">DeployFlow</span>
          </Link>
          <div className="nav-links">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#pricing">Pricing</a>
            <a href="#demo">Demo</a>
          </div>
          <div className="nav-actions">
            <Link to="/login" className="btn btn-ghost">Log in</Link>
            <Link to="/login" className="btn btn-primary">Start for free</Link>
            <button className="menu-toggle">☰</button>
          </div>
        </div>
      </nav>

      {/* 2. Hero Section */}
      <section className="hero text-center">
        <div className="hero-glow"></div>
        <div className="hero-content">
          <div className="badge reveal">Now in public beta ✦</div>
          <h1 className="reveal delay-1">Deploy anything.<br/>In seconds.</h1>
          <p className="reveal delay-2">Connect your GitHub repo, pick a framework, and go live on a global edge network — no config required.</p>
          <div className="hero-ctas reveal delay-3">
            <Link to="/login" className="btn btn-primary" style={{ padding: '16px 32px', fontSize: '1.1rem' }}>Start deploying free</Link>
            <a href="#demo" className="btn btn-ghost" style={{ padding: '16px 32px', fontSize: '1.1rem' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '8px' }}><path d="M8 5v14l11-7z"/></svg>
              View demo
            </a>
          </div>
        </div>

        <div className="terminal-container reveal delay-3" id="hero-terminal">
          <div className="floating-badge badge-1">✓ Ready</div>
          <div className="floating-badge badge-2">⚡ Building</div>
          <div className="terminal-header">
            <div className="term-dot r"></div><div className="term-dot y"></div><div className="term-dot g"></div>
          </div>
          <div className="terminal-body" id="hero-logs" ref={heroLogsRef}>
            {/* Logs injected via JS */}
          </div>
        </div>
      </section>

      {/* 3. Social Proof */}
      <section className="social-proof reveal">
        <p>Trusted by developers at</p>
        <div className="logos max-w">
          <svg viewBox="0 0 100 30" fill="currentColor" style={{ height: 24, maxWidth: 120 }}><text x="0" y="20" fontFamily="var(--font-heading)" fontWeight="bold" fontSize="20">Acme Corp</text></svg>
          <svg viewBox="0 0 100 30" fill="currentColor" style={{ height: 24, maxWidth: 120 }}><text x="0" y="20" fontFamily="var(--font-heading)" fontWeight="bold" fontSize="20">GlobalNet</text></svg>
          <svg viewBox="0 0 100 30" fill="currentColor" style={{ height: 24, maxWidth: 120 }}><text x="0" y="20" fontFamily="var(--font-heading)" fontWeight="bold" fontSize="20">TechFlow</text></svg>
          <svg viewBox="0 0 100 30" fill="currentColor" style={{ height: 24, maxWidth: 120 }}><text x="0" y="20" fontFamily="var(--font-heading)" fontWeight="bold" fontSize="20">HyperApp</text></svg>
          <svg viewBox="0 0 100 30" fill="currentColor" style={{ height: 24, maxWidth: 120 }}><text x="0" y="20" fontFamily="var(--font-heading)" fontWeight="bold" fontSize="20">DataSync</text></svg>
        </div>
      </section>

      {/* 4. Features Grid */}
      <section id="features" className="features max-w">
        <h2 className="section-title reveal">Everything you need to ship</h2>
        <div className="grid-3x2">
          {[{i:'⚡', t:'Instant Deployments', d:'Push to GitHub and go live in under 60 seconds.'},
            {i:'🌐', t:'Global Edge Network', d:'App deployed to 27 locations worldwide. Sub-50ms latency.'},
            {i:'🔒', t:'Auto SSL', d:'Free wildcard SSL certificates provisioned automatically.'},
            {i:'📊', t:'Real-time Logs', d:'Stream build and runtime logs live via WebSockets.'},
            {i:'🔄', t:'Rollback Instantly', d:'One-click instant rollback to any previous deployment.'},
            {i:'🌍', t:'Custom Domains', d:'Add your custom domain in 30 seconds. Point CNAME. Done.'}]
            .map((f, i) => (
            <div key={i} className={`feature-card reveal delay-${(i % 3) + 1}`}>
              <div className="feature-icon">{f.i}</div>
              <h3>{f.t}</h3>
              <p>{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. How It Works */}
      <section id="how-it-works" className="steps">
        <h2 className="section-title reveal">Deploy in 3 steps</h2>
        <div className="steps-container">
          <div className="step-line"><div className="step-line-fill" id="step-fill"></div></div>
          {[{n:1, t:'Connect', d:'Link your GitHub repository in one click.'},
            {n:2, t:'Configure', d:'Choose framework and set env vars.'},
            {n:3, t:'Deploy', d:'Click deploy. We automatically build and serve globally.'}]
            .map((s, i) => (
            <div key={i} className={`step reveal delay-${i}`} data-step={s.n}>
              <div className="step-num">{s.n}</div>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Demo & Stats */}
      <section id="demo" className="demo-stats">
        <div className="demo-visual reveal">
          <div className="terminal-container" id="scroll-terminal">
            <div className="terminal-header">
              <div className="term-dot r"></div><div className="term-dot y"></div><div className="term-dot g"></div>
            </div>
            <div className="terminal-body" id="demo-logs" ref={demoLogsRef}>
            </div>
          </div>
        </div>
        <div className="demo-text reveal delay-1">
          <h2>Watch it deploy.<br/>It's that fast.</h2>
          <p>Stop waiting on slow CI/CD pipelines. Our distributed build infrastructure compiles your code instantly and caches dependencies intelligently.</p>
          <div className="stats-grid">
            {[{n:45, l:'Avg build time (sec)'},{n:99.99, l:'Uptime guarantee (%)'},{n:27, l:'Global edge nodes'},{n:10, l:'Thousands of devs'}]
              .map((s, i) => (
              <div key={i} className="stat-card">
                <div className="stat-num" data-target={s.n}>0</div>
                <div className="stat-label">{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Pricing */}
      <section id="pricing" className="pricing">
        <h2 className="section-title reveal">Simple, transparent pricing</h2>
        <div className="billing-toggle reveal">
          <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Monthly</span>
          <div className={`toggle-switch ${isAnnual ? 'annual' : ''}`} id="billing-toggle" onClick={() => setIsAnnual(!isAnnual)}>
            <div className="toggle-knob"></div>
          </div>
          <span style={{ fontWeight: 600 }}>Annually</span>
          <span className="discount">Save 20%</span>
        </div>
        
        <div className="pricing-grid">
          <div className="price-card reveal delay-1">
            <h3 className="plan-name">Hobby</h3>
            <div className="price">$0<span>/mo</span></div>
            <p className="plan-desc">Perfect for side projects and personal websites.</p>
            <ul className="feature-list">
              <li>3 Projects</li>
              <li>100 Deployments / month</li>
              <li>Community Support</li>
              <li>Basic Edge Network</li>
            </ul>
            <Link to="/login" className="btn btn-ghost">Start Building</Link>
          </div>
          
          <div className="price-card pro reveal delay-2">
            <div className="pro-badge">Most Popular</div>
            <h3 className="plan-name">Pro</h3>
            <div className="price" style={{ opacity: 1, transition: 'opacity 0.2s' }}>
              ${isAnnual ? '15' : '19'}<span>/mo</span>
            </div>
            <p className="plan-desc">For professionals and growing applications.</p>
            <ul className="feature-list">
              <li>Unlimited Projects</li>
              <li>Unlimited Deployments</li>
              <li>Custom Domains</li>
              <li>Priority Email Support</li>
              <li>Advanced Analytics</li>
            </ul>
            <Link to="/login" className="btn btn-primary">Start 14-day trial</Link>
          </div>
          
          <div className="price-card reveal delay-3">
            <h3 className="plan-name">Team</h3>
            <div className="price" style={{ opacity: 1, transition: 'opacity 0.2s' }}>
              ${isAnnual ? '39' : '49'}<span>/mo</span>
            </div>
            <p className="plan-desc">For teams requiring collaboration and security.</p>
            <ul className="feature-list">
              <li>Up to 10 Team Members</li>
              <li>Role-based Access (RBAC)</li>
              <li>SAML Single Sign-On</li>
              <li>99.99% Uptime SLA</li>
              <li>24/7 Dedicated Support</li>
            </ul>
            <a href="mailto:sales@deployflow.app" className="btn btn-ghost">Contact Sales</a>
          </div>
        </div>
      </section>

      {/* 8. Testimonials */}
      <section className="testimonials">
        <div className="max-w">
          <h2 className="section-title reveal">Loved by developers</h2>
          <div className="testi-grid">
            {[{a:'SJ', n:'Sarah Jenkins', r:'Lead Engineer, HyperApp', q:'DeployFlow replaced our entire complex AWS pipeline. What used to take 20 minutes now takes 45 seconds. It\'s magical.'},
              {a:'MK', n:'Marcus King', r:'CTO, DataSync', q:'The real-time logs and instant rollbacks saved us during a catastrophic bug out there.'},
              {a:'AL', n:'Alex Lee', r:'Indie Hacker', q:'I literally connected my GitHub repo and it just worked. Zero configuration needed for my Next.js site.'}]
              .map((t, i) => (
              <div key={i} className={`testi-card reveal delay-${i+1}`}>
                <div className="stars">★★★★★</div>
                <p className="quote">"{t.q}"</p>
                <div className="author">
                  <div className="avatar">{t.a}</div>
                  <div className="a-info">
                    <h4>{t.n}</h4>
                    <p>{t.r}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. CTA Banner */}
      <section className="cta-banner">
        <div className="cta-inner reveal">
          <h2>Ready to ship your first project?</h2>
          <p>Join 10,000+ developers deploying faster with DeployFlow.</p>
          <Link to="/login" className="btn btn-primary" style={{ padding: '16px 40px', fontSize: '1.1rem', boxShadow: '0 10px 30px -10px var(--bg-dark)' }}>Start for free — no credit card required</Link>
          <span className="small-text">Free tier includes 3 projects and 100 deployments/month</span>
        </div>
      </section>

      {/* 10. Footer */}
      <footer>
        <div className="footer-grid">
          <div className="f-col">
            <Link to="/" className="logo">
              <div className="logo-icon">DF</div>
              <span className="logo-text">DeployFlow</span>
            </Link>
            <p className="f-desc">The modern deployment platform for frontend teams and independent developers. Ship faster.</p>
          </div>
          <div className="f-col">
            <h4>Product</h4>
            <ul><li><a href="#features">Features</a></li><li><a href="#demo">Integrations</a></li><li><a href="#pricing">Pricing</a></li></ul>
          </div>
          <div className="f-col">
            <h4>Company</h4>
            <ul><li><a href="#!">About Us</a></li><li><a href="#!">Careers</a></li><li><a href="#!">Blog</a></li></ul>
          </div>
          <div className="f-col">
            <h4>Developers</h4>
            <ul><li><a href="#!">Documentation</a></li><li><a href="#!">API Reference</a></li><li><a href="#!">GitHub</a></li></ul>
          </div>
          <div className="f-col">
            <h4>Legal</h4>
            <ul><li><a href="#!">Privacy Policy</a></li><li><a href="#!">Terms of Service</a></li></ul>
          </div>
        </div>
        <div className="f-bottom">
          <p>© 2026 DeployFlow Inc. All rights reserved.</p>
          <div className="socials">
            <a href="#!">GITHUB</a>
            <a href="#!">TWITTER</a>
            <a href="#!">DISCORD</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
