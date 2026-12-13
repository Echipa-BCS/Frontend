import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, RotateCcw, MapPin, Dumbbell, ShieldCheck, Umbrella, Sun } from 'lucide-react';
import { useBookingStore } from '../store/bookingStore';
import type { CourtDto } from '../types';
import { formatMessage, useTranslation } from '../i18n';

const SPORT_OPTIONS = ['Fotbal', 'Tenis', 'Baschet', 'Volei'];

export default function SearchPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const {
    fetchComplexeSportive,
    fetchTerenuri,
    complexList,
    courts,
    complexesLoading,
    catalogError,
    setSelectedCourt,
    clearBookingFlow,
    user,
  } = useBookingStore();

  const [location, setLocation] = useState('');
  const [activity, setActivity] = useState('');

  useEffect(() => {
    fetchComplexeSportive();
    fetchTerenuri();
  }, [fetchComplexeSportive, fetchTerenuri]);

  const handleSearch = async () => {
    await fetchTerenuri(location || undefined, activity || undefined);
  };

  const handleReset = async () => {
    setLocation('');
    setActivity('');
    await fetchTerenuri();
  };

  const handleChooseCourt = (court: CourtDto) => {
    clearBookingFlow();
    setSelectedCourt(court);
    navigate('/rezervare/interval');
  };

  const discountRate =
    user?.rol === 'STUDENT' ? 0.4 : user?.rol === 'PROFESOR' ? 0.2 : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {t.search.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t.search.subtitle}
          </p>
        </div>

        {user && discountRate > 0 && (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 rounded-xl text-xs font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              {t.search.discountBannerPrefix}{' '}
              <strong>
                {discountRate * 100}% {t.search.discountValueSuffix}
              </strong>{' '}
              ({user.rol}) {t.search.discountBannerSuffix}
            </span>
          </div>
        )}
      </div>

      {catalogError && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-100 dark:border-red-800/70 text-red-700 dark:text-red-300 text-xs font-medium">
          {catalogError}
        </div>
      )}

      {/* Bară de filtrare */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4 items-end transition-colors">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
            {t.search.locationLabel}
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-3" />
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-blue-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value="">{t.search.allLocations}</option>
              {complexList.map((c) => (
                <option key={c.id} value={c.nume}>
                  {c.nume}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
            {t.search.sportTypeLabel}
          </label>
          <div className="relative">
            <Dumbbell className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-3" />
            <select
              value={activity}
              onChange={(e) => setActivity(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-blue-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value="">{t.search.allSports}</option>
              {SPORT_OPTIONS.map((sport) => (
                <option key={sport} value={sport}>
                  {sport}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleSearch}
            disabled={complexesLoading}
            className="flex-1 bg-blue-900 hover:bg-blue-950 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-semibold py-2 px-4 rounded-lg text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Search className="w-4 h-4" /> {t.search.searchBtn}
          </button>
          <button
            onClick={handleReset}
            className="px-3 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg text-sm flex items-center gap-1 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> {t.search.resetBtn}
          </button>
        </div>
      </div>

      {/* Grila de carduri */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {courts.length === 1
              ? t.search.courtsFoundSingle
              : formatMessage(t.search.courtsFoundPlural, { count: courts.length })}
          </span>
        </div>

        {complexesLoading && (
          <div className="text-center py-10 text-slate-500 dark:text-slate-400 text-sm">
            {t.search.loadingCourts}
          </div>
        )}

        {!complexesLoading && courts.length === 0 && (
          <div className="text-center py-10 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-sm">
            {t.search.noCourtsFound}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {courts.map((fac) => {
            const discountedPrice = Math.round(fac.tarifOrarStandard * (1 - discountRate) * 100) / 100;
            return (
              <div
                key={fac.id}
                className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col hover:shadow-md dark:hover:border-slate-700 transition-all"
              >
                <div className="h-36 bg-gradient-to-br from-blue-900 to-slate-800 dark:from-blue-950 dark:to-slate-900 p-4 flex flex-col justify-between text-white relative">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 bg-white/15 backdrop-blur-sm rounded-full text-xs font-semibold">
                      {fac.tipSport}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-white/15 backdrop-blur-sm rounded-full text-xs font-medium">
                      {fac.esteAcoperit ? (
                        <>
                          <Umbrella className="w-3 h-3" /> {t.search.indoor}
                        </>
                      ) : (
                        <>
                          <Sun className="w-3 h-3" /> {t.search.outdoor}
                        </>
                      )}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-lg tracking-wide block">{fac.nume}</span>
                    <span className="text-xs text-blue-200">{fac.complexNume}</span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <p>
                      {t.search.minDuration}{' '}
                      <strong className="text-slate-700 dark:text-slate-200">
                        {fac.durataMinimaOre} {fac.durataMinimaOre === 1 ? t.common.perHour : t.common.hours}
                      </strong>
                    </p>
                    <p>
                      {t.search.complexSchedule}{' '}
                      <strong className="text-slate-700 dark:text-slate-200">08:00 – 22:00</strong>
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    {discountRate > 0 ? (
                      <div>
                        <span className="text-xs text-slate-400 dark:text-slate-500 line-through mr-2">
                          {fac.tarifOrarStandard} {t.common.currency} / {t.common.perHour}
                        </span>
                        <span className="text-sm text-emerald-700 dark:text-emerald-400 font-bold">
                          ✓ {discountedPrice} {t.common.currency} / {t.common.perHour} (-{discountRate * 100}%)
                        </span>
                      </div>
                    ) : (
                      <span className="text-sm text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1">
                        ✓ {fac.tarifOrarStandard} {t.common.currency} / {t.common.perHour}
                      </span>
                    )}

                    <button
                      onClick={() => handleChooseCourt(fac)}
                      className="w-full py-2.5 bg-blue-900 hover:bg-blue-950 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer"
                    >
                      {t.search.chooseCourtBtn}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
