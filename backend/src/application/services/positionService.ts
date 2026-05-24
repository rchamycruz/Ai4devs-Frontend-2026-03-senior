import { PrismaClient } from '@prisma/client';
import { Position } from '../../domain/models/Position';

const prisma = new PrismaClient();

const calculateAverageScore = (interviews: any[]) => {
    if (interviews.length === 0) return 0;
    const totalScore = interviews.reduce((acc, interview) => acc + (interview.score || 0), 0);
    return totalScore / interviews.length;
};

export const getAllPositionsService = async () => {
    try {
        const positions = await prisma.position.findMany({
            select: {
                id: true,
                title: true,
                status: true,
                location: true,
                applicationDeadline: true,
            }
        });
        return positions;
    } catch (error) {
        console.error('Error retrieving positions:', error);
        throw new Error('Error retrieving positions');
    }
};

export const getPositionByIdService = async (positionId: number) => {
    try {
        const position = await prisma.position.findUnique({
            where: { id: positionId },
        });
        if (!position) throw new Error('Position not found');
        return position;
    } catch (error) {
        if (error instanceof Error && error.message === 'Position not found') throw error;
        console.error('Error retrieving position:', error);
        throw new Error('Error retrieving position');
    }
};

export const updatePositionService = async (positionId: number, data: {
    title?: string;
    status?: string;
    location?: string;
    description?: string;
    requirements?: string;
    salaryMin?: number | null;
    salaryMax?: number | null;
    applicationDeadline?: string | null;
}) => {
    try {
        const updated = await prisma.position.update({
            where: { id: positionId },
            data: {
                ...(data.title !== undefined && { title: data.title }),
                ...(data.status !== undefined && { status: data.status }),
                ...(data.location !== undefined && { location: data.location }),
                ...(data.description !== undefined && { description: data.description }),
                ...(data.requirements !== undefined && { requirements: data.requirements }),
                ...(data.salaryMin !== undefined && { salaryMin: data.salaryMin }),
                ...(data.salaryMax !== undefined && { salaryMax: data.salaryMax }),
                ...(data.applicationDeadline !== undefined && {
                    applicationDeadline: data.applicationDeadline
                        ? new Date(data.applicationDeadline)
                        : null,
                }),
            },
        });
        return updated;
    } catch (error) {
        console.error('Error updating position:', error);
        throw new Error('Error updating position');
    }
};

export const getCandidatesByPositionService = async (positionId: number) => {
    try {
        const applications = await prisma.application.findMany({
            where: { positionId },
            include: {
                candidate: true,
                interviews: true,
                interviewStep: true
            }
        });

        return applications.map(app => ({
            fullName: `${app.candidate.firstName} ${app.candidate.lastName}`,
            currentInterviewStep: app.interviewStep.name,
            averageScore: calculateAverageScore(app.interviews),
            id: app.candidate.id,
            applicationId: app.id
        }));
    } catch (error) {
        console.error('Error retrieving candidates by position:', error);
        throw new Error('Error retrieving candidates by position');
    }
};

export const getInterviewFlowByPositionService = async (positionId: number) => {
    const positionWithInterviewFlow = await prisma.position.findUnique({
        where: { id: positionId },
        include: {
            interviewFlow: {
                include: {
                    interviewSteps: true
                }
            }
        }
    });

    if (!positionWithInterviewFlow) {
        throw new Error('Position not found');
    }

    // Formatear la respuesta para incluir el nombre de la posición y el flujo de entrevistas
    return {
        positionName: positionWithInterviewFlow.title,
        interviewFlow: {
            id: positionWithInterviewFlow.interviewFlow.id,
            description: positionWithInterviewFlow.interviewFlow.description,
            interviewSteps: positionWithInterviewFlow.interviewFlow.interviewSteps.map(step => ({
                id: step.id,
                interviewFlowId: step.interviewFlowId,
                interviewTypeId: step.interviewTypeId,
                name: step.name,
                orderIndex: step.orderIndex
            }))
        }
    };
};
