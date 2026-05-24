const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3010';

export interface InterviewStep {
  id: number;
  interviewFlowId: number;
  interviewTypeId: number;
  name: string;
  orderIndex: number;
}

export interface InterviewFlow {
  id: number;
  description: string;
  interviewSteps: InterviewStep[];
}

export interface InterviewFlowResponse {
  positionName: string;
  interviewFlow: InterviewFlow;
}

export interface CandidateCard {
  fullName: string;
  currentInterviewStep: string;
  averageScore: number;
  id: number;
  applicationId: number;
}

export interface UpdateStageResponse {
  message: string;
  data: {
    id: number;
    positionId: number;
    candidateId: number;
    applicationDate: string;
    currentInterviewStep: number;
    notes: string | null;
    interviews: unknown[];
  };
}

export const getInterviewFlow = async (positionId: number): Promise<InterviewFlowResponse> => {
  const response = await fetch(`${API_URL}/position/${positionId}/interviewflow`);
  if (!response.ok) {
    throw new Error(`Error ${response.status}: No se pudo obtener el flujo de entrevistas`);
  }
  const data = await response.json();
  return data.interviewFlow as InterviewFlowResponse;
};

export const getCandidatesByPosition = async (positionId: number): Promise<CandidateCard[]> => {
  const response = await fetch(`${API_URL}/position/${positionId}/candidates`);
  if (!response.ok) {
    throw new Error(`Error ${response.status}: No se pudieron obtener los candidatos`);
  }
  return response.json() as Promise<CandidateCard[]>;
};

export const updateCandidateStage = async (
  candidateId: number,
  applicationId: number,
  interviewStepId: number
): Promise<UpdateStageResponse> => {
  const response = await fetch(`${API_URL}/candidates/${candidateId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      applicationId: String(applicationId),
      currentInterviewStep: String(interviewStepId),
    }),
  });
  if (!response.ok) {
    throw new Error(`Error ${response.status}: No se pudo actualizar la etapa del candidato`);
  }
  return response.json() as Promise<UpdateStageResponse>;
};
