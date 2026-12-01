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

interface AdminTerenuriTabProps {
  onFeedback: (msg: FeedbackMessage) => void;
  onMutationSuccess: () => Promise<void>;
}

export default function AdminTerenuriTab({
  onFeedback,
  onMutationSuccess,
}: AdminTerenuriTabProps) {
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
          const parsed = extractApiError(
            err,
            'Nu s-au putut încărca terenurile și blocările.'
          );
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
  }, [refreshKey, onFeedback]);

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
      onFeedback({ type: 'error', text: 'Tariful orar trebuie să fie un număr pozitiv.' });
      return;
    }

    if (Number.isNaN(durataNum) || durataNum < 1) {
      onFeedback({ type: 'error', text: 'Durata minimă trebuie să fie cel puțin 1 oră.' });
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
        text: `Terenul „${editingTeren.nume}” a fost actualizat.`,
      });
      setEditingTeren(null);
      setRefreshKey((k) => k + 1);
      await onMutationSuccess();
    } catch (err) {
      const parsed = extractApiError(err, 'Nu s-a putut actualiza terenul.');
      onFeedback({ type: 'error', text: parsed.message });
    } finally {
      setSavingTeren(false);
    }
  };

  const submitBlocaj = async (forceCancelExisting: boolean) => {
    if (!selectedTerenId) {
      onFeedback({ type: 'error', text: 'Selectează un teren pentru blocare.' });
      return;
    }

    if (!dataStart || !dataEnd) {
      onFeedback({ type: 'error', text: 'Completează data/ora de început și de sfârșit.' });
      return;
    }

    const startIso = new Date(dataStart).toISOString();
    const endIso = new Date(dataEnd).toISOString();

    if (endIso <= startIso) {
      onFeedback({
        type: 'error',
        text: 'Data/ora de sfârșit trebuie să fie după data/ora de început.',
      });
      return;
    }

    if (!motiv.trim()) {
      onFeedback({ type: 'error', text: 'Introdu motivul blocării intervalului.' });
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
          ? ` (${res.cancelledReservationsCount} rezervări suprapuse au fost anulate)`
          : '';

      onFeedback({
        type: 'success',
        text: `Intervalul a fost blocat cu succes${extraMsg}.`,
      });

      setConflictReservations([]);
      setDataStart('');
      setDataEnd('');
      setMotiv('');
      setRefreshKey((k) => k + 1);
      await onMutationSuccess();
    } catch (err) {
      const parsed = extractApiError(err, 'Nu s-a putut crea blocarea.');
      if (parsed.status === 409 && parsed.affectedReservations?.length) {
        setConflictReservations(parsed.affectedReservations);
        onFeedback({
          type: 'error',
          text: 'Există rezervări active care se suprapun cu intervalul ales. Confirmă forțarea blocării dacă dorești anularea lor.',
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
        text: `Blocarea de pe terenul „${blocaj.terenNume}” a fost ștearsă.`,
      });
      setRefreshKey((k) => k + 1);
      await onMutationSuccess();
    } catch (err) {
      const parsed = extractApiError(err, 'Nu s-a putut șterge blocarea.');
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
            Terenuri sportive
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configurează tariful orar, durata minimă de rezervare și starea acoperirii terenurilor.
          </p>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3 text-left">Teren</th>
                <th className="px-4 py-3 text-left">Complex</th>
                <th className="px-4 py-3 text-left">Sport</th>
                <th className="px-4 py-3 text-center">Stare acoperire</th>
                <th className="px-4 py-3 text-center">Durată min.</th>
                <th className="px-4 py-3 text-right">Tarif orar</th>
                <th className="px-4 py-3 text-right">Acțiuni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    Se încarcă terenurile...
                  </td>
                </tr>
              ) : terenuri.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    Nu există terenuri înregistrate.
                  </td>
                </tr>
              ) : (
                terenuri.map((t) => (
                  <tr
                    key={t.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                      {t.nume}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {t.complexNume}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{t.tipSport}</td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full border ${
                          t.esteAcoperit
                            ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {t.esteAcoperit ? 'Acoperit' : 'În aer liber'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-slate-700 dark:text-slate-300">
                      {t.durataMinimaOre}h
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                      {formatPriceRon(t.tarifOrarStandard)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEditTerenModal(t)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Editează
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
            Blochează interval orar
          </h3>
        </div>

        <form
          onSubmit={handleCreateBlocajSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Teren *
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
              <option value="">Selectează terenul...</option>
              {terenuri.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nume} ({t.complexNume})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Dată / oră start *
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
              Dată / oră sfârșit *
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
              Motiv blocare *
            </label>
            <input
              type="text"
              required
              value={motiv}
              onChange={(e) => setMotiv(e.target.value)}
              placeholder="Ex. Mentenanță suprafață"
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
              {creatingBlocaj ? 'Se salvează...' : 'Blochează intervalul'}
            </button>
          </div>
        </form>

        {/* Alertă 409 Conflict cu opțiune de forțare */}
        {conflictReservations.length > 0 && (
          <div className="mt-4 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-xs">
            <div className="flex items-start gap-2.5 text-amber-900 dark:text-amber-200 font-semibold mb-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>
                S-au găsit {conflictReservations.length} rezervări active pe acest interval:
              </span>
            </div>
            <ul className="space-y-1 ml-6 mb-3 text-amber-800 dark:text-amber-300 list-disc">
              {conflictReservations.map((r) => (
                <li key={r.id}>
                  <span className="font-mono font-bold">{r.codRezervare}</span> —{' '}
                  {r.utilizatorNume} ({r.utilizatorEmail}) | {formatDateTimeRo(r.dataStart)} –{' '}
                  {formatDateTimeRo(r.dataEnd)}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConflictReservations([])}
                className="px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer"
              >
                Anulează
              </button>
              <button
                type="button"
                disabled={creatingBlocaj}
                onClick={() => void submitBlocaj(true)}
                className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-50 cursor-pointer"
              >
                Forțează blocarea și anulează rezervările afectate
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3. Tabel Blocări Active / Viitoare */}
      <div>
        <div className="mb-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Blocări active și viitoare ({blocaje.length})
          </h3>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3 text-left">Teren & Complex</th>
                <th className="px-4 py-3 text-left">Interval blocat</th>
                <th className="px-4 py-3 text-left">Motiv</th>
                <th className="px-4 py-3 text-right">Acțiuni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
              {loading ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    Se încarcă blocările...
                  </td>
                </tr>
              ) : blocaje.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    Nu există blocări active sau viitoare.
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
                        {formatDateTimeRo(b.dataStart)} → {formatDateTimeRo(b.dataEnd)}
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
                        {deletingBlocajId === b.id ? 'Se șterge...' : 'Șterge blocarea'}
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
                  Editează teren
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
                  Tarif orar standard (RON/oră)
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
                  Durată minimă rezervare (ore)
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
                <span>Teren acoperit / sală interioară</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTeren(null)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Anulează
                </button>
                <button
                  type="submit"
                  disabled={savingTeren}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-900 hover:bg-blue-950 dark:bg-blue-600 dark:hover:bg-blue-500 text-white disabled:opacity-50 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  {savingTeren ? 'Se salvează...' : 'Salvează modificările'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}