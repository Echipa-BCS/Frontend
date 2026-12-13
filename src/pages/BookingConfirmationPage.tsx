import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Calendar, Download, PlusCircle } from 'lucide-react';
import { useBookingStore } from '../store/bookingStore';
import { formatMessage, useTranslation } from '../i18n';

export default function BookingConfirmationPage() {
  const navigate = useNavigate();
  const { t, dateLocale } = useTranslation();
  const isRedirectingRef = useRef(false);
  const {
    reservation,
    paymentResult,
    selectedCourt,
    selectedCourtName,
    selectedEquipment,
    user,
    clearBookingFlow,
  } = useBookingStore();

  useEffect(() => {
    if (!reservation && !isRedirectingRef.current) {
      navigate('/cautare');
    }
  }, [reservation, navigate]);

  if (!reservation) {
    return null;
  }

  const start = new Date(reservation.dataStart);
  const end = new Date(reservation.dataEnd);
  const courtDisplay =
    selectedCourt?.nume ||
    selectedCourtName ||
    formatMessage(t.equipment.courtFallback, { id: reservation.terenId });
  const rentedItems = selectedEquipment.filter((e) => e.selectedCount > 0);

  const handleDownloadReceipt = () => {
    const lines = [
      '===========================================',
      t.confirmation.receiptBannerTitle,
      '===========================================',
      `${t.confirmation.receiptCode}: ${reservation.codRezervare}`,
      `${t.confirmation.receiptStatus}: ${reservation.stare}`,
      `${t.confirmation.receiptUser}: ${user ? `${user.prenume} ${user.nume} (${user.email})` : t.common.notAvailable}`,
      `${t.confirmation.receiptCourt}: ${courtDisplay}`,
      `${t.confirmation.receiptDate}: ${start.toLocaleDateString(dateLocale)}`,
      `${t.confirmation.receiptInterval}: ${start.toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit' })} - ${end.toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit' })}`,
      ...(rentedItems.length > 0
        ? [
            t.confirmation.receiptEquipment,
            ...rentedItems.map(
              (i) => `  - ${i.name} x${i.selectedCount}: ${i.pricePerSession * i.selectedCount} ${t.common.currency}`
            ),
          ]
        : []),
      `${t.confirmation.receiptDiscount}: ${reservation.discountAplicat} ${t.common.currency}`,
      `${t.confirmation.receiptTotalPaid}: ${paymentResult?.suma ?? reservation.pretTotal} ${t.common.currency}`,
      ...(paymentResult?.stripeSessionId ? [`${t.confirmation.receiptTxId}: ${paymentResult.stripeSessionId}`] : []),
      '===========================================',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${t.confirmation.receiptFilePrefix}-${reservation.codRezervare.slice(0, 8)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddToCalendar = () => {
    const formatIcsDate = (d: Date) =>
      d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `SUMMARY:${t.confirmation.icsSummaryPrefix} ${courtDisplay} - SportUniverz`,
      `DTSTART:${formatIcsDate(start)}`,
      `DTEND:${formatIcsDate(end)}`,
      `DESCRIPTION:${t.confirmation.icsDescriptionPrefix}: ${reservation.codRezervare}`,
      'LOCATION:Complexul Sportiv USV Suceava',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${t.confirmation.icsFilePrefix}-${reservation.codRezervare.slice(0, 8)}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 text-center space-y-6">
      <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg dark:shadow-slate-950/50 space-y-6 transition-colors">
        <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {t.confirmation.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t.confirmation.subtitle}
          </p>
          <span className="inline-block mt-3 px-4 py-1 bg-slate-100 dark:bg-slate-800 font-mono text-sm font-bold text-slate-700 dark:text-slate-200 rounded-lg">
            {t.confirmation.codeBadge} {reservation.codRezervare}
          </span>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/60 p-6 rounded-xl border border-slate-200 dark:border-slate-700 text-left grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-xs text-slate-400 dark:text-slate-500 block">{t.confirmation.userLabel}</span>
            <span className="font-bold text-slate-800 dark:text-slate-100">
              {user ? `${user.prenume} ${user.nume}` : t.common.notAvailable}
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-slate-500 block">{t.confirmation.courtLabel}</span>
            <span className="font-bold text-slate-800 dark:text-slate-100">{courtDisplay}</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-slate-500 block">{t.confirmation.dateTimeLabel}</span>
            <span className="font-bold text-slate-800 dark:text-slate-100">
              {start.toLocaleDateString(dateLocale)} ·{' '}
              {start.toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit' })} –{' '}
              {end.toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-slate-500 block">{t.confirmation.totalPaidLabel}</span>
            <span className="font-bold text-slate-800 dark:text-slate-100">
              {paymentResult && paymentResult.sedinteRamase !== null && paymentResult.sedinteRamase !== undefined
                ? formatMessage(t.confirmation.subscriptionPaidDetail, { count: paymentResult.sedinteRamase })
                : `${paymentResult?.suma ?? reservation.pretTotal} ${t.common.currency}`}
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-slate-500 block">
              {t.confirmation.discountAppliedLabel}
            </span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400">
              {reservation.discountAplicat} {t.common.currency}
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-slate-500 block">{t.confirmation.statusLabel}</span>
            <span className="inline-block px-2.5 py-0.5 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 rounded text-xs font-bold">
              {reservation.stare}
            </span>
          </div>
          {rentedItems.length > 0 && (
            <div className="sm:col-span-2 pt-2 border-t border-slate-200 dark:border-slate-700">
              <span className="text-xs text-slate-400 dark:text-slate-500 block mb-1">
                {t.confirmation.rentedEquipmentLabel}
              </span>
              <div className="flex flex-wrap gap-2">
                {rentedItems.map((item) => (
                  <span
                    key={item.id}
                    className="px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    {item.name} × {item.selectedCount} ({item.pricePerSession * item.selectedCount} {t.common.currency})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          <button
            type="button"
            onClick={() => {
              isRedirectingRef.current = true;
              clearBookingFlow();
              navigate('/rezervarile-mele');
            }}
            className="flex-1 py-2.5 bg-blue-900 hover:bg-blue-950 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer"
          >
            {t.confirmation.viewMyBookingsBtn}
          </button>
          <button
            type="button"
            onClick={() => {
              isRedirectingRef.current = true;
              clearBookingFlow();
              navigate('/cautare');
            }}
            className="px-4 py-2.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-sm rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" /> {t.confirmation.bookAnotherBtn}
          </button>
          <button
            type="button"
            onClick={handleAddToCalendar}
            className="px-4 py-2.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-sm rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Calendar className="w-4 h-4" /> {t.confirmation.calendarBtn}
          </button>
          <button
            type="button"
            onClick={handleDownloadReceipt}
            className="px-4 py-2.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-sm rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" /> {t.confirmation.receiptBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
