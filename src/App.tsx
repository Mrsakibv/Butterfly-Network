/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { lazy, Suspense, useState, useEffect } from 'react';
import { RouterProvider, useRouter } from './hooks/useRouter';
import { ToastProvider } from './hooks/useToast';
import { AuthProvider } from './hooks/useAuth';
import { ToastContainer } from './components/ToastContainer';
import { ParticleBackground } from './components/ParticleBackground';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { JoinModal } from './components/JoinModal';
import { FloatingNotificationButton } from './components/FloatingNotificationButton';
import { supabase } from './lib/supabase';
import { updateSeo } from './lib/seo';

// Pages
import { HomePage } from './pages/HomePage';
import { GamesPage } from './pages/GamesPage';
import { GameDetailPage } from './pages/GameDetailPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { HowToPlayPage } from './pages/HowToPlayPage';
import { FaqPage } from './pages/FaqPage';
import { RulesPage } from './pages/RulesPage';
import { TermsPage } from './pages/TermsPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { PricingPage } from './pages/PricingPage';
import { RankComparisonPage } from './pages/RankComparisonPage';
import { ApplyPage } from './pages/ApplyPage';
import { ApplicationFormPage } from './pages/ApplicationFormPage';
import { ContactPage } from './pages/ContactPage';
import { EventsPage } from './pages/EventsPage';
import { GalleryPage } from './pages/GalleryPage';
import { CommandsPage } from './pages/CommandsPage';
import { VotePage } from './pages/VotePage';
import { PlayersPage } from './pages/PlayersPage';
import { LoginPage } from './pages/LoginPage';
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((module) => ({ default: module.ProfilePage }))
);
const ProfileEditPage = lazy(() =>
  import('./pages/ProfileEditPage').then((module) => ({ default: module.ProfileEditPage }))
);
import { BlogPage } from './pages/BlogPage';
import { UpdatePasswordPage } from './pages/UpdatePasswordPage';
const SocialPage = lazy(() =>
  import('./pages/SocialPage').then((module) => ({ default: module.SocialPage }))
);
import { AdminStore } from './pages/admin/AdminStore';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { StoreCheckoutPage } from './pages/StoreCheckoutPage';
import { StoreOrderConfirmationPage } from './pages/StoreOrderConfirmationPage';

// Admin Pages
import { motion, AnimatePresence, MotionConfig, useReducedMotion } from 'motion/react';
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const AdminImportantLinks = lazy(() => import('./pages/admin/AdminImportantLinks').then((m) => ({ default: m.AdminImportantLinks })));
const AdminQuickAccess = lazy(() => import('./pages/admin/AdminQuickAccess').then((m) => ({ default: m.AdminQuickAccess })));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings').then((m) => ({ default: m.AdminSettings })));
const AdminGameModes = lazy(() => import('./pages/admin/AdminGameModes').then((m) => ({ default: m.AdminGameModes })));
const AdminPages = lazy(() => import('./pages/admin/AdminPages').then((m) => ({ default: m.AdminPages })));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers').then((m) => ({ default: m.AdminUsers })));
const AdminContentSection = lazy(() => import('./pages/admin/AdminContentSection').then((m) => ({ default: m.AdminContentSection })));
const AdminHomeContent = lazy(() => import('./pages/admin/AdminHomeContent').then((m) => ({ default: m.AdminHomeContent })));
const AdminSocial = lazy(() => import('./pages/admin/AdminSocial').then((m) => ({ default: m.AdminSocial })));
const AdminApplications = lazy(() => import('./pages/admin/AdminApplications').then((m) => ({ default: m.AdminApplications })));
const DynamicPage = lazy(() => import('./pages/DynamicPage').then((m) => ({ default: m.DynamicPage })));
const LoginRequiredPage = lazy(() => import('./pages/LoginRequiredPage').then((m) => ({ default: m.LoginRequiredPage })));
const AfkRewardsPage = lazy(() => import('./pages/AfkRewardsPage').then((m) => ({ default: m.AfkRewardsPage })));
const MorePage = lazy(() => import('./pages/MorePage').then((m) => ({ default: m.MorePage })));
const AdminLeaderboard = lazy(() => import('./pages/admin/AdminLeaderboard').then((m) => ({ default: m.AdminLeaderboard })));
const AdminSeasons = lazy(() => import('./pages/admin/AdminSeasons').then((m) => ({ default: m.AdminSeasons })));
const AdminMinecraft = lazy(() => import('./pages/admin/AdminMinecraft').then((m) => ({ default: m.AdminMinecraft })));
const AdminAchievements = lazy(() => import('./pages/admin/AdminAchievements').then((m) => ({ default: m.AdminAchievements })));
const AdminAfk = lazy(() => import('./pages/admin/AdminAfk').then((m) => ({ default: m.AdminAfk })));
const AdminMemories = lazy(() => import('./pages/admin/AdminMemories').then((m) => ({ default: m.AdminMemories })));
const MemoriesPage = lazy(() => import('./pages/MemoriesPage').then((m) => ({ default: m.MemoriesPage })));


