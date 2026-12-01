import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  ShieldCheck,
  CalendarCheck,
  Ban,
  Package,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  getAdminBlocaje,
  getAdminEchipamente,
  getAdminRezervari,
  getComplexeSportive,
  getTerenuri,
} from '../api/services';
import type { ComplexDto, CourtDto } from '../types';
import AdminRezervariTab from '../components/admin/AdminRezervariTab';
import AdminTerenuriTab from '../components/admin/AdminTerenuriTab';
import AdminEchipamentTab from '../components/admin/AdminEchipamentTab';
import type { FeedbackMessage } from '../components/admin/adminUtils';

type AdminTab = 'rezervari' | 'terenuri' | 'echipament';

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('rezervari');
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const [rezervariAziCount, setRezervariAziCount] = useState<number>(0);
  const [blocajeActiveCount, setBlocajeActiveCount] = useState<number>(0);
  const [echipamenteCount, setEchipamenteCount] = useState<number>(0);

  const [terenuri, setTerenuri] = useState<CourtDto[]>([]);
  const [complexe, setComplexe] = useState<ComplexDto[]>([]);

  const handleFeedback = useCallback((msg: FeedbackMessage) => {
    setFeedback(msg);
  }, []);

  const refreshDashboardSummary = useCallback(async () => {
    setLoadingSummary(true);
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    const fetchDashboardSummary = async () => {
      try {
        const now = new Date();
        const startOfDay = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate()
        ).toISOString();
        const endOfDay = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() + 1
        ).toISOString();

        const [rezervariResp, blocajeResp, echipamenteResp, terenuriResp, complexeResp] =
          await Promise.all([
            getAdminRezervari({ from: startOfDay, to: endOfDay, page: 1, pageSize: 100 }),
            getAdminBlocaje({ from: now.toISOString() }),
            getAdminEchipamente(),
            getTerenuri(),
            getComplexeSportive(),
          ]);

        if (!active) return;

        const activeToday = rezervariResp.items.filter(
          (r) => r.stare === 'CONFIRMATA' || r.stare === 'TEMPORAR_BLOCATA'
        ).length;

        setRezervariAziCount(activeToday);
        setBlocajeActiveCount(blocajeResp.length);
        setEchipamenteCount(echipamenteResp.length);
        setTerenuri(terenuriResp);
        setComplexe(complexeResp);
      } catch {
        if (active) {
          setFeedback({
            type: 'error',
            text: 'Nu s-au putut încărca datele administrative. Verifică conexiunea cu serverul.',
          });
        }
      } finally {
        if (active) {
          setLoadingSummary(false);
        }
      }
    };

    void fetchDashboardSummary();
    return () => {
      active = false;
    };
  }, [refreshTrigger]);

  const tabs: { id: AdminTab; label: string; icon: ReactNode }[] = [
    {
      id: 'rezervari',
      label: 'Rezervări',
      icon: <CalendarCheck className="w-4 h-4" />,
    },
    {
      id: 'terenuri',
      label: 'Terenuri & Indisponibilitate',
      icon: <Ban className="w-4 h-4" />,
    },
    {
      id: 'echipament',
      label: 'Echipament',
      icon: <Package className="w-4 h-4" />,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            Panou Administrare
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
            Administrare Campus Sportiv
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Gestionează rezervările, intervalele de indisponibilitate ale terenurilor și inventarul
            de echipamente.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshDashboardSummary()}
          disabled={loadingSummary}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loadingSummary ? 'animate-spin' : ''}`} />
          Reîmprospătează
        </button>
      </div>

      {/* Feedback vizual (Succes / Eroare) */}
      {feedback && (
        <div
          className={`mb-6 p-4 rounded-xl border text-sm flex items-start justify-between gap-3 transition-colors ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
            aria-label="Închide mesajul"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 3 Carduri Sumar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Rezervări active azi
              </p>
              <p className="text-3xl font-bold text-slate-900 dark:text-slate-100 mt-2">
                {loadingSummary ? '—' : rezervariAziCount}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex items-center justify-center">
              <CalendarCheck className="w-6 h-6" />
            </div>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-3">
            Confirmate sau temporar blocate în ziua curentă
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Blocări active
              </p>
              <p className="text-3xl font-bold text-slate-900 dark:text-slate-100 mt-2">
                {loadingSummary ? '—' : blocajeActiveCount}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center">
              <Ban className="w-6 h-6" />
            </div>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-3">
            Intervale de mentenanță sau evenimente programate
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Echipamente
              </p>
              <p className="text-3xl font-bold text-slate-900 dark:text-slate-100 mt-2">
                {loadingSummary ? '—' : echipamenteCount}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
              <Package className="w-6 h-6" />
            </div>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-3">
            Articole disponibile în complexele sportive
          </p>
        </div>
      </div>

      {/* Navigație cu 3 Tab-uri */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden transition-colors">
        <div className="border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center gap-2 overflow-x-auto bg-slate-50/60 dark:bg-slate-900/80">
          {tabs.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-3 sm:px-4 text-sm font-medium border-b-2 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-300 font-bold'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Conținut Tab */}
        <div className="p-6">
          {activeTab === 'rezervari' && (
            <AdminRezervariTab
              terenuri={terenuri}
              onFeedback={handleFeedback}
              onMutationSuccess={refreshDashboardSummary}
            />
          )}

          {activeTab === 'terenuri' && (
            <AdminTerenuriTab
              onFeedback={handleFeedback}
              onMutationSuccess={refreshDashboardSummary}
            />
          )}

          {activeTab === 'echipament' && (
            <AdminEchipamentTab
              complexe={complexe}
              onFeedback={handleFeedback}
              onMutationSuccess={refreshDashboardSummary}
            />
          )}
        </div>
      </div>
    </div>
  );
}