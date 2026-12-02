import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from '../App';
import { useBookingStore } from '../store/bookingStore';
import * as services from '../api/services';

vi.mock('../api/services', async () => {
  const actual = await vi.importActual<typeof import('../api/services')>('../api/services');
  return {
    ...actual,
    getComplexeSportive: vi.fn().mockResolvedValue([]),
    getTerenuri: vi.fn().mockResolvedValue([]),
    getEchipamente: vi.fn().mockResolvedValue([]),
    getOccupiedSlots: vi.fn().mockResolvedValue([]),
    getAdminRezervari: vi.fn().mockResolvedValue({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 10,
      totalPages: 0,
    }),
    getAdminBlocaje: vi.fn().mockResolvedValue([]),
    getAdminEchipamente: vi.fn().mockResolvedValue([]),
  };
});

describe('AdminRoute & Navbar role-based access', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useBookingStore.setState({
      user: null,
      isAuth: false,
      complexList: [],
      courts: [],
      complexes: [],
    });
  });

  it('redirecționează un STUDENT de pe /admin către /cautare și ascunde linkul Admin din Navbar', async () => {
    useBookingStore.setState({
      isAuth: true,
      user: {
        id: 2,
        nume: 'Popescu',
        prenume: 'Alex',
        email: 'alex.popescu@student.usv.ro',
        rol: 'STUDENT',
      },
    });

    window.history.pushState({}, '', '/admin');
    render(<App />);

    await waitFor(() => {
      expect(window.location.pathname).toBe('/cautare');
    });

    expect(screen.queryByRole('link', { name: /^Admin$/i })).not.toBeInTheDocument();
    expect(screen.queryByText('Administrare Campus Sportiv')).not.toBeInTheDocument();
  });

  it('permite accesul pe /admin și afișează linkul și badge-ul Admin pentru un utilizator ADMIN', async () => {
    useBookingStore.setState({
      isAuth: true,
      user: {
        id: 1,
        nume: 'Campus',
        prenume: 'Administrator',
        email: 'admin@campusbooking.ro',
        rol: 'ADMIN',
      },
    });

    window.history.pushState({}, '', '/admin');
    render(<App />);

    expect(await screen.findByText('Administrare Campus Sportiv')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/admin');

    const adminLinks = screen.getAllByRole('link', { name: /Admin/i });
    expect(adminLinks.some((link) => link.getAttribute('href') === '/admin')).toBe(true);
    expect(services.getAdminRezervari).toHaveBeenCalled();
  });
});
