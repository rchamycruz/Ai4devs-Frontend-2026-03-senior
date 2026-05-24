import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import EditPosition from './EditPosition';
import * as positionService from '../services/positionService';

jest.mock('../services/positionService');

const mockPosition = {
  id: 1,
  title: 'Senior Full-Stack Engineer',
  status: 'Open',
  location: 'Remote',
  description: 'Build great things.',
  requirements: 'React, Node',
  salaryMin: 60000,
  salaryMax: 90000,
  applicationDeadline: '2025-12-31T00:00:00.000Z',
  employmentType: null,
  benefits: null,
};

const renderWithRouter = (id = '1') =>
  render(
    <MemoryRouter initialEntries={[`/positions/${id}/edit`]}>
      <Routes>
        <Route path="/positions/:id/edit" element={<EditPosition />} />
        <Route path="/positions" element={<div>Positions list</div>} />
      </Routes>
    </MemoryRouter>
  );

describe('EditPosition', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders loading spinner then form with position data', async () => {
    (positionService.getPositionById as jest.Mock).mockResolvedValue(mockPosition);
    renderWithRouter();
    expect(screen.getByRole('status')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByDisplayValue('Senior Full-Stack Engineer')).toBeInTheDocument()
    );
    expect(screen.getByDisplayValue('Remote')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Open')).toBeInTheDocument();
  });

  it('shows validation errors when required fields are empty', async () => {
    (positionService.getPositionById as jest.Mock).mockResolvedValue(mockPosition);
    renderWithRouter();
    await waitFor(() => screen.getByDisplayValue('Senior Full-Stack Engineer'));

    fireEvent.change(screen.getByLabelText(/Título/i), { target: { name: 'title', value: '' } });
    fireEvent.submit(screen.getByRole('button', { name: /Guardar cambios/i }).closest('form')!);

    await waitFor(() =>
      expect(screen.getByText('El título es obligatorio.')).toBeInTheDocument()
    );
  });

  it('calls updatePosition and navigates on successful save', async () => {
    (positionService.getPositionById as jest.Mock).mockResolvedValue(mockPosition);
    (positionService.updatePosition as jest.Mock).mockResolvedValue(mockPosition);
    renderWithRouter();
    await waitFor(() => screen.getByDisplayValue('Senior Full-Stack Engineer'));

    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    await waitFor(() =>
      expect(positionService.updatePosition).toHaveBeenCalledWith(1, expect.objectContaining({
        title: 'Senior Full-Stack Engineer',
        status: 'Open',
      }))
    );
    await waitFor(() =>
      expect(screen.getByText('Posición actualizada correctamente.')).toBeInTheDocument()
    );
  });

  it('shows error alert when API load fails', async () => {
    (positionService.getPositionById as jest.Mock).mockRejectedValue(new Error('Error 404: No se pudo obtener la posición'));
    renderWithRouter();
    await waitFor(() =>
      expect(screen.getByText(/Error 404/i)).toBeInTheDocument()
    );
  });

  it('navigates to /positions when Cancel is clicked', async () => {
    (positionService.getPositionById as jest.Mock).mockResolvedValue(mockPosition);
    renderWithRouter();
    await waitFor(() => screen.getByDisplayValue('Senior Full-Stack Engineer'));
    fireEvent.click(screen.getByRole('button', { name: /Cancelar/i }));
    await waitFor(() => expect(screen.getByText('Positions list')).toBeInTheDocument());
  });
});
