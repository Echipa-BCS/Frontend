import { Link, useLocation, useNavigate } from 'react-router-dom';
import logo from '../../assets/logo.png';
import { useBookingStore } from '../../store/bookingStore';
import { LogOut, ShieldCheck, User as UserIcon } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import LanguageToggle from './LanguageToggle';
import { useTranslation } from '../../i18n';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuth, logout } = useBookingStore();
  const { t } = useTranslation();

  const isAdmin = isAuth && user?.rol === 'ADMIN';

  const navLinks = [
    { name: t.nav.search, path: '/cautare' },
    { name: t.nav.myBookings, path: '/rezervarile-mele' },
    { name: t.nav.subscriptions, path: '/abonamente' },
    { name: t.nav.profile, path: '/contul-meu' },
    ...(isAdmin ? [{ name: t.nav.admin, path: '/admin' }] : []),
  ];

  const isLoginPage = location.pathname === '/' || location.pathname === '/login';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const roleBadge =
    user?.rol === 'ADMIN'
      ? {
          label: t.nav.roleAdmin,
          cls: 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
        }
      : user?.rol === 'STUDENT'
      ? {
          label: t.nav.roleStudent,
          cls: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        }
      : user?.rol === 'PROFESOR'
      ? {
          label: t.nav.roleProfessor,
          cls: 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        }
      : null;

  return (
    <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-50 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        <Link to={isAuth ? '/cautare' : '/'} className="flex items-center gap-3 shrink-0">
          <div className="rounded-lg bg-white p-0.5 dark:p-1 dark:shadow-sm">
            <img src={logo} alt="SportUniverz Logo" className="h-9 w-auto object-contain" />
          </div>
          <div>
            <span className="font-bold text-lg text-slate-900 dark:text-slate-100 block leading-none">
              SportUniverz
            </span>
            <span className="hidden lg:block text-xs text-slate-500 dark:text-slate-400">
              {t.nav.subtitle}
            </span>
          </div>
        </Link>

        {isLoginPage && !isAuth ? (
          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle />
            <ThemeToggle />
            <Link
              to="/cautare"
              className="px-4 py-1.5 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-sm font-medium transition-colors whitespace-nowrap"
            >
              {t.nav.viewCourts}
            </Link>
          </div>
        ) : (
          <>
            <nav className="hidden md:flex items-center space-x-1">
              {navLinks.map((link) => {
                const isActive = location.pathname === link.path;
                const isAdminLink = link.path === '/admin';
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`px-2.5 lg:px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors inline-flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-b-2 border-blue-700 dark:border-blue-400 font-bold'
                        : isAdminLink
                        ? 'text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isAdminLink && <ShieldCheck className="w-4 h-4" />}
                    {link.name}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <LanguageToggle />
              <ThemeToggle />

              {isAuth && user ? (
                <div className="flex items-center gap-2 pl-1">
                  <Link
                    to="/contul-meu"
                    className="flex items-center gap-2 px-2.5 py-1 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    title={t.nav.profile}
                  >
                    <div className="w-7 h-7 rounded-full bg-blue-900 dark:bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                      {user.prenume?.charAt(0) ?? 'U'}
                      {user.nume?.charAt(0) ?? ''}
                    </div>
                    <span className="hidden sm:inline text-sm font-medium text-slate-700 dark:text-slate-200">
                      {user.prenume} {user.nume}
                    </span>
                    {roleBadge && (
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-semibold border rounded-full ${roleBadge.cls}`}
                      >
                        {roleBadge.label}
                      </span>
                    )}
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="px-3 py-1.5 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors flex items-center gap-1 font-medium cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{t.nav.logout}</span>
                  </button>
                </div>
              ) : (
                <Link
                  to="/"
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors text-slate-700 dark:text-slate-200 font-medium text-sm"
                >
                  <div className="w-7 h-7 rounded-full bg-blue-900 dark:bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                    <UserIcon className="w-3.5 h-3.5" />
                  </div>
                  <span className="hidden sm:inline">{t.nav.login}</span>
                </Link>
              )}
            </div>
          </>
        )}
      </div>

      {/* Mobile Navigation Bar */}
      {!isLoginPage && (
        <div className="md:hidden border-t border-slate-100 dark:border-slate-800 px-3 py-1.5 flex items-center justify-around bg-slate-50/70 dark:bg-slate-900/95 overflow-x-auto">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.path;
            const isAdminLink = link.path === '/admin';
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap inline-flex items-center gap-1 ${
                  isActive
                    ? 'bg-blue-900 dark:bg-blue-600 text-white font-bold'
                    : isAdminLink
                    ? 'text-purple-700 dark:text-purple-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {isAdminLink && <ShieldCheck className="w-3.5 h-3.5" />}
                {link.name}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}