import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Positions from './Positions';
import * as positionService from '../services/positionService';

jest.mock('../services/positionService');

const mockGetAllPositions = positionService.getAllPositions as jest.Mock;

const mockPositions = [
  { id: 1, title: 'Senior Backend Engineer', status: 'Open', location: 'Remote', applicationDeadline: '2024-12-31' },
  { id: 2, title: 'Junior Android Engineer', status: 'Closed', location: 'Madrid', applicationDeadline: '2024-11-15' },
  { id: 3, title: 'Product Manager', status: 'Draft', location: 'Barcelona', applicationDeadline: null },
];

const renderWithRouter = () =>
  render(
    <MemoryRouter initialEntries={['/positions']}>
      <Routes>
        <Route path="/positions" element={<Positions />} />
        <Route path="/positions/:id" element={<div>Kanban posición</div>} />
      </Routes>
    </MemoryRouter>
  );

describe('Positions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAllPositions.mockResolvedValue(mockPositions);
  });

  it('muestra spinner mientras carga', () => {
    mockGetAllPositions.mockReturnValue(new Promise(() => {}));
    renderWithRouter();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('renderiza las tarjetas de posición al cargar', async () => {
    renderWithRouter();
    await waitFor(() => {
      expect(screen.getByText('Senior Backend Engineer')).toBeInTheDocument();
      expect(screen.getByText('Junior Android Engineer')).toBeInTheDocument();
      expect(screen.getByText('Product Manager')).toBeInTheDocument();
    });
  });

  it('navega a /positions/:id al hacer clic en "Ver proceso"', async () => {
    renderWithRouter();
    await waitFor(() => {
      expect(screen.getByText('Senior Backend Engineer')).toBeInTheDocument();
    });

    const verProcesoButtons = screen.getAllByText('Ver proceso');
    fireEvent.click(verProcesoButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('Kanban posición')).toBeInTheDocument();
    });
  });

  it('muestra mensaje de error cuando la API falla', async () => {
    mockGetAllPositions.mockRejectedValue(new Error('Error 500: Server error'));
    renderWithRouter();
    await waitFor(() => {
      expect(screen.getByText(/Error al cargar posiciones/)).toBeInTheDocument();
    });
  });

  it('filtra posiciones por título', async () => {
    renderWithRouter();
    await waitFor(() => {
      expect(screen.getByText('Senior Backend Engineer')).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText('Buscar por título');
    fireEvent.change(input, { target: { value: 'Android' } });

    await waitFor(() => {
      expect(screen.queryByText('Senior Backend Engineer')).not.toBeInTheDocument();
      expect(screen.getByText('Junior Android Engineer')).toBeInTheDocument();
    });
  });
});