/* =========================================================
   PREMIUM LOADING SCREEN
========================================================= */

function LoadingScreen({ onComplete }: { onComplete: () => void }) {
  const [fadeOut, setFadeOut] = useState(false);
  const reduceMotion = useReducedMotion() ?? false;

  useEffect(() => {
    if (reduceMotion) {
      onComplete();
      return;
    }

    const fadeTimer = window.setTimeout(() => setFadeOut(true), 620);
    const completeTimer = window.setTimeout(onComplete, 920);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(completeTimer);
    };
  }, [onComplete, reduceMotion]);

  return (
    <div
      className={`fixed inset-0 z-[999999] flex items-center justify-center overflow-hidden bg-[#030305] text-white transition-all duration-700 ${
        fadeOut
          ? 'pointer-events-none opacity-0'
          : 'opacity-100'
      }`}
    >

      {/* Background glow */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(
              circle at 50% 42%,
              rgba(124, 58, 237, 0.20),
              transparent 30%
            ),
            radial-gradient(
              circle at 15% 85%,
              rgba(56, 189, 248, 0.08),
              transparent 25%
            ),
            radial-gradient(
              circle at 85% 15%,
              rgba(139, 92, 246, 0.08),
              transparent 25%
            ),
            #030305
          `,
        }}
      />

      {/* Grid background */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)
          `,
          backgroundSize: '48px 48px',
          maskImage:
            'linear-gradient(to bottom, transparent, black 25%, black 75%, transparent)',
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent, black 25%, black 75%, transparent)',
        }}
      />

      {/* Purple ambient glow */}
      <div
        className="absolute left-[10%] top-[10%] h-[420px] w-[420px] rounded-full bg-purple-600/10 blur-[120px]"
        style={{
          animation: reduceMotion ? 'none' : 'butterflyGlowOne 9s ease-in-out infinite',
        }}
      />

      {/* Blue ambient glow */}
      <div
        className="absolute bottom-[5%] right-[10%] h-[400px] w-[400px] rounded-full bg-sky-500/10 blur-[120px]"
        style={{
          animation: reduceMotion ? 'none' : 'butterflyGlowTwo 10s ease-in-out infinite',
        }}
      />

      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-50" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" fill="none">
        <path d="M-40 180C150 130 225 330 410 270S665 130 780 245 965 390 1240 280M-40 620C155 680 250 485 425 540S675 730 820 610 1020 455 1240 520" stroke="rgba(196,181,253,.28)" strokeWidth="1" />
        <path d="M-40 180C150 130 225 330 410 270S665 130 780 245 965 390 1240 280" className={reduceMotion ? '' : 'loader-signal-path'} stroke="rgba(196,181,253,.9)" strokeWidth="1.5" />
        <circle cx="410" cy="270" r="3" fill="#C4B5FD" />
        <circle cx="780" cy="245" r="3" fill="#67E8F9" />
        <circle cx="820" cy="610" r="3" fill="#C4B5FD" />
      </svg>

      {/* Main loading content */}
      <div className="relative z-10 flex w-[90%] max-w-[520px] flex-col items-center text-center">

        {/* Logo */}
        <div className="relative mb-7 flex h-[180px] w-[180px] items-center justify-center">

          <div className="absolute h-[185px] w-[185px] rounded-full border border-purple-300/20" />
          <div className="absolute h-[155px] w-[155px] rounded-full border border-dashed border-sky-300/20" />

          {/* Logo glow */}
          <div
            className="absolute h-[115px] w-[115px] rounded-full bg-purple-600/30 blur-[35px]"
            style={{
              animation: reduceMotion ? 'none' : 'butterflyLogoPulse 4s ease-in-out infinite',
            }}
          />

          {/* Logo */}
          <img
            src="/logo1.png"
            alt="Butterfly Network"
            className="relative z-10 h-[190px] w-[190px] object-contain"
            style={{
              filter:
                'drop-shadow(0 0 15px rgba(139,92,246,0.9)) drop-shadow(0 0 40px rgba(56,189,248,0.35))',
              animation:
                reduceMotion ? 'none' : 'butterflyLogoFloat 4s ease-in-out infinite',
            }}
          />
        </div>

        {/* Network name */}
        <div className="mb-3 flex items-center gap-2 font-[Outfit,sans-serif] text-[30px] font-extrabold tracking-[5px] max-[600px]:text-[23px] max-[600px]:tracking-[3px]">

          <span
            style={{
              background:
                'linear-gradient(90deg, #ffffff, #d8b4fe)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            BUTTERFLY
          </span>

          <span
            style={{
              background:
                'linear-gradient(90deg, #a78bfa, #38bdf8)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            NETWORK
          </span>

        </div>

        {/* Status */}
        <div className="mb-7 flex items-center gap-2 font-mono text-[10px] tracking-[2px] text-white/45">

          <span
            className="h-[7px] w-[7px] rounded-full bg-green-400 shadow-[0_0_8px_#22c55e,0_0_18px_rgba(34,197,94,0.5)]"
            style={{
              animation: reduceMotion ? 'none' : 'butterflyStatusPulse 2s ease-in-out infinite',
            }}
          />

          CONNECTING TO Butterfly Network

        </div>

        {/* Signal indicator */}
        <div className="w-full max-w-[420px]">

          <div className="h-[5px] w-full overflow-hidden rounded-full bg-white/[0.07] shadow-inner">
            <div className={`h-full w-1/3 rounded-full bg-gradient-to-r from-purple-500 via-violet-300 to-cyan-300 shadow-[0_0_16px_rgba(139,92,246,0.55)] ${reduceMotion ? '' : 'loader-signal-track'}`} />

          </div>

          <div className="mt-2 flex justify-between font-mono text-[9px] tracking-[1.5px] text-white/30">
            <span>CONNECTING TO NETWORK</span>
            <span>JAVA · BEDROCK</span>
          </div>

        </div>

        {/* Loading tip */}
        <div className="mt-6 flex items-center gap-2 text-[11px] text-white/30">

          <span
            className="text-purple-400"
            style={{
              animation: reduceMotion ? 'none' : 'butterflyLogoPulse 4s ease-in-out infinite',
            }}
          >
            ✦
          </span>

          Prepare for an unforgettable adventure

        </div>

      </div>

      {/* Bottom information */}
      <div className="absolute bottom-7 left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 whitespace-nowrap font-mono text-[9px] tracking-[2px] text-white/25 max-[600px]:bottom-5 max-[600px]:gap-2 max-[600px]:text-[7px] max-[600px]:tracking-[1px]">

        <span>JAVA</span>

        <i className="h-[3px] w-[3px] rounded-full bg-purple-400/70" />

        <span>BEDROCK</span>

      </div>

      {/* Animation styles */}
      <style>{`
        @keyframes butterflyLogoFloat {
          0%, 100% {
            transform: translateY(0);
          }

          50% {
            transform: translateY(-8px);
          }
        }

        @keyframes butterflyLogoPulse {
          0%, 100% {
            transform: scale(0.9);
            opacity: 0.35;
          }

          50% {
            transform: scale(1.15);
            opacity: 0.6;
          }
        }

        @keyframes butterflyStatusPulse {
          0%, 100% {
            opacity: 0.4;
            transform: scale(0.8);
          }

          50% {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes butterflyGlowOne {
          0%, 100% {
            transform: translate(0, 0);
          }

          50% {
            transform: translate(80px, 60px);
          }
        }

        @keyframes butterflyGlowTwo {
          0%, 100% {
            transform: translate(0, 0);
          }

          50% {
            transform: translate(-70px, -50px);
          }
        }

        @keyframes butterflySignalTravel {
          to {
            stroke-dashoffset: -120;
          }
        }

        @keyframes butterflyLoaderSweep {
          from {
            transform: translateX(-120%);
          }

          to {
            transform: translateX(420%);
          }
        }

        .loader-signal-path {
          stroke-dasharray: 1 11;
          animation: butterflySignalTravel 8s linear infinite;
        }

        .loader-signal-track {
          animation: butterflyLoaderSweep 1.4s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }
      `}</style>

    </div>
  );
}

/* =========================================================
   MAIN APP CONTENT
========================================================= */

function AppContent() {
  const { path, gameSlug, navigate } = useRouter();
  const [playModalOpen, setPlayModalOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const reduceMotion = useReducedMotion() ?? false;

  const isAdminRoute = path.startsWith('/admin');

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const shouldSkipAnimation = isMobile && path === '/';

  useEffect(() => {
    updateSeo(path);
  }, [path]);

  // Password recovery event tracking
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        navigate('/update-password');
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [navigate]);

  const handleOpenPlayModal = () => setPlayModalOpen(true);
  const handleClosePlayModal = () => setPlayModalOpen(false);

  // Route selector
  const renderCurrentPage = () => {
    const dynamicRoute = path.startsWith('/') ? path : '/';

    if (path === '/' || path === '') {
      return (
        <HomePage
          onOpenPlayModal={handleOpenPlayModal}
        />
      );
    }

    if (path === '/games') {
      return (
        <GamesPage
          onOpenPlayModal={handleOpenPlayModal}
        />
      );
    }

    if (path.startsWith('/games/') && gameSlug) {
      return (
        <GameDetailPage
          slug={gameSlug}
          onOpenPlayModal={handleOpenPlayModal}
        />
      );
    }

    if (path === '/login') {
      return <LoginPage />;
    }

    if (path === '/login-required') {
      return <LoginRequiredPage />;
    }
    if (path === '/afk') {
  return <AfkRewardsPage />;
    }

    if (path === '/update-password') {
      return <UpdatePasswordPage />;
    }

    if (path === '/profile') {
      return <ProfilePage />;
    }

    if (path === '/profile/edit') {
      return <ProfileEditPage />;
    }

    if (path === '/admin') {
      return <AdminDashboard />;
    }

    if (path === '/admin/quick-access') {
      return <AdminQuickAccess />;
    }

    if (path === '/admin/important-links') {
      return <AdminImportantLinks />;
    }

    if (path === '/admin/settings') {
      return <AdminSettings />;
    }

    if (path === '/admin/gamemodes') {
      return <AdminGameModes />;
    }

    if (path === '/admin/pages') {
      return <AdminPages />;
    }

    if (path === '/admin/rules') {
      return (
        <AdminContentSection
          pageKey="rules"
          title="Rules Content"
          description="Add, edit, reorder, hide, or remove server rules."
        />
      );
    }

    if (path === '/admin/terms') {
      return (
        <AdminContentSection
          pageKey="terms"
          title="Terms Content"
          description="Manage the sections displayed on the Terms page."
        />
      );
    }

    if (path === '/admin/contact') {
      return (
        <AdminContentSection
          pageKey="contact"
          title="Contact Content"
          description="Manage contact cards, descriptions, and links."
        />
      );
    }

    if (path === '/admin/faq') {
      return (
        <AdminContentSection
          pageKey="faq"
          title="FAQ Content"
          description="Manage question and answer entries shown on the FAQ page."
        />
      );
    }

    if (path === '/admin/events') {
      return (
        <AdminContentSection
          pageKey="events"
          title="Events Content"
          description="Manage events, schedules, descriptions, and images."
        />
      );
    }

    if (path === '/admin/gallery') {
      return (
        <AdminContentSection
          pageKey="gallery"
          title="Gallery Content"
          description="Add or remove gallery images and captions."
        />
      );
    }

    if (path === '/admin/commands') {
      return (
        <AdminContentSection
          pageKey="commands"
          title="Commands Content"
          description="Manage the in-game command list and descriptions."
        />
      );
    }

    if (path === '/admin/vote') {
      return (
        <AdminContentSection
          pageKey="vote"
          title="Vote Content"
          description="Manage vote rewards and vote links."
        />
      );
    }

    if (path === '/admin/store') {
      return <AdminStore />;
    }
      if (path === '/admin/afk') {
      return <AdminAfk />;
    }

    if (path === '/admin/home') {
      return <AdminHomeContent />;
    }

    if (path === '/admin/blog') {
      return (
        <AdminContentSection
          pageKey="blog"
          title="Blog Content"
          description="Create and manage blog posts, news, and updates."
        />
      );
    }

    if (path === '/admin/users') {
      return <AdminUsers />;
    }

    if (path === '/admin/social') {
      return <AdminSocial />;
    }

    if (path === '/admin/applications') {
      return <AdminApplications />;
    }
    
    if (path === '/admin/leaderboard') {
      return <AdminLeaderboard />;
    }
    if (path === '/admin/seasons') {
      return <AdminSeasons />;
    }
    if (path === '/admin/memories') {
      return <AdminMemories />;
    }

    if (path === '/admin/achievements') {
      return <AdminAchievements />;
    }

    if (path === '/admin/minecraft') {
      return <AdminMinecraft />;
    }

   if (path === '/social') {
      return <SocialPage onOpenPlayModal={handleOpenPlayModal} />;
    }

    if (path === '/leaderboard') {
      return (
        <LeaderboardPage
          onOpenPlayModal={handleOpenPlayModal}
        />
      );
    }

    if (path === '/how-to-play') {
      return (
        <HowToPlayPage
          onOpenPlayModal={handleOpenPlayModal}
        />
      );
    }

    if (path === '/faq') {
      return (
        <FaqPage
          onOpenPlayModal={handleOpenPlayModal}
        />
      );
    }

    if (path === '/rules') {
      return <RulesPage />;
    }

    if (path === '/terms') {
      return <TermsPage />;
    }

    if (path === '/contact') {
      return <ContactPage />;
    }

    if (path === '/events') {
      return <EventsPage />;
    }

    if (path === '/gallery') {
      return <GalleryPage />;
    }
    if (path === '/commands') {
      return <CommandsPage />;
    }

    if (path === '/vote') {
      return <VotePage />;
    }

    if (path === '/players') {
      return <PlayersPage />;
    }

    if (path === '/blog' || path.startsWith('/blog/')) {
      return <BlogPage />;
    }

    if (path === '/memories') {
      return <MemoriesPage />;
    }

    if (path === '/more') {
      return <MorePage />;
    }

    if (path === '/privacy') {
      return <PrivacyPage />;
    }

    if (path === '/store') {
      return <PricingPage onOpenPlayModal={handleOpenPlayModal} />;
    }

    if (path === '/store/rank-comparison') {
      return <RankComparisonPage />;
    }

    if (path === '/apply') {
      return <ApplyPage />;
    }

    if (path === '/apply/form') {
      return <ApplicationFormPage />;
    }

    /* =========================================================
       STORE PRODUCT DETAILS ROUTE
       FIX: View Details was going to 404 because this route
       was missing from App.tsx.
    ========================================================= */
    if (path.startsWith('/store/product/')) {
      return <ProductDetailsPage />;
    }

    if (path === '/store/checkout') {
      return <StoreCheckoutPage />;
    }

    if (path === '/store/order-confirmation') {
      return <StoreOrderConfirmationPage />;
    }

    return (
      <DynamicFallbackPage path={path} />
    );
  };

  function DynamicFallbackPage({ path }: { path: string }) {
    const [page, setPage] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
      const load = async () => {
        if (path === '/pricing') {
          setPage(null);
          setLoading(false);
          return;
        }

        const { data } = await supabase
          .from('site_pages')
          .select('*')
          .eq('route', path)
          .eq('is_visible', true)
          .maybeSingle();

        setPage(data || null);
        setLoading(false);
      };

      load();
    }, [path]);

    if (loading) {
      return (
        <div className="pt-28 pb-20 text-center text-white">
          <p className="animate-pulse text-lg">Loading page...</p>
        </div>
      );
    }

    if (!page) {
      return (
        <div className="mx-auto max-w-xl space-y-6 px-4 pb-24 pt-36 text-center">
          <h1 className="font-heading text-6xl font-extrabold text-purple-400">404</h1>
          <h2 className="text-2xl font-bold text-white">Page Not Found</h2>
          <p className="text-sm text-slate-400">
            The quadrant of the server network you requested does not exist or has been warped.
          </p>
          <button
            onClick={() => navigate('/')}
            className="rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-purple-500"
          >
            Return to Hub (Home)
          </button>
        </div>
      );
    }

    return <DynamicPage page={page} />;
  }

  if (isAdminRoute) {
    return (
      <div className="relative min-h-screen bg-[#050505] text-[#e5e7eb]">
        <AnimatePresence mode="wait">
          <motion.div
            key={path}
            initial={reduceMotion ? false : { opacity: 0, clipPath: 'inset(0 0 1.5rem 0)' }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, clipPath: 'inset(0 0 1.5rem 0)' }}
            transition={{ duration: reduceMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <Suspense
              fallback={
                <div className="grid min-h-[40vh] place-items-center text-sm text-slate-400">
                  Loading...
                </div>
              }
            >
              {renderCurrentPage()}
            </Suspense>
          </motion.div>
        </AnimatePresence>
        <ToastContainer />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#050505] text-[#e5e7eb] selection:bg-purple-600/30 selection:text-purple-100">

      {/* Dynamic Floating Particles */}
      <ParticleBackground />

      {/* Sticky Main Navigation */}
      <Navbar
        onOpenPlayModal={handleOpenPlayModal}
      />

      {/* Main Content View with route transition */}
      <main className="site-main z-10 min-w-0 flex-1">

        <AnimatePresence mode="wait">

          <motion.div
            key={path}
            initial={shouldSkipAnimation || reduceMotion ? false : { opacity: 0, clipPath: 'inset(0 0 1.5rem 0)' }}
            animate={{ opacity: 1 }}
            exit={shouldSkipAnimation || reduceMotion ? undefined : { opacity: 0, clipPath: 'inset(0 0 1.5rem 0)' }}
            transition={shouldSkipAnimation || reduceMotion ? { duration: 0 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <Suspense
              fallback={
                <div className="grid min-h-[40vh] place-items-center text-sm text-slate-400">
                  Loading...
                </div>
              }
            >
              {renderCurrentPage()}
            </Suspense>
          </motion.div>

        </AnimatePresence>

      </main>

      {/* Footer */}
      <Footer />

      {/* Floating Notification Button */}
      <FloatingNotificationButton />

      {/* Play Now Modal */}
      <JoinModal
        isOpen={playModalOpen}
        onClose={handleClosePlayModal}
      />

      {/* Global Toast Notification System */}
      <ToastContainer />

    </div>
  );
}

/* =========================================================
   APP
========================================================= */

export default function App() {
  const [isLoading, setIsLoading] = useState(() => !sessionStorage.getItem('hasLoaded'));

  const handleLoadingComplete = () => {
    setIsLoading(false);
    sessionStorage.setItem('hasLoaded', 'true');
  };

  return (
    <AuthProvider>
      <MotionConfig reducedMotion="user">
        <ToastProvider>

          <RouterProvider>

            <AppContent />

            {isLoading && (
              <LoadingScreen
                onComplete={handleLoadingComplete}
              />
            )}

          </RouterProvider>

        </ToastProvider>
      </MotionConfig>

    </AuthProvider>
  );
}