import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import PositionKanban from './PositionKanban';
import * as positionService from '../services/positionService';

jest.mock('../services/positionService');

const mockGetInterviewFlow = positionService.getInterviewFlow as jest.Mock;
const mockGetCandidatesByPosition = positionService.getCandidatesByPosition as jest.Mock;
const mockUpdateCandidateStage = positionService.updateCandidateStage as jest.Mock;

const mockFlowData = {
  positionName: 'Senior Backend Engineer',
  interviewFlow: {
    id: 1,
    description: 'Standard process',
    interviewSteps: [
      { id: 1, interviewFlowId: 1, interviewTypeId: 1, name: 'Initial Screening', orderIndex: 1 },
      { id: 2, interviewFlowId: 1, interviewTypeId: 2, name: 'Technical Interview', orderIndex: 2 },
      { id: 3, interviewFlowId: 1, interviewTypeId: 3, name: 'Manager Interview', orderIndex: 3 },
    ],
  },
};

const mockCandidates = [
  { fullName: 'Jane Smith', currentInterviewStep: 'Technical Interview', averageScore: 4, id: 1, applicationId: 10 },
  { fullName: 'Carlos García', currentInterviewStep: 'Initial Screening', averageScore: 0, id: 2, applicationId: 11 },
];

const renderWithRouter = (positionId = '1') =>
  render(
    <MemoryRouter initialEntries={[`/positions/${positionId}`]}>
      <Routes>
        <Route path="/positions/:id" element={<PositionKanban />} />
        <Route path="/positions" element={<div>Listado de posiciones</div>} />
      </Routes>
    </MemoryRouter>
  );

describe('PositionKanban', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetInterviewFlow.mockResolvedValue(mockFlowData);
    mockGetCandidatesByPosition.mockResolvedValue(mockCandidates);
    mockUpdateCandidateStage.mockResolvedValue({ message: 'Candidate stage updated successfully' });
  });

  it('renderiza el título de la posición correctamente', async () => {
    renderWithRouter();
    await waitFor(() => {
      expect(screen.getByText('Senior Backend Engineer')).toBeInTheDocument();
    });
  });

  it('muestra una columna por cada interviewStep', async () => {
    renderWithRouter();
    await waitFor(() => {
      expect(screen.getByText('Initial Screening')).toBeInTheDocument();
      expect(screen.getByText('Technical Interview')).toBeInTheDocument();
      expect(screen.getByText('Manager Interview')).toBeInTheDocument();
    });
  });

  it('ubica cada candidato en la columna correcta', async () => {
    renderWithRouter();
    await waitFor(() => {
      expect(screen.getByText('Jane Smith')).toBeInTheDocument();
      expect(screen.getByText('Carlos García')).toBeInTheDocument();
    });
    // Carlos debería aparecer antes de Jane (columna Initial Screening es la primera)
    const cards = screen.getAllByText(/García|Smith/);
    expect(cards[0]).toHaveTextContent('Carlos García');
    expect(cards[1]).toHaveTextContent('Jane Smith');
  });

  it('muestra mensaje de error cuando la API falla', async () => {
    mockGetInterviewFlow.mockRejectedValue(new Error('Error 500: Server error'));
    renderWithRouter();
    await waitFor(() => {
      expect(screen.getByText(/Error 500/)).toBeInTheDocument();
    });
  });

  it('muestra "Sin candidatos" en la columna que no tiene candidatos', async () => {
    renderWithRouter();
    await waitFor(() => {
      const emptyMessages = screen.getAllByText('Sin candidatos');
      expect(emptyMessages.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('muestra mensaje informativo cuando el proceso no tiene etapas configuradas', async () => {
    mockGetInterviewFlow.mockResolvedValue({
      positionName: 'Posición sin etapas',
      interviewFlow: { id: 99, description: 'empty', interviewSteps: [] },
    });
    mockGetCandidatesByPosition.mockResolvedValue([]);
    renderWithRouter();
    await waitFor(() => {
      expect(screen.getByText(/Este proceso aún no tiene etapas configuradas/)).toBeInTheDocument();
    });
  });

  it('muestra banner cuando hay etapas pero ningún candidato en el proceso', async () => {
    mockGetCandidatesByPosition.mockResolvedValue([]);
    renderWithRouter();
    await waitFor(() => {
      expect(screen.getByText(/No hay candidatos en este proceso actualmente/)).toBeInTheDocument();
    });
  });
});
