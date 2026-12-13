import { useEffect, useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Package,
  AlertCircle,
  X,
  Check,
} from 'lucide-react';
import {
  createAdminEchipament,
  deleteAdminEchipament,
  getAdminEchipamente,
  updateAdminEchipament,
} from '../../api/services';
import type { AdminEchipamentDto, ComplexDto } from '../../types';
import {
  extractApiError,
  formatPriceRon,
  type FeedbackMessage,
} from './adminUtils';
import { formatMessage, useTranslation } from '../../i18n';

interface AdminEchipamentTabProps {
  complexe: ComplexDto[];
  onFeedback: (msg: FeedbackMessage) => void;
  onMutationSuccess: () => Promise<void>;
}

export default function AdminEchipamentTab({
  complexe,
  onFeedback,
  onMutationSuccess,
}: AdminEchipamentTabProps) {
  const { t } = useTranslation();
  const [selectedComplexId, setSelectedComplexId] = useState('');
  const [echipamente, setEchipamente] = useState<AdminEchipamentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  // Eroare 409 dedicată la ștergere
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Modal Adăugare echipament
  const [showAddModal, setShowAddModal] = useState(false);
  const [addComplexId, setAddComplexId] = useState('');
  const [addDenumire, setAddDenumire] = useState('');
  const [addTipSport, setAddTipSport] = useState('');
  const [addStoc, setAddStoc] = useState('10');
  const [addTarif, setAddTarif] = useState('15');
  const [submittingAdd, setSubmittingAdd] = useState(false);

  // Modal Editare echipament
  const [editingItem, setEditingItem] = useState<AdminEchipamentDto | null>(null);
  const [editDenumire, setEditDenumire] = useState('');
  const [editTipSport, setEditTipSport] = useState('');
  const [editStoc, setEditStoc] = useState('');
  const [editTarif, setEditTarif] = useState('');
  const [submittingEdit, setSubmittingEdit] = useState(false);

  useEffect(() => {
    let active = true;

    const loadEchipamente = async () => {
      setLoading(true);
      try {
        const filterComplex = selectedComplexId ? Number(selectedComplexId) : undefined;
        const list = await getAdminEchipamente(filterComplex);
        if (active) {
          setEchipamente(list);
        }
      } catch (err) {
        if (active) {
          const parsed = extractApiError(err, t.admin.equipmentTab.loadError);
          onFeedback({ type: 'error', text: parsed.message });
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadEchipamente();
    return () => {
      active = false;
    };
  }, [selectedComplexId, refreshKey, onFeedback, t.admin.equipmentTab.loadError]);

  const openAddModal = () => {
    setAddComplexId(complexe[0] ? String(complexe[0].id) : '');
    setAddDenumire('');
    setAddTipSport('');
    setAddStoc('10');
    setAddTarif('15');
    setShowAddModal(true);
  };

  const handleCreateEchipament = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addComplexId) {
      onFeedback({ type: 'error', text: t.admin.equipmentTab.selectComplexError });
      return;
    }

    const stocNum = Number(addStoc);
    const tarifNum = Number(addTarif);

    if (Number.isNaN(stocNum) || stocNum < 0) {
      onFeedback({ type: 'error', text: t.admin.equipmentTab.stockMinError });
      return;
    }

    if (Number.isNaN(tarifNum) || tarifNum < 0) {
      onFeedback({ type: 'error', text: t.admin.equipmentTab.rateMinError });
      return;
    }

    setSubmittingAdd(true);
    try {
      await createAdminEchipament({
        complexId: Number(addComplexId),
        denumire: addDenumire.trim(),
        tipSport: addTipSport.trim(),
        stocTotal: stocNum,
        tarifInchirierePerOra: tarifNum,
      });

      onFeedback({
        type: 'success',
        text: formatMessage(t.admin.equipmentTab.addSuccess, { name: addDenumire.trim() }),
      });
      setShowAddModal(false);
      setConflictError(null);
      setRefreshKey((k) => k + 1);
      await onMutationSuccess();
    } catch (err) {
      const parsed = extractApiError(err, t.admin.equipmentTab.addError);
      onFeedback({ type: 'error', text: parsed.message });
    } finally {
      setSubmittingAdd(false);
    }
  };

  const openEditModal = (item: AdminEchipamentDto) => {
    setEditingItem(item);
    setEditDenumire(item.denumire);
    setEditTipSport(item.tipSport);
    setEditStoc(String(item.stocTotal));
    setEditTarif(String(item.tarifInchirierePerOra));
  };

  const handleUpdateEchipament = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    const stocNum = Number(editStoc);
    const tarifNum = Number(editTarif);

    if (Number.isNaN(stocNum) || stocNum < 0) {
      onFeedback({ type: 'error', text: t.admin.equipmentTab.stockMinError });
      return;
    }

    if (Number.isNaN(tarifNum) || tarifNum < 0) {
      onFeedback({ type: 'error', text: t.admin.equipmentTab.rateMinError });
      return;
    }

    setSubmittingEdit(true);
    try {
      await updateAdminEchipament(editingItem.id, {
        denumire: editDenumire.trim(),
        tipSport: editTipSport.trim(),
        stocTotal: stocNum,
        tarifInchirierePerOra: tarifNum,
      });

      onFeedback({
        type: 'success',
        text: formatMessage(t.admin.equipmentTab.updateSuccess, { name: editDenumire.trim() }),
      });
      setEditingItem(null);
      setRefreshKey((k) => k + 1);
      await onMutationSuccess();
    } catch (err) {
      const parsed = extractApiError(err, t.admin.equipmentTab.updateError);
      onFeedback({ type: 'error', text: parsed.message });
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleDeleteEchipament = async (item: AdminEchipamentDto) => {
    setConflictError(null);
    setDeletingId(item.id);

    try {
      await deleteAdminEchipament(item.id);
      onFeedback({
        type: 'success',
        text: formatMessage(t.admin.equipmentTab.deleteSuccess, { name: item.denumire }),
      });
      setRefreshKey((k) => k + 1);
      await onMutationSuccess();
    } catch (err) {
      const parsed = extractApiError(err, t.admin.equipmentTab.deleteError);
      if (parsed.status === 409) {
        const msg = formatMessage(t.admin.equipmentTab.deleteConflict, {
          name: item.denumire,
          msg: parsed.message,
        });
        setConflictError(msg);
        onFeedback({ type: 'error', text: msg });
      } else {
        onFeedback({ type: 'error', text: parsed.message });
      }
    } finally {
      setDeletingId(null);
    }
  };

  const inputCls =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-blue-500';

  return (
    <div className="space-y-6">
      {/* Toolbar: Filtru complex + Buton Adaugă */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="w-full sm:w-72">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            {t.admin.equipmentTab.filterLabel}
          </label>
          <select
            value={selectedComplexId}
            onChange={(e) => {
              setSelectedComplexId(e.target.value);
              setConflictError(null);
            }}
            className={inputCls}
          >
            <option value="">{t.admin.equipmentTab.allComplexes}</option>
            {complexe.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nume}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="self-start sm:self-end inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t.admin.equipmentTab.addBtn}
        </button>
      </div>

      {/* Alertă clară pentru 409 Conflict */}
      {conflictError && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-800 text-red-800 dark:text-red-200 text-xs flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <span>{conflictError}</span>
          </div>
          <button
            type="button"
            onClick={() => setConflictError(null)}
            className="text-red-500 hover:text-red-700 dark:hover:text-red-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tabel inventar echipamente */}
      <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
            <tr>
              <th className="px-4 py-3 text-left">{t.admin.equipmentTab.colComplex}</th>
              <th className="px-4 py-3 text-left">{t.admin.equipmentTab.colEquipment}</th>
              <th className="px-4 py-3 text-left">{t.admin.equipmentTab.colSportType}</th>
              <th className="px-4 py-3 text-center">{t.admin.equipmentTab.colTotalStock}</th>
              <th className="px-4 py-3 text-right">{t.admin.equipmentTab.colHourlyRate}</th>
              <th className="px-4 py-3 text-right">{t.admin.equipmentTab.colActions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
            {loading ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-slate-500 dark:text-slate-400"
                >
                  {t.admin.equipmentTab.loading}
                </td>
              </tr>
            ) : echipamente.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-slate-500 dark:text-slate-400"
                >
                  {t.admin.equipmentTab.empty}
                </td>
              </tr>
            ) : (
              echipamente.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {item.complexNume}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                    <span className="inline-flex items-center gap-2">
                      <Package className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      {item.denumire}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{item.tipSport}</td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`inline-block px-2.5 py-0.5 text-xs font-bold rounded-full ${
                        item.stocTotal > 0
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                      }`}
                    >
                      {item.stocTotal} {t.admin.equipmentTab.pcsUnit}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                    {formatPriceRon(item.tarifInchirierePerOra)}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        {t.admin.equipmentTab.editStockPriceBtn}
                      </button>

                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => void handleDeleteEchipament(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {deletingId === item.id ? t.common.deleting : t.common.delete}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Adaugă Echipament */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {t.admin.equipmentTab.addModalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleCreateEchipament(e)} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.admin.equipmentTab.complexRequired}
                </label>
                <select
                  required
                  value={addComplexId}
                  onChange={(e) => setAddComplexId(e.target.value)}
                  className={inputCls}
                >
                  <option value="">{t.admin.equipmentTab.selectComplexPlaceholder}</option>
                  {complexe.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nume}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.admin.equipmentTab.nameRequired}
                </label>
                <input
                  type="text"
                  required
                  value={addDenumire}
                  onChange={(e) => setAddDenumire(e.target.value)}
                  placeholder={t.admin.equipmentTab.namePlaceholder}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.admin.equipmentTab.sportTypeRequired}
                </label>
                <input
                  type="text"
                  required
                  value={addTipSport}
                  onChange={(e) => setAddTipSport(e.target.value)}
                  placeholder={t.admin.equipmentTab.sportTypePlaceholder}
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.admin.equipmentTab.stockRequired}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={addStoc}
                    onChange={(e) => setAddStoc(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.admin.equipmentTab.rateRequired}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={addTarif}
                    onChange={(e) => setAddTarif(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submittingAdd}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {submittingAdd ? t.admin.equipmentTab.addingBtn : t.admin.equipmentTab.addBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Editează Echipament */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {t.admin.equipmentTab.editModalTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.admin.equipmentTab.complexPrefix} {editingItem.complexNume}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleUpdateEchipament(e)} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.admin.equipmentTab.nameRequired}
                </label>
                <input
                  type="text"
                  required
                  value={editDenumire}
                  onChange={(e) => setEditDenumire(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.admin.equipmentTab.sportTypeRequired}
                </label>
                <input
                  type="text"
                  required
                  value={editTipSport}
                  onChange={(e) => setEditTipSport(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.admin.equipmentTab.stockRequired}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={editStoc}
                    onChange={(e) => setEditStoc(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.admin.equipmentTab.rateRequired}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={editTarif}
                    onChange={(e) => setEditTarif(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submittingEdit}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-900 hover:bg-blue-950 dark:bg-blue-600 dark:hover:bg-blue-500 text-white disabled:opacity-50 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  {submittingEdit ? t.common.saving : t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}