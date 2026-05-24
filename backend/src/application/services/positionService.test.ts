import { getCandidatesByPositionService, getAllPositionsService } from './positionService';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

jest.mock('@prisma/client', () => {
  const mockPrisma = {
    application: {
      findMany: jest.fn(),
    },
    position: {
      findMany: jest.fn(),
    },
  };
  return { PrismaClient: jest.fn(() => mockPrisma) };
});

describe('getCandidatesByPositionService', () => {
  it('should return candidates with their average scores', async () => {
    const mockApplications = [
      {
        id: 1,
        positionId: 1,
        candidateId: 1,
        applicationDate: new Date(),
        currentInterviewStep: 1,
        notes: null,
        candidate: { id: 1, firstName: 'John', lastName: 'Doe' },
        interviewStep: { name: 'Technical Interview' },
        interviews: [{ score: 5 }, { score: 3 }],
      },
    ];

    jest.spyOn(prisma.application, 'findMany').mockResolvedValue(mockApplications as any);

    const result = await getCandidatesByPositionService(1);
    expect(result).toEqual([
      {
        fullName: 'John Doe',
        currentInterviewStep: 'Technical Interview',
        averageScore: 4,
        id: 1,
        applicationId: 1,
      },
    ]);
  });
});

describe('getAllPositionsService', () => {
  it('should return all positions', async () => {
    const mockPositions = [
      { id: 1, title: 'Senior Backend Engineer', status: 'Open', location: 'Remote', applicationDeadline: new Date('2024-12-31') },
      { id: 2, title: 'Junior Android Engineer', status: 'Closed', location: 'Madrid', applicationDeadline: new Date('2024-11-15') },
    ];

    jest.spyOn(prisma.position, 'findMany').mockResolvedValue(mockPositions as any);

    const result = await getAllPositionsService();
    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({ id: 1, title: 'Senior Backend Engineer' });
    expect(result[1]).toMatchObject({ id: 2, title: 'Junior Android Engineer' });
  });

  it('should return empty array when no positions exist', async () => {
    jest.spyOn(prisma.position, 'findMany').mockResolvedValue([]);
    const result = await getAllPositionsService();
    expect(result).toEqual([]);
  });

  it('should throw when DB fails', async () => {
    jest.spyOn(prisma.position, 'findMany').mockRejectedValue(new Error('DB error'));
    await expect(getAllPositionsService()).rejects.toThrow('Error retrieving positions');
  });
});

