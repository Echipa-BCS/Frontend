import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminPage from '../pages/AdminPage';
import * as services from '../api/services';

vi.mock('../api/services', async () => {
  const actual = await vi.importActual<typeof import('../api/services')>('../api/services');
  return {
    ...actual,
    getAdminRezervari: vi.fn(),
    getAdminBlocaje: vi.fn(),
    getAdminEchipamente: vi.fn(),
    getTerenuri: vi.fn(),
    getComplexeSportive: vi.fn(),
    createAdminBlocaj: vi.fn(),
  };
});

describe('AdminPage rendering and interactions', () => {
  const mockTerenuri = [
    {
      id: 10,
      complexId: 1,
      complexNume: 'Complex Sportiv USV',
      nume: 'Teren Fotbal 1',
      tipSport: 'Fotbal',
      esteAcoperit: false,
      tarifOrarStandard: 120,
      durataMinimaOre: 1,
    },
  ];

  const mockRezervari = [
    {
      id: 101,
      codRezervare: 'REZ-2026-001',
      utilizatorId: 5,
      utilizatorNume: 'Alex Popescu',
      utilizatorEmail: 'alex.popescu@student.usv.ro',
      terenId: 10,
      terenNume: 'Teren Fotbal 1',
      tipSport: 'Fotbal',
      complexId: 1,
      complexNume: 'Complex Sportiv USV',
      dataStart: new Date().toISOString(),
      dataEnd: new Date(Date.now() + 3600_000).toISOString(),
      pretTotal: 72,
      discountAplicat: 48,
      stare: 'CONFIRMATA',
      echipamente: [],
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(services.getAdminRezervari).mockResolvedValue({
      items: mockRezervari,
      totalCount: 1,
      page: 1,
      pageSize: 10,
      totalPages: 1,
    });

    vi.mocked(services.getAdminBlocaje).mockResolvedValue([]);
    vi.mocked(services.getAdminEchipamente).mockResolvedValue([]);
    vi.mocked(services.getTerenuri).mockResolvedValue(mockTerenuri);
    vi.mocked(services.getComplexeSportive).mockResolvedValue([
      {
        id: 1,
        nume: 'Complex Sportiv USV',
        adresa: 'Str. Universității 13',
        oraDeschidere: '08:00:00',
        oraInchidere: '22:00:00',
      },
    ]);
  });

  it('randează cardurile sumar și filtrează rezervările după cod/email și status', async () => {
    const user = userEvent.setup();
    render(<AdminPage />);

    expect(await screen.findByText('REZ-2026-001')).toBeInTheDocument();
    expect(screen.getByText('Rezervări active azi')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText('Ex. REZ-... sau email');
    await user.type(searchInput, 'REZ-2026-001');

    const statusSelect = screen.getByDisplayValue('Toate statusurile');
    await user.selectOptions(statusSelect, 'CONFIRMATA');

    await user.click(screen.getByRole('button', { name: /Filtrează rezervările/i }));

    await waitFor(() => {
      expect(services.getAdminRezervari).toHaveBeenCalledWith(
        expect.objectContaining({
          search: 'REZ-2026-001',
          stare: 'CONFIRMATA',
          page: 1,
          pageSize: 10,
        })
      );
    });
  });

  it('trimite formularul de blocare teren și afișează mesajul de succes', async () => {
    const user = userEvent.setup();

    vi.mocked(services.createAdminBlocaj).mockResolvedValue({
      blocaj: {
        id: 77,
        terenId: 10,
        terenNume: 'Teren Fotbal 1',
        complexId: 1,
        complexNume: 'Complex Sportiv USV',
        dataStart: '2026-12-10T10:00:00.000Z',
        dataEnd: '2026-12-10T12:00:00.000Z',
        motiv: 'Mentenanță gazon',
        createdByAdminId: 1,
        createdAt: new Date().toISOString(),
      },
      cancelledReservationsCount: 0,
    });

    const { container } = render(<AdminPage />);

    await user.click(screen.getByRole('button', { name: /Terenuri & Indisponibilitate/i }));

    expect(await screen.findByText('Blochează interval orar')).toBeInTheDocument();

    const terenSelect = await screen.findByDisplayValue('Selectează terenul...');
    await user.selectOptions(terenSelect, '10');

    const dateTimeInputs = container.querySelectorAll('input[type="datetime-local"]');
    expect(dateTimeInputs.length).toBe(2);

    fireEvent.change(dateTimeInputs[0], { target: { value: '2026-12-10T10:00' } });
    fireEvent.change(dateTimeInputs[1], { target: { value: '2026-12-10T12:00' } });

    const motivInput = screen.getByPlaceholderText('Ex. Mentenanță suprafață');
    await user.type(motivInput, 'Mentenanță gazon');

    await user.click(screen.getByRole('button', { name: /Blochează intervalul/i }));

    await waitFor(() => {
      expect(services.createAdminBlocaj).toHaveBeenCalledWith(
        10,
        expect.objectContaining({
          motiv: 'Mentenanță gazon',
          forceCancelExisting: false,
        })
      );
    });

    expect(await screen.findByText(/Intervalul a fost blocat cu succes/i)).toBeInTheDocument();
  });
});
