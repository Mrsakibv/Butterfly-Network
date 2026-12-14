import React from 'react';
import { AdminPermission, useAuth } from '../../hooks/useAuth';
import { useRouter } from '../../hooks/useRouter';
import {
  LayoutDashboard,
  Settings,
  Gamepad2,
  FileText,
  Users,
  LogOut,
  ArrowLeft,
  Scale,
  FileSignature,
  Mail,
  CalendarDays,
  Image,
  Terminal,
  Vote,
  CircleHelp,
  ShoppingBag,
  MessageSquare,
  Trophy,
  CalendarRange,
  BrainCircuit,
  BadgeCheck,
  Cable,
  Zap,
  Link2,
  LayoutGrid,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Logo } from '../../components/Logo';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

interface AdminLayoutProps {
  children: React.ReactNode;
  active: AdminSectionKey;
  permission?: AdminPermission;
}

export type AdminSectionKey =
  | 'dashboard'
  | 'quickaccess'
  | 'settings'
  | 'gamemodes'
  | 'pages'
  | 'rules'
  | 'terms'
  | 'contact'
  | 'faq'
  | 'events'
  | 'gallery'
  | 'commands'
  | 'vote'
  | 'store'
  | 'home'
  | 'blog'
  | 'users'
  | 'social'
  | 'applications'
  | 'leaderboard'
  | 'seasons'
  | 'memories'
  | 'achievements'
  | 'minecraft'
  | 'afk'
  | 'importantlinks';

