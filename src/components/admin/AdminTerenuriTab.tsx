import { useEffect, useState } from 'react';
import {
  Ban,
  Edit3,
  Trash2,
  Clock,
  MapPin,
  AlertTriangle,
  X,
  Check,
} from 'lucide-react';
import {
  createAdminBlocaj,
  deleteAdminBlocaj,
  getAdminBlocaje,
  getTerenuri,
  updateAdminTeren,
} from '../../api/services';
import type {
  AffectedRezervareDto,
  BlocajDto,
  CourtDto,
} from '../../types';
import {
  extractApiError,
  formatDateTimeRo,
  formatPriceRon,
  type FeedbackMessage,
} from './adminUtils';
import { formatMessage, useTranslation } from '../../i18n';

interface AdminTerenuriTabProps {
  onFeedback: (msg: FeedbackMessage) => void;
  onMutationSuccess: () => Promise<void>;
}

export default function AdminTerenuriTab({
  onFeedback,
  onMutationSuccess,
}: AdminTerenuriTabProps) {
  const { t, dateLocale } = useTranslation();
  const [terenuri, setTerenuri] = useState<CourtDto[]>([]);
  const [blocaje, setBlocaje] = useState<BlocajDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  // Editare teren modal state
  const [editingTeren, setEditingTeren] = useState<CourtDto | null>(null);
  const [editTarif, setEditTarif] = useState('');
  const [editDurata, setEditDurata] = useState('');
  const [editAcoperit, setEditAcoperit] = useState(false);
  const [savingTeren, setSavingTeren] = useState(false);

  // Formular „Blochează interval”
  const [selectedTerenId, setSelectedTerenId] = useState('');
  const [dataStart, setDataStart] = useState('');
  const [dataEnd, setDataEnd] = useState('');
  const [motiv, setMotiv] = useState('');
  const [creatingBlocaj, setCreatingBlocaj] = useState(false);

  // 409 Conflict affected reservations state
  const [conflictReservations, setConflictReservations] = useState<AffectedRezervareDto[]>([]);
  const [deletingBlocajId, setDeletingBlocajId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      setLoading(true);
      try {
        const [terenuriList, blocajeList] = await Promise.all([
          getTerenuri(),
          getAdminBlocaje({ from: new Date().toISOString() }),
        ]);

        if (active) {
          setTerenuri(terenuriList);
          setBlocaje(blocajeList);
        }
      } catch (err) {
        if (active) {
          const parsed = extractApiError(err, t.admin.courtsTab.loadError);
          onFeedback({ type: 'error', text: parsed.message });
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadData();
    return () => {
      active = false;
    };
  }, [refreshKey, onFeedback, t.admin.courtsTab.loadError]);

  const openEditTerenModal = (teren: CourtDto) => {
    setEditingTeren(teren);
    setEditTarif(String(teren.tarifOrarStandard));
    setEditDurata(String(teren.durataMinimaOre));
    setEditAcoperit(teren.esteAcoperit);
  };

  const handleSaveTeren = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeren) return;

    const tarifNum = Number(editTarif);
    const durataNum = Number(editDurata);

    if (Number.isNaN(tarifNum) || tarifNum < 0) {
      onFeedback({ type: 'error', text: t.admin.courtsTab.ratePositiveError });
      return;
    }

    if (Number.isNaN(durataNum) || durataNum < 1) {
      onFeedback({ type: 'error', text: t.admin.courtsTab.durationMinError });
      return;
    }

    setSavingTeren(true);
    try {
      await updateAdminTeren(editingTeren.id, {
        tarifOrarStandard: tarifNum,
        durataMinimaOre: durataNum,
        esteAcoperit: editAcoperit,
      });

      onFeedback({
        type: 'success',
        text: formatMessage(t.admin.courtsTab.updateSuccess, { name: editingTeren.nume }),
      });
      setEditingTeren(null);
      setRefreshKey((k) => k + 1);
      await onMutationSuccess();
    } catch (err) {
      const parsed = extractApiError(err, t.admin.courtsTab.updateError);
      onFeedback({ type: 'error', text: parsed.message });
    } finally {
      setSavingTeren(false);
    }
  };

  const submitBlocaj = async (forceCancelExisting: boolean) => {
    if (!selectedTerenId) {
      onFeedback({ type: 'error', text: t.admin.courtsTab.selectCourtError });
      return;
    }

    if (!dataStart || !dataEnd) {
      onFeedback({ type: 'error', text: t.admin.courtsTab.missingDatesError });
      return;
    }

    const startIso = new Date(dataStart).toISOString();
    const endIso = new Date(dataEnd).toISOString();

    if (endIso <= startIso) {
      onFeedback({
        type: 'error',
        text: t.admin.courtsTab.invalidDateOrderError,
      });
      return;
    }

    if (!motiv.trim()) {
      onFeedback({ type: 'error', text: t.admin.courtsTab.missingReasonError });
      return;
    }

    setCreatingBlocaj(true);
    try {
      const res = await createAdminBlocaj(Number(selectedTerenId), {
        dataStart: startIso,
        dataEnd: endIso,
        motiv: motiv.trim(),
        forceCancelExisting,
      });

      const extraMsg =
        res.cancelledReservationsCount > 0
          ? formatMessage(t.admin.courtsTab.cancelledSuffix, {
              count: res.cancelledReservationsCount,
            })
          : '';

      onFeedback({
        type: 'success',
        text: formatMessage(t.admin.courtsTab.blockSuccess, { extra: extraMsg }),
      });

      setConflictReservations([]);
      setDataStart('');
      setDataEnd('');
      setMotiv('');
      setRefreshKey((k) => k + 1);
      await onMutationSuccess();
    } catch (err) {
      const parsed = extractApiError(err, t.admin.courtsTab.blockError);
      if (parsed.status === 409 && parsed.affectedReservations?.length) {
        setConflictReservations(parsed.affectedReservations);
        onFeedback({
          type: 'error',
          text: t.admin.courtsTab.conflictError,
        });
      } else {
        onFeedback({ type: 'error', text: parsed.message });
      }
    } finally {
      setCreatingBlocaj(false);
    }
  };

  const handleCreateBlocajSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setConflictReservations([]);
    void submitBlocaj(false);
  };

  const handleDeleteBlocaj = async (blocaj: BlocajDto) => {
    setDeletingBlocajId(blocaj.id);
    try {
      await deleteAdminBlocaj(blocaj.id);
      onFeedback({
        type: 'success',
        text: formatMessage(t.admin.courtsTab.deleteBlockSuccess, { name: blocaj.terenNume }),
      });
      setRefreshKey((k) => k + 1);
      await onMutationSuccess();
    } catch (err) {
      const parsed = extractApiError(err, t.admin.courtsTab.deleteBlockError);
      onFeedback({ type: 'error', text: parsed.message });
    } finally {
      setDeletingBlocajId(null);
    }
  };

  const inputCls =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-blue-500';

  return (
    <div className="space-y-8">
      {/* 1. Listă Terenuri + Editare Tarif / Stare */}
      <div>
        <div className="mb-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.admin.courtsTab.courtsTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.admin.courtsTab.courtsSubtitle}
          </p>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3 text-left">{t.admin.courtsTab.colCourt}</th>
                <th className="px-4 py-3 text-left">{t.admin.courtsTab.colComplex}</th>
                <th className="px-4 py-3 text-left">{t.admin.courtsTab.colSport}</th>
                <th className="px-4 py-3 text-center">{t.admin.courtsTab.colCoverage}</th>
                <th className="px-4 py-3 text-center">{t.admin.courtsTab.colMinDuration}</th>
                <th className="px-4 py-3 text-right">{t.admin.courtsTab.colHourlyRate}</th>
                <th className="px-4 py-3 text-right">{t.admin.courtsTab.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    {t.admin.courtsTab.loadingCourts}
                  </td>
                </tr>
              ) : terenuri.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    {t.admin.courtsTab.emptyCourts}
                  </td>
                </tr>
              ) : (
                terenuri.map((court) => (
                  <tr
                    key={court.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                      {court.nume}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {court.complexNume}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{court.tipSport}</td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full border ${
                          court.esteAcoperit
                            ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {court.esteAcoperit ? t.admin.courtsTab.covered : t.admin.courtsTab.outdoor}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-slate-700 dark:text-slate-300">
                      {court.durataMinimaOre}{t.common.hourShort}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                      {formatPriceRon(court.tarifOrarStandard)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEditTerenModal(court)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        {t.common.edit}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Formular „Blochează interval” */}
      <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Ban className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.admin.courtsTab.blockSectionTitle}
          </h3>
        </div>

        <form
          onSubmit={handleCreateBlocajSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {t.admin.courtsTab.courtRequired}
            </label>
            <select
              required
              value={selectedTerenId}
              onChange={(e) => {
                setSelectedTerenId(e.target.value);
                setConflictReservations([]);
              }}
              className={inputCls}
            >
              <option value="">{t.admin.courtsTab.selectCourtPlaceholder}</option>
              {terenuri.map((court) => (
                <option key={court.id} value={court.id}>
                  {court.nume} ({court.complexNume})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {t.admin.courtsTab.startDateTimeRequired}
            </label>
            <input
              type="datetime-local"
              required
              value={dataStart}
              onChange={(e) => {
                setDataStart(e.target.value);
                setConflictReservations([]);
              }}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {t.admin.courtsTab.endDateTimeRequired}
            </label>
            <input
              type="datetime-local"
              required
              value={dataEnd}
              onChange={(e) => {
                setDataEnd(e.target.value);
                setConflictReservations([]);
              }}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {t.admin.courtsTab.reasonRequired}
            </label>
            <input
              type="text"
              required
              value={motiv}
              onChange={(e) => setMotiv(e.target.value)}
              placeholder={t.admin.courtsTab.reasonPlaceholder}
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4 flex justify-end pt-1">
            <button
              type="submit"
              disabled={creatingBlocaj}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5" />
              {creatingBlocaj ? t.common.saving : t.admin.courtsTab.blockIntervalBtn}
            </button>
          </div>
        </form>

        {/* Alertă 409 Conflict cu opțiune de forțare */}
        {conflictReservations.length > 0 && (
          <div className="mt-4 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-xs">
            <div className="flex items-start gap-2.5 text-amber-900 dark:text-amber-200 font-semibold mb-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>
                {formatMessage(t.admin.courtsTab.conflictFound, {
                  count: conflictReservations.length,
                })}
              </span>
            </div>
            <ul className="space-y-1 ml-6 mb-3 text-amber-800 dark:text-amber-300 list-disc">
              {conflictReservations.map((r) => (
                <li key={r.id}>
                  <span className="font-mono font-bold">{r.codRezervare}</span> —{' '}
                  {r.utilizatorNume} ({r.utilizatorEmail}) | {formatDateTimeRo(r.dataStart, dateLocale)} –{' '}
                  {formatDateTimeRo(r.dataEnd, dateLocale)}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConflictReservations([])}
                className="px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={creatingBlocaj}
                onClick={() => void submitBlocaj(true)}
                className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-50 cursor-pointer"
              >
                {t.admin.courtsTab.forceBlockBtn}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3. Tabel Blocări Active / Viitoare */}
      <div>
        <div className="mb-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {formatMessage(t.admin.courtsTab.activeBlocksTitle, { count: blocaje.length })}
          </h3>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3 text-left">{t.admin.bookingsTab.colCourtComplex}</th>
                <th className="px-4 py-3 text-left">{t.admin.courtsTab.colBlockedInterval}</th>
                <th className="px-4 py-3 text-left">{t.admin.courtsTab.colReason}</th>
                <th className="px-4 py-3 text-right">{t.admin.courtsTab.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
              {loading ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    {t.admin.courtsTab.loadingBlocks}
                  </td>
                </tr>
              ) : blocaje.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    {t.admin.courtsTab.emptyBlocks}
                  </td>
                </tr>
              ) : (
                blocaje.map((b) => (
                  <tr
                    key={b.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {b.terenNume}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {b.complexNume}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-700 dark:text-slate-200">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        {formatDateTimeRo(b.dataStart, dateLocale)} → {formatDateTimeRo(b.dataEnd, dateLocale)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{b.motiv}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={deletingBlocajId === b.id}
                        onClick={() => void handleDeleteBlocaj(b)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {deletingBlocajId === b.id
                          ? t.common.deleting
                          : t.admin.courtsTab.deleteBlockBtn}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Editare Teren */}
      {editingTeren && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {t.admin.courtsTab.editModalTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {editingTeren.nume} • {editingTeren.complexNume}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingTeren(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveTeren(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.admin.courtsTab.hourlyRateLabel}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={editTarif}
                  onChange={(e) => setEditTarif(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.admin.courtsTab.minDurationLabel}
                </label>
                <input
                  type="number"
                  step="1"
                  min="1"
                  required
                  value={editDurata}
                  onChange={(e) => setEditDurata(e.target.value)}
                  className={inputCls}
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editAcoperit}
                  onChange={(e) => setEditAcoperit(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                />
                <span>{t.admin.courtsTab.indoorCheckbox}</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTeren(null)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={savingTeren}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-900 hover:bg-blue-950 dark:bg-blue-600 dark:hover:bg-blue-500 text-white disabled:opacity-50 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  {savingTeren ? t.common.saving : t.common.saveChanges}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}