import { getCandidatesByPositionService, getAllPositionsService, getPositionByIdService, updatePositionService } from './positionService';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

jest.mock('@prisma/client', () => {
  const mockPrisma = {
    application: {
      findMany: jest.fn(),
    },
    position: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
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

describe('getPositionByIdService', () => {
  it('should return a position by ID', async () => {
    const mockPosition = { id: 1, title: 'Senior Engineer', status: 'Open', location: 'Remote' };
    jest.spyOn(prisma.position, 'findUnique').mockResolvedValue(mockPosition as any);
    const result = await getPositionByIdService(1);
    expect(result).toMatchObject({ id: 1, title: 'Senior Engineer' });
  });

  it('should throw "Position not found" when no record exists', async () => {
    jest.spyOn(prisma.position, 'findUnique').mockResolvedValue(null);
    await expect(getPositionByIdService(999)).rejects.toThrow('Position not found');
  });
});

describe('updatePositionService', () => {
  it('should update and return the updated position', async () => {
    const updated = { id: 1, title: 'Updated Title', status: 'Closed', location: 'Madrid' };
    jest.spyOn(prisma.position, 'update').mockResolvedValue(updated as any);
    const result = await updatePositionService(1, { title: 'Updated Title', status: 'Closed' });
    expect(result).toMatchObject({ id: 1, title: 'Updated Title' });
  });

  it('should throw when DB update fails', async () => {
    jest.spyOn(prisma.position, 'update').mockRejectedValue(new Error('DB error'));
    await expect(updatePositionService(1, { title: 'X' })).rejects.toThrow('Error updating position');
  });
});