export const ADMIN_NAV_ITEMS: {
  key: AdminSectionKey;
  permission: AdminPermission;
  label: string;
  icon: React.ElementType;
  path: string;
}[] = [
  {
    key: 'dashboard',
    permission: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    path: '/admin',
  },
  {
    key: 'quickaccess',
    permission: 'dashboard',
    label: 'Quick Access',
    icon: LayoutGrid,
    path: '/admin/quick-access',
  },
  {
    key: 'settings',
    permission: 'settings',
    label: 'Site Settings',
    icon: Settings,
    path: '/admin/settings',
  },
  {
    key: 'importantlinks',
    permission: 'importantlinks',
    label: 'Important Links',
    icon: Link2,
    path: '/admin/important-links',
  },
  {
    key: 'gamemodes',
    permission: 'gamemodes',
    label: 'Game Modes',
    icon: Gamepad2,
    path: '/admin/gamemodes',
  },
  {
    key: 'pages',
    permission: 'pages',
    label: 'Pages',
    icon: FileText,
    path: '/admin/pages',
  },
  {
    key: 'home',
    permission: 'home',
    label: 'Home Content',
    icon: LayoutDashboard,
    path: '/admin/home',
  },
  {
    key: 'rules',
    permission: 'rules',
    label: 'Rules Content',
    icon: Scale,
    path: '/admin/rules',
  },
  {
    key: 'terms',
    permission: 'terms',
    label: 'Terms Content',
    icon: FileSignature,
    path: '/admin/terms',
  },
  {
    key: 'contact',
    permission: 'contact',
    label: 'Contact Content',
    icon: Mail,
    path: '/admin/contact',
  },
  {
    key: 'faq',
    permission: 'faq',
    label: 'FAQ Content',
    icon: CircleHelp,
    path: '/admin/faq',
  },
  {
    key: 'events',
    permission: 'events',
    label: 'Events Content',
    icon: CalendarDays,
    path: '/admin/events',
  },
  {
    key: 'gallery',
    permission: 'gallery',
    label: 'Gallery Content',
    icon: Image,
    path: '/admin/gallery',
  },
  {
    key: 'commands',
    permission: 'commands',
    label: 'Commands Content',
    icon: Terminal,
    path: '/admin/commands',
  },
  {
    key: 'vote',
    permission: 'vote',
    label: 'Vote Content',
    icon: Vote,
    path: '/admin/vote',
  },
  {
    key: 'store',
    permission: 'store',
    label: 'Minecraft Store',
    icon: ShoppingBag,
        path: '/admin/store',
  },
  {
    key: 'blog',
    permission: 'blog',
    label: 'Blog Content',
    icon: FileText,
    path: '/admin/blog',
  },
  {
    key: 'applications',
    permission: 'applications',
    label: 'Applications',
    icon: FileSignature,
    path: '/admin/applications',
  },
  {
    key: 'social',
    permission: 'social',
    label: 'Social Management',
    icon: MessageSquare,
    path: '/admin/social',
  },
    {
    key: 'leaderboard',
    permission: 'leaderboard',
    label: 'Leaderboard',
    icon: Trophy,
    path: '/admin/leaderboard',
  },
  {
    key: 'seasons',
    permission: 'seasons',
    label: 'Seasons',
    icon: CalendarRange,
    path: '/admin/seasons',
  },
  {
    key: 'memories',
    permission: 'memories',
    label: 'Memories',
    icon: BrainCircuit,
    path: '/admin/memories',
  },
  {
    key: 'achievements',
    permission: 'achievements',
    label: 'Activities & Achievements',
    icon: BadgeCheck,
    path: '/admin/achievements',
  },
  {
    key: 'minecraft',
    permission: 'minecraft',
    label: 'Minecraft Integration',
    icon: Cable,
    path: '/admin/minecraft',
  },
  {
    key: 'afk',
    permission: 'afk',
    label: 'AFK Management',
    icon: Zap,
    path: '/admin/afk',
  },
  {
    key: 'users',
    permission: 'users',
    label: 'Manage Roles',
    icon: Users,
    path: '/admin/users',
  },
];

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  children,
  active,
  permission,
}) => {
  const { loading, isStaff, can, email, role, permissions } = useAuth();
  const { navigate, path } = useRouter();
  const reduceMotion = useReducedMotion() ?? false;

  // The page's own permission is always used.
  // No permission inheritance.
  const accessPermission: AdminPermission =
    permission ?? (active === 'quickaccess' ? 'dashboard' : active);

  const firstAllowedItem = ADMIN_NAV_ITEMS.find((item) =>
    can(item.permission)
  );

  React.useEffect(() => {
    if (loading) return;

    // Not logged in / not staff.
    if (!isStaff) {
      navigate('/login');
      return;
    }

    // User is staff but does not have this specific permission.
    if (!can(accessPermission)) {
      // If they have another permission, send them to the first
      // page they actually have access to.
      if (firstAllowedItem) {
        navigate(firstAllowedItem.path);
      } else {
        navigate('/login');
      }
    }
  }, [
    loading,
    isStaff,
    can,
    accessPermission,
    firstAllowedItem,
    navigate,
  ]);

  if (
    loading ||
    !isStaff ||
    !can(accessPermission)
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050505] text-white">
        Loading...
      </div>
    );
  }

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  const navItems = ADMIN_NAV_ITEMS.filter((item) =>
    can(item.permission)
  );

  return (
    <div className="admin-shell flex min-h-screen flex-col bg-[#050505] text-white md:flex-row">
      <aside className="w-full shrink-0 border-b border-white/10 bg-black/40 p-4 sm:p-5 md:sticky md:top-0 md:h-screen md:w-64 md:overflow-y-auto md:border-b-0 md:border-r">
        <button
          onClick={() => navigate('/')}
          className="mb-4 flex items-center gap-2 text-sm text-slate-400 hover:text-white md:mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to site
        </button>

        <div className="mb-4 md:mb-6">
          <Logo size="md" showText={false} />
          <p className="mt-2 text-sm font-bold tracking-wide text-purple-400">
            Admin Panel
          </p>
        </div>

        <nav aria-label="Admin sections" className="flex max-h-32 gap-1 overflow-x-auto overscroll-x-contain pb-1 md:max-h-[calc(100vh-285px)] md:flex-col md:overflow-x-visible md:overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.key;

            return (
              <button
                key={item.key}
                onClick={() => navigate(item.path)}
                className={`flex w-max shrink-0 items-center gap-3 whitespace-nowrap rounded-xl px-4 py-3 text-sm font-medium transition-colors md:w-full ${
                  isActive
                    ? 'bg-purple-600/20 text-purple-300'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-3 md:mt-8 md:block md:pt-4">
          <div className="min-w-0">
          <p className="truncate text-xs text-slate-500">
            {email}
          </p>

          <p className="text-xs text-purple-400">
            {role}
          </p>

          {permissions.length > 0 && (
            <p className="mt-1 hidden text-[10px] text-slate-600 md:block">
              {permissions.length} permission
              {permissions.length !== 1 ? 's' : ''}
            </p>
          )}
          </div>

          <button
            onClick={handleLogout}
            className="flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 md:mt-3 md:w-full"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-x-hidden p-4 sm:p-6 md:overflow-y-auto lg:p-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={path}
            initial={reduceMotion ? false : { opacity: 0, clipPath: 'inset(0 0 1rem 0)' }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, clipPath: 'inset(0 0 1rem 0)' }}
            transition={{
              duration: reduceMotion ? 0 : 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};