import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import BookingConfirmationPage from '../pages/BookingConfirmationPage';
import { useBookingStore } from '../store/bookingStore';

function LocationTracker() {
  const location = useLocation();
  return <div data-testid="current-path">{location.pathname}</div>;
}

describe('BookingConfirmationPage navigation', () => {
  const sampleReservation = {
    id: 42,
    codRezervare: 'REZ-CONF-042',
    terenId: 1,
    dataStart: '2026-12-15T10:00:00.000Z',
    dataEnd: '2026-12-15T11:00:00.000Z',
    stare: 'CONFIRMATA',
    dataExpirareBlocaj: '2026-12-15T09:50:00.000Z',
    pretTotal: 36,
    discountAplicat: 24,
  };

  beforeEach(() => {
    useBookingStore.setState({
      isAuth: true,
      user: {
        id: 2,
        nume: 'Popescu',
        prenume: 'Alex',
        email: 'alex.popescu@student.usv.ro',
        rol: 'STUDENT',
      },
      reservation: sampleReservation,
      selectedCourtName: 'Teren Fotbal',
      paymentResult: {
        plataId: 9,
        rezervareId: 42,
        stareRezervare: 'CONFIRMATA',
        suma: 36,
        metodaPlata: 'CARD',
        stripeSessionId: 'cs_test_123',
        sedinteRamase: null,
      },
      selectedEquipment: [],
    });
  });

  it('navighează către /rezervarile-mele la click pe "Vezi rezervările mele" fără redirect către /cautare', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/rezervare/confirmare']}>
        <Routes>
          <Route path="/rezervare/confirmare" element={<BookingConfirmationPage />} />
          <Route path="/rezervarile-mele" element={<LocationTracker />} />
          <Route path="/cautare" element={<LocationTracker />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Rezervarea ta a fost confirmată!')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Vezi rezervările mele/i }));

    await waitFor(() => {
      expect(screen.getByTestId('current-path')).toHaveTextContent('/rezervarile-mele');
    });
    expect(useBookingStore.getState().reservation).toBeNull();
  });

  it('navighează către /cautare la click pe "Rezervă alt teren"', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/rezervare/confirmare']}>
        <Routes>
          <Route path="/rezervare/confirmare" element={<BookingConfirmationPage />} />
          <Route path="/rezervarile-mele" element={<LocationTracker />} />
          <Route path="/cautare" element={<LocationTracker />} />
        </Routes>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /Rezervă alt teren/i }));

    await waitFor(() => {
      expect(screen.getByTestId('current-path')).toHaveTextContent('/cautare');
    });
    expect(useBookingStore.getState().reservation).toBeNull();
  });
});
