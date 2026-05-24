import React, { useState, useEffect, useCallback } from 'react';
import { Container, Row, Col, Card, Button, Alert, Spinner, Badge } from 'react-bootstrap';
import { ArrowLeft } from 'react-bootstrap-icons';
import { useNavigate, useParams } from 'react-router-dom';
import {
  getInterviewFlow,
  getCandidatesByPosition,
  updateCandidateStage,
  InterviewStep,
  CandidateCard,
} from '../services/positionService';

interface KanbanColumn {
  step: InterviewStep;
  candidates: CandidateCard[];
}

const PositionKanban: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const positionId = parseInt(id || '0', 10);

  const [positionName, setPositionName] = useState<string>('');
  const [columns, setColumns] = useState<KanbanColumn[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [dragCandidateId, setDragCandidateId] = useState<number | null>(null);
  const [moveError, setMoveError] = useState<string>('');

  const loadData = useCallback(async () => {
    if (!positionId || isNaN(positionId)) {
      setError('ID de posición inválido.');
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError('');
      const [flowData, candidates] = await Promise.all([
        getInterviewFlow(positionId),
        getCandidatesByPosition(positionId),
      ]);

      setPositionName(flowData.positionName);

      const sorted = [...flowData.interviewFlow.interviewSteps].sort(
        (a, b) => a.orderIndex - b.orderIndex
      );

      const builtColumns: KanbanColumn[] = sorted.map((step) => ({
        step,
        candidates: candidates.filter((c) => c.currentInterviewStep === step.name),
      }));

      setColumns(builtColumns);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar los datos de la posición.');
    } finally {
      setLoading(false);
    }
  }, [positionId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDragStart = (candidateId: number) => {
    setDragCandidateId(candidateId);
    setMoveError('');
  };

  const handleDragOver = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent<HTMLElement>, targetStep: InterviewStep) => {
    e.preventDefault();
    if (dragCandidateId === null) return;

    const sourceColumn = columns.find((col) =>
      col.candidates.some((c) => c.id === dragCandidateId)
    );
    const candidate = sourceColumn?.candidates.find((c) => c.id === dragCandidateId);

    if (!candidate || !sourceColumn || sourceColumn.step.id === targetStep.id) {
      setDragCandidateId(null);
      return;
    }

    // Actualización optimista: mover la tarjeta en el estado local
    const prevColumns = columns;
    setColumns((prev) =>
      prev.map((col) => {
        if (col.step.id === sourceColumn.step.id) {
          return { ...col, candidates: col.candidates.filter((c) => c.id !== candidate.id) };
        }
        if (col.step.id === targetStep.id) {
          return {
            ...col,
            candidates: [
              ...col.candidates,
              { ...candidate, currentInterviewStep: targetStep.name },
            ],
          };
        }
        return col;
      })
    );

    setDragCandidateId(null);

    try {
      await updateCandidateStage(candidate.id, candidate.applicationId, targetStep.id);
    } catch {
      // Revertir al estado previo si la API falla
      setColumns(prevColumns);
      setMoveError('No se pudo actualizar la etapa del candidato. Inténtalo de nuevo.');
    }
  };

  const renderScore = (score: number) => {
    if (score === 0) return <span className="text-muted small">Sin puntuación</span>;
    return (
      <span className="small">
        ⭐ {score.toFixed(1)}
      </span>
    );
  };

  if (loading) {
    return (
      <Container className="mt-5 text-center">
        <Spinner animation="border" role="status" />
        <p className="mt-2">Cargando posición...</p>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="mt-5">
        <Button variant="link" className="p-0 mb-3" onClick={() => navigate('/positions')}>
          <ArrowLeft className="me-1" /> Volver a posiciones
        </Button>
        <Alert variant="danger">{error}</Alert>
      </Container>
    );
  }

  if (columns.length === 0) {
    return (
      <Container className="mt-5">
        <Button variant="link" className="p-0 mb-3 text-dark" onClick={() => navigate('/positions')}>
          <ArrowLeft className="me-1" /> Volver a posiciones
        </Button>
        <h2 className="mb-4">{positionName}</h2>
        <Alert variant="info">
          Este proceso aún no tiene etapas configuradas. Contacta con un administrador para
          configurar el flujo de entrevistas.
        </Alert>
      </Container>
    );
  }

  const totalCandidates = columns.reduce((sum, col) => sum + col.candidates.length, 0);

  return (
    <Container fluid className="mt-4 px-4">
      {/* Cabecera */}
      <div className="d-flex align-items-center mb-4">
        <Button
          variant="link"
          className="p-0 me-3 text-dark"
          onClick={() => navigate('/positions')}
          aria-label="Volver al listado de posiciones"
        >
          <ArrowLeft size={24} />
        </Button>
        <h2 className="mb-0">{positionName}</h2>
      </div>

      {moveError && (
        <Alert variant="warning" dismissible onClose={() => setMoveError('')} className="mb-3">
          {moveError}
        </Alert>
      )}

      {totalCandidates === 0 && (
        <Alert variant="secondary" className="mb-3">
          No hay candidatos en este proceso actualmente.
        </Alert>
      )}

      {/* Tablero Kanban */}
      <Row className="flex-nowrap overflow-auto pb-3 align-items-start">
        {columns.map((col) => (
          <Col
            key={col.step.id}
            xs={12}
            md="auto"
            style={{ minWidth: 260, maxWidth: 300 }}
            className="mb-3"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, col.step)}
          >
            {/* Encabezado de columna */}
            <div className="bg-light rounded p-2 mb-2 d-flex justify-content-between align-items-center">
              <strong className="small text-truncate">{col.step.name}</strong>
              <Badge bg="secondary" pill>
                {col.candidates.length}
              </Badge>
            </div>

            {/* Tarjetas de candidatos */}
            <div style={{ minHeight: 80 }}>
              {col.candidates.length === 0 ? (
                <div
                  className="text-muted text-center small border rounded p-3"
                  style={{ borderStyle: 'dashed' }}
                >
                  Sin candidatos
                </div>
              ) : (
                col.candidates.map((candidate) => (
                  <Card
                    key={candidate.id}
                    className="mb-2 shadow-sm"
                    style={{
                      cursor: 'grab',
                      opacity: dragCandidateId === candidate.id ? 0.5 : 1,
                      transition: 'opacity 0.2s',
                    }}
                    draggable
                    onDragStart={() => handleDragStart(candidate.id)}
                  >
                    <Card.Body className="py-2 px-3">
                      <div className="fw-semibold small text-truncate">{candidate.fullName}</div>
                      <div className="mt-1">{renderScore(candidate.averageScore)}</div>
                    </Card.Body>
                  </Card>
                ))
              )}
            </div>
          </Col>
        ))}
      </Row>
    </Container>
  );
};

export default PositionKanban;
