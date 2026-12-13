import { useEffect, useState, type FormEvent } from 'react';
import {
  Search,
  Filter,
  XCircle,
  CheckCircle2,
  Package,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import {
  cancelAdminRezervare,
  getAdminRezervari,
  updateAdminRezervareStatus,
} from '../../api/services';
import type {
  AdminRezervareDto,
  AdminRezervariFilters,
  CourtDto,
  PagedRezervariResponse,
} from '../../types';
import {
  extractApiError,
  formatDateTimeRo,
  formatPriceRon,
  type FeedbackMessage,
} from './adminUtils';
import { formatMessage, useTranslation } from '../../i18n';

interface AdminRezervariTabProps {
  terenuri: CourtDto[];
  onFeedback: (msg: FeedbackMessage) => void;
  onMutationSuccess: () => Promise<void>;
}

export default function AdminRezervariTab({
  terenuri,
  onFeedback,
  onMutationSuccess,
}: AdminRezervariTabProps) {
  const { t, dateLocale } = useTranslation();

  const statusOptions = [
    { value: '', label: t.admin.bookingsTab.allStatuses },
    { value: 'CONFIRMATA', label: t.admin.bookingsTab.statusConfirmed },
    { value: 'TEMPORAR_BLOCATA', label: t.admin.bookingsTab.statusTempLocked },
    { value: 'FINALIZATA', label: t.admin.bookingsTab.statusCompleted },
    { value: 'ANULATA', label: t.admin.bookingsTab.statusCancelled },
    { value: 'EXPIRATA', label: t.admin.bookingsTab.statusExpired },
  ];
  const [stareInput, setStareInput] = useState('');
  const [terenIdInput, setTerenIdInput] = useState('');
  const [fromInput, setFromInput] = useState('');
  const [toInput, setToInput] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const [appliedFilters, setAppliedFilters] = useState<AdminRezervariFilters>({
    page: 1,
    pageSize: 10,
  });
  const [refreshKey, setRefreshKey] = useState(0);

  const [data, setData] = useState<PagedRezervariResponse>({
    items: [],
    totalCount: 0,
    page: 1,
    pageSize: 10,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);

  const [cancelTarget, setCancelTarget] = useState<AdminRezervareDto | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    const loadRezervari = async () => {
      setLoading(true);
      try {
        const res = await getAdminRezervari(appliedFilters);
        if (active) {
          setData(res);
        }
      } catch (err) {
        if (active) {
          const parsed = extractApiError(err, t.admin.bookingsTab.loadError);
          onFeedback({ type: 'error', text: parsed.message });
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadRezervari();
    return () => {
      active = false;
    };
  }, [appliedFilters, refreshKey, onFeedback, t.admin.bookingsTab.loadError]);

  const handleApplyFilters = (e: FormEvent) => {
    e.preventDefault();
    setAppliedFilters({
      stare: stareInput || undefined,
      terenId: terenIdInput ? Number(terenIdInput) : undefined,
      from: fromInput ? new Date(`${fromInput}T00:00:00`).toISOString() : undefined,
      to: toInput ? new Date(`${toInput}T23:59:59`).toISOString() : undefined,
      search: searchInput.trim() || undefined,
      page: 1,
      pageSize: 10,
    });
  };

  const handleResetFilters = () => {
    setStareInput('');
    setTerenIdInput('');
    setFromInput('');
    setToInput('');
    setSearchInput('');
    setAppliedFilters({ page: 1, pageSize: 10 });
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setActionLoadingId(cancelTarget.id);

    try {
      await cancelAdminRezervare(cancelTarget.id);
      onFeedback({
        type: 'success',
        text: formatMessage(t.admin.bookingsTab.cancelSuccess, { code: cancelTarget.codRezervare }),
      });
      setCancelTarget(null);
      setRefreshKey((k) => k + 1);
      await onMutationSuccess();
    } catch (err) {
      const parsed = extractApiError(err, t.admin.bookingsTab.cancelError);
      onFeedback({ type: 'error', text: parsed.message });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleMarkCompleted = async (rez: AdminRezervareDto) => {
    setActionLoadingId(rez.id);

    try {
      await updateAdminRezervareStatus(rez.id, 'FINALIZATA');
      onFeedback({
        type: 'success',
        text: formatMessage(t.admin.bookingsTab.completeSuccess, { code: rez.codRezervare }),
      });
      setRefreshKey((k) => k + 1);
      await onMutationSuccess();
    } catch (err) {
      const parsed = extractApiError(err, t.admin.bookingsTab.completeError);
      onFeedback({ type: 'error', text: parsed.message });
    } finally {
      setActionLoadingId(null);
    }
  };

  const getStatusBadge = (stare: string) => {
    switch (stare) {
      case 'CONFIRMATA':
        return 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case 'TEMPORAR_BLOCATA':
        return 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      case 'FINALIZATA':
        return 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800';
      case 'ANULATA':
        return 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700';
    }
  };

  const inputCls =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-blue-500';

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleApplyFilters}
        className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 rounded-xl p-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {t.admin.bookingsTab.searchLabel}
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t.admin.bookingsTab.searchPlaceholder}
                className={`${inputCls} pl-9`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {t.admin.bookingsTab.statusLabel}
            </label>
            <select
              value={stareInput}
              onChange={(e) => setStareInput(e.target.value)}
              className={inputCls}
            >
              {statusOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {t.admin.bookingsTab.courtLabel}
            </label>
            <select
              value={terenIdInput}
              onChange={(e) => setTerenIdInput(e.target.value)}
              className={inputCls}
            >
              <option value="">{t.admin.bookingsTab.allCourts}</option>
              {terenuri.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nume} ({t.complexNume})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {t.admin.bookingsTab.fromDateLabel}
            </label>
            <input
              type="date"
              value={fromInput}
              onChange={(e) => setFromInput(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {t.admin.bookingsTab.toDateLabel}
            </label>
            <input
              type="date"
              value={toInput}
              onChange={(e) => setToInput(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 mt-3 pt-3 border-t border-slate-200/80 dark:border-slate-700/80">
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {t.common.reset}
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-900 hover:bg-blue-950 dark:bg-blue-600 dark:hover:bg-blue-500 text-white transition-colors cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5" />
            {t.admin.bookingsTab.filterBtn}
          </button>
        </div>
      </form>

      <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
            <tr>
              <th className="px-4 py-3 text-left">{t.admin.bookingsTab.colCodeInterval}</th>
              <th className="px-4 py-3 text-left">{t.admin.bookingsTab.colUser}</th>
              <th className="px-4 py-3 text-left">{t.admin.bookingsTab.colCourtComplex}</th>
              <th className="px-4 py-3 text-left">{t.admin.bookingsTab.colEquipment}</th>
              <th className="px-4 py-3 text-right">{t.admin.bookingsTab.colTotal}</th>
              <th className="px-4 py-3 text-center">{t.admin.bookingsTab.colStatus}</th>
              <th className="px-4 py-3 text-right">{t.admin.bookingsTab.colActions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
            {loading ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center text-slate-500 dark:text-slate-400"
                >
                  {t.admin.bookingsTab.loading}
                </td>
              </tr>
            ) : data.items.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center text-slate-500 dark:text-slate-400"
                >
                  {t.admin.bookingsTab.empty}
                </td>
              </tr>
            ) : (
              data.items.map((rez) => {
                const canCancel =
                  rez.stare === 'CONFIRMATA' || rez.stare === 'TEMPORAR_BLOCATA';
                const canComplete = rez.stare === 'CONFIRMATA';
                const isBusy = actionLoadingId === rez.id;

                return (
                  <tr
                    key={rez.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3.5 align-top whitespace-nowrap">
                      <div className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400">
                        {rez.codRezervare}
                      </div>
                      <div className="text-xs text-slate-700 dark:text-slate-200 mt-0.5">
                        {formatDateTimeRo(rez.dataStart, dateLocale)}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        → {formatDateTimeRo(rez.dataEnd, dateLocale)}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {rez.utilizatorNume}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {rez.utilizatorEmail}
                      </div>
                      {rez.utilizatorTelefon && (
                        <div className="text-xs text-slate-400 dark:text-slate-500">
                          {rez.utilizatorTelefon}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {rez.terenNume}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {rez.complexNume} • {rez.tipSport}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      {rez.echipamente && rez.echipamente.length > 0 ? (
                        <ul className="space-y-1">
                          {rez.echipamente.map((eq) => (
                            <li
                              key={`${rez.id}-${eq.echipamentId}`}
                              className="inline-flex items-center gap-1.5 text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-2 py-0.5 rounded-md mr-1"
                            >
                              <Package className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span>
                                {eq.echipamentDenumire} × <strong>{eq.cantitate}</strong> (
                                {formatPriceRon(eq.subtotalPret)})
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                          {t.admin.bookingsTab.noEquipment}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatPriceRon(rez.pretTotal)}
                      </div>
                      {rez.discountAplicat > 0 && (
                        <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                          {t.admin.bookingsTab.discountPrefix} -{formatPriceRon(rez.discountAplicat)}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-1 text-[11px] font-semibold border rounded-full ${getStatusBadge(
                          rez.stare
                        )}`}
                      >
                        {rez.stare}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                      <div className="inline-flex flex-col sm:flex-row items-end sm:items-center gap-1.5">
                        {canComplete && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleMarkCompleted(rez)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {t.admin.bookingsTab.markCompletedBtn}
                          </button>
                        )}

                        {canCancel && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setCancelTarget(rez)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            {t.admin.bookingsTab.cancelBookingBtn}
                          </button>
                        )}

                        {!canComplete && !canCancel && (
                          <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {data.totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
          <span>
            {t.admin.bookingsTab.pageInfo} <strong>{data.page}</strong> {t.admin.bookingsTab.of}{' '}
            <strong>{data.totalPages}</strong> ({t.admin.bookingsTab.totalCountLabel}{' '}
            <strong>{data.totalCount}</strong> {t.admin.bookingsTab.bookingsWord})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={data.page <= 1 || loading}
              onClick={() =>
                setAppliedFilters((prev) => ({ ...prev, page: (prev.page ?? 1) - 1 }))
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              {t.common.back}
            </button>
            <button
              type="button"
              disabled={data.page >= data.totalPages || loading}
              onClick={() =>
                setAppliedFilters((prev) => ({ ...prev, page: (prev.page ?? 1) + 1 }))
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
            >
              {t.common.next}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/70 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {t.admin.bookingsTab.modalTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.admin.bookingsTab.modalCodePrefix}{' '}
                    <span className="font-mono font-semibold">{cancelTarget.codRezervare}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5 text-slate-700 dark:text-slate-300 mb-5">
              <div>
                <strong>{t.admin.bookingsTab.modalUser}</strong> {cancelTarget.utilizatorNume} (
                {cancelTarget.utilizatorEmail})
              </div>
              <div>
                <strong>{t.admin.bookingsTab.modalCourt}</strong> {cancelTarget.terenNume} ({cancelTarget.complexNume})
              </div>
              <div>
                <strong>{t.admin.bookingsTab.modalInterval}</strong> {formatDateTimeRo(cancelTarget.dataStart, dateLocale)} –{' '}
                {formatDateTimeRo(cancelTarget.dataEnd, dateLocale)}
              </div>
              <p className="text-slate-500 dark:text-slate-400 pt-1">
                {t.admin.bookingsTab.modalWarning}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                disabled={actionLoadingId === cancelTarget.id}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {t.admin.bookingsTab.keepBtn}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmCancel()}
                disabled={actionLoadingId === cancelTarget.id}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 cursor-pointer"
              >
                {actionLoadingId === cancelTarget.id
                  ? t.admin.bookingsTab.cancellingBtn
                  : t.admin.bookingsTab.confirmCancelBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
