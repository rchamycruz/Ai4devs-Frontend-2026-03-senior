import { getInterviewFlow, getCandidatesByPosition, updateCandidateStage, getAllPositions } from './positionService';

const mockPositionsList = [
  { id: 1, title: 'Senior Backend Engineer', status: 'Open', location: 'Remote', applicationDeadline: '2024-12-31' },
  { id: 2, title: 'Junior Android Engineer', status: 'Closed', location: 'Madrid', applicationDeadline: '2024-11-15' },
];

const mockInterviewFlowResponse = {
  interviewFlow: {
    positionName: 'Senior Backend Engineer',
    interviewFlow: {
      id: 1,
      description: 'Standard process',
      interviewSteps: [
        { id: 1, interviewFlowId: 1, interviewTypeId: 1, name: 'Initial Screening', orderIndex: 1 },
        { id: 2, interviewFlowId: 1, interviewTypeId: 2, name: 'Technical Interview', orderIndex: 2 },
      ],
    },
  },
};

const mockCandidates = [
  { fullName: 'Jane Smith', currentInterviewStep: 'Technical Interview', averageScore: 4, id: 1, applicationId: 10 },
  { fullName: 'Carlos García', currentInterviewStep: 'Initial Screening', averageScore: 0, id: 2, applicationId: 11 },
];

describe('positionService', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('getInterviewFlow retorna datos correctamente cuando la API responde 200', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue(mockInterviewFlowResponse),
    });

    const result = await getInterviewFlow(1);

    expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/position/1/interviewflow'));
    expect(result.positionName).toBe('Senior Backend Engineer');
    expect(result.interviewFlow.interviewSteps).toHaveLength(2);
  });

  it('getCandidatesByPosition retorna array de candidatos correctamente', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue(mockCandidates),
    });

    const result = await getCandidatesByPosition(1);

    expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/position/1/candidates'));
    expect(result).toHaveLength(2);
    expect(result[0].fullName).toBe('Jane Smith');
  });

  it('updateCandidateStage llama a la URL correcta con el body esperado', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ message: 'Candidate stage updated successfully' }),
    });

    const result = await updateCandidateStage(1, 10, 2);

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/candidates/1'),
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ applicationId: '10', currentInterviewStep: '2' }),
      })
    );
    expect(result.message).toBe('Candidate stage updated successfully');
  });

  it('getInterviewFlow lanza error cuando la API responde con status no OK (404)', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 404,
    });

    await expect(getInterviewFlow(999)).rejects.toThrow('Error 404');
  });

  it('getCandidatesByPosition lanza error cuando hay error de red', async () => {
    (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

    await expect(getCandidatesByPosition(1)).rejects.toThrow('Network error');
  });

  it('getAllPositions retorna lista de posiciones correctamente', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue(mockPositionsList),
    });

    const result = await getAllPositions();

    expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/position/'));
    expect(result).toHaveLength(2);
    expect(result[0].id).toBe(1);
    expect(result[0].title).toBe('Senior Backend Engineer');
  });

  it('getAllPositions lanza error cuando la API responde con status no OK', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 500,
    });

    await expect(getAllPositions()).rejects.toThrow('Error 500');
  });
});
