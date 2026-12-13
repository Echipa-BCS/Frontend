import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ticket, CheckCircle2, Sparkles, Calendar, AlertCircle } from 'lucide-react';
import { useBookingStore } from '../store/bookingStore';
import { formatMessage, useTranslation } from '../i18n';

export default function SubscriptionsPage() {
  const navigate = useNavigate();
  const { t, dateLocale } = useTranslation();
  const {
    user,
    subscriptions,
    subscriptionsLoading,
    subscriptionsError,
    fetchSubscriptions,
    buySubscription,
  } = useBookingStore();

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [buyingType, setBuyingType] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchSubscriptions();
    }
  }, [user, fetchSubscriptions]);

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {t.common.authRequiredTitle}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t.subscriptions.authPrompt}
          </p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-2.5 bg-blue-900 dark:bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-950 dark:hover:bg-blue-500 cursor-pointer"
          >
            {t.common.goToLogin}
          </button>
        </div>
      </div>
    );
  }

  const discountRate =
    user.rol === 'STUDENT' ? 0.4 : user.rol === 'PROFESOR' ? 0.2 : 0;

  const plans = [
    {
      tip: 'GENERAL_ACCESS' as const,
      title: t.subscriptions.planGeneralTitle,
      desc: t.subscriptions.planGeneralDesc,
      sessions: 10,
      basePrice: 200,
      finalPrice: Math.round(200 * (1 - discountRate)),
    },
    {
      tip: 'INTERVAL_FIX' as const,
      title: t.subscriptions.planFixedTitle,
      desc: t.subscriptions.planFixedDesc,
      sessions: 5,
      basePrice: 120,
      finalPrice: Math.round(120 * (1 - discountRate)),
    },
  ];

  const handleBuy = async (tip: 'GENERAL_ACCESS' | 'INTERVAL_FIX', title: string) => {
    setBuyingType(tip);
    setSuccessMsg(null);
    try {
      await buySubscription(tip);
      setSuccessMsg(formatMessage(t.subscriptions.activatedSuccess, { title }));
    } catch {
      // error is set in store
    } finally {
      setBuyingType(null);
    }
  };

  const now = new Date();
  const activeSubs = subscriptions.filter(
    (s) => s.activ && s.sedinteRamase > 0 && new Date(s.dataExpirare) > now
  );
  const pastSubs = subscriptions.filter(
    (s) => !(s.activ && s.sedinteRamase > 0 && new Date(s.dataExpirare) > now)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{t.subscriptions.title}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {t.subscriptions.subtitle}
        </p>
      </div>

      {subscriptionsError && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-300 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{subscriptionsError}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Abonamentele active ale utilizatorului */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Ticket className="w-5 h-5 text-blue-900 dark:text-blue-400" />
          {formatMessage(t.subscriptions.activeSectionTitle, { count: activeSubs.length })}
        </h2>

        {subscriptionsLoading && subscriptions.length === 0 ? (
          <div className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
            {t.subscriptions.loading}
          </div>
        ) : activeSubs.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
            {t.subscriptions.noActiveSubs}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {activeSubs.map((sub) => {
              const start = new Date(sub.dataStart);
              const exp = new Date(sub.dataExpirare);
              return (
                <div
                  key={sub.id}
                  className="bg-white dark:bg-slate-900 p-6 rounded-xl border-2 border-emerald-500/40 dark:border-emerald-500/50 shadow-sm space-y-4 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 font-bold text-xs rounded-full">
                      {t.subscriptions.activeBadge}
                    </span>
                    <span className="text-xs font-bold text-blue-900 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-3 py-1 rounded-full">
                      {formatMessage(t.subscriptions.sessionsRemaining, { count: sub.sedinteRamase })}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                      {sub.tip === 'GENERAL_ACCESS'
                        ? t.subscriptions.planGeneralFull
                        : t.subscriptions.planFixedFull}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {t.subscriptions.holderLabel} {user.prenume} {user.nume} ({user.rol})
                    </p>
                  </div>

                  <div className="border-t border-slate-100 dark:border-slate-800 pt-4 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {t.subscriptions.validityLabel} {start.toLocaleDateString(dateLocale)} –{' '}
                      {exp.toLocaleDateString(dateLocale)}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate('/cautare')}
                      className="text-blue-900 dark:text-blue-400 font-bold hover:underline cursor-pointer"
                    >
                      {t.subscriptions.bookWithSubBtn}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Achiziționare abonament nou */}
      <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              {t.subscriptions.buySectionTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {formatMessage(t.subscriptions.buySectionSubtitle, {
                role: user.rol,
                percent: discountRate * 100,
              })}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {plans.map((p) => (
            <div
              key={p.tip}
              className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-5 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-300 rounded text-xs font-bold">
                    {formatMessage(t.subscriptions.sessionsIncluded, { count: p.sessions })}
                  </span>
                  <span className="text-xs text-slate-400 dark:text-slate-500">{t.subscriptions.valid30Days}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{p.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{p.desc}</p>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div>
                  {discountRate > 0 && (
                    <span className="text-xs text-slate-400 dark:text-slate-500 line-through block">
                      {p.basePrice} {t.common.currency} / {t.subscriptions.perMonth}
                    </span>
                  )}
                  <span className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                    {p.finalPrice} {t.common.currency}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {' '}
                    / {t.subscriptions.per30Days}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={buyingType !== null}
                  onClick={() => handleBuy(p.tip, p.title)}
                  className="px-4 py-2.5 bg-blue-900 hover:bg-blue-950 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {buyingType === p.tip ? t.subscriptions.activating : t.subscriptions.activateBtn}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Istoric abonamente */}
      {pastSubs.length > 0 && (
        <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-600 dark:text-slate-400 uppercase">
            {formatMessage(t.subscriptions.pastSectionTitle, { count: pastSubs.length })}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pastSubs.map((sub) => (
              <div
                key={sub.id}
                className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400"
              >
                <div>
                  <span className="font-bold text-slate-700 dark:text-slate-200 block">{sub.tip}</span>
                  <span>
                    {t.subscriptions.expiresLabel} {new Date(sub.dataExpirare).toLocaleDateString(dateLocale)}
                  </span>
                </div>
                <span className="px-2.5 py-1 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded font-semibold">
                  {formatMessage(t.subscriptions.sessionsRemaining, { count: sub.sedinteRamase })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
