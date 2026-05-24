import React, { useState, useEffect } from 'react';
import {
  Container,
  Form,
  Button,
  Alert,
  Spinner,
  Row,
  Col,
  Card,
} from 'react-bootstrap';
import { ArrowLeft } from 'react-bootstrap-icons';
import { useNavigate, useParams } from 'react-router-dom';
import { getPositionById, updatePosition, PositionDetail } from '../services/positionService';

const STATUS_OPTIONS = ['Open', 'Closed', 'Draft', 'Filled'];

const EditPosition: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const positionId = parseInt(id || '0', 10);

  const [form, setForm] = useState<Partial<PositionDetail>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!positionId || isNaN(positionId)) {
      setError('ID de posición inválido.');
      setLoading(false);
      return;
    }
    getPositionById(positionId)
      .then((data) => setForm(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [positionId]);

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!form.title?.trim()) errors.title = 'El título es obligatorio.';
    if (!form.status) errors.status = 'El estado es obligatorio.';
    if (!form.location?.trim()) errors.location = 'La ubicación es obligatoria.';
    if (form.salaryMin !== undefined && form.salaryMax !== undefined
      && form.salaryMin !== null && form.salaryMax !== null
      && Number(form.salaryMin) > Number(form.salaryMax)) {
      errors.salaryMax = 'El salario máximo debe ser mayor que el mínimo.';
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value === '' ? null : value }));
    if (validationErrors[name]) {
      setValidationErrors((prev) => { const n = { ...prev }; delete n[name]; return n; });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      await updatePosition(positionId, {
        title: form.title,
        status: form.status,
        location: form.location,
        description: form.description ?? undefined,
        requirements: form.requirements ?? undefined,
        salaryMin: form.salaryMin !== null ? Number(form.salaryMin) : null,
        salaryMax: form.salaryMax !== null ? Number(form.salaryMax) : null,
        applicationDeadline: form.applicationDeadline ?? null,
      });
      setSuccessMsg('Posición actualizada correctamente.');
      setTimeout(() => navigate('/positions'), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar los cambios.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Container className="mt-5 text-center">
        <Spinner animation="border" role="status" />
        <p className="mt-2">Cargando posición...</p>
      </Container>
    );
  }

  if (error && !form.title) {
    return (
      <Container className="mt-5">
        <Button variant="link" className="p-0 mb-3 text-dark" onClick={() => navigate('/positions')}>
          <ArrowLeft className="me-1" /> Volver a posiciones
        </Button>
        <Alert variant="danger">{error}</Alert>
      </Container>
    );
  }

  return (
    <Container className="mt-4" style={{ maxWidth: 720 }}>
      <div className="d-flex align-items-center mb-4">
        <Button
          variant="link"
          className="p-0 me-3 text-dark"
          onClick={() => navigate('/positions')}
          aria-label="Volver al listado de posiciones"
        >
          <ArrowLeft size={24} />
        </Button>
        <h2 className="mb-0">Editar posición</h2>
      </div>

      {error && <Alert variant="danger" className="mb-3">{error}</Alert>}
      {successMsg && <Alert variant="success" className="mb-3">{successMsg}</Alert>}

      <Card className="shadow-sm">
        <Card.Body className="p-4">
          <Form onSubmit={handleSubmit} noValidate>
            <Row className="mb-3">
              <Col md={8}>
                <Form.Group controlId="title">
                  <Form.Label>Título <span className="text-danger">*</span></Form.Label>
                  <Form.Control
                    type="text"
                    name="title"
                    value={form.title ?? ''}
                    onChange={handleChange}
                    isInvalid={!!validationErrors.title}
                  />
                  <Form.Control.Feedback type="invalid">{validationErrors.title}</Form.Control.Feedback>
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group controlId="status">
                  <Form.Label>Estado <span className="text-danger">*</span></Form.Label>
                  <Form.Select
                    name="status"
                    value={form.status ?? ''}
                    onChange={handleChange}
                    isInvalid={!!validationErrors.status}
                  >
                    <option value="">Seleccionar...</option>
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </Form.Select>
                  <Form.Control.Feedback type="invalid">{validationErrors.status}</Form.Control.Feedback>
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3" controlId="location">
              <Form.Label>Ubicación <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="text"
                name="location"
                value={form.location ?? ''}
                onChange={handleChange}
                isInvalid={!!validationErrors.location}
              />
              <Form.Control.Feedback type="invalid">{validationErrors.location}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="mb-3" controlId="description">
              <Form.Label>Descripción</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                name="description"
                value={form.description ?? ''}
                onChange={handleChange}
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="requirements">
              <Form.Label>Requisitos</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                name="requirements"
                value={form.requirements ?? ''}
                onChange={handleChange}
              />
            </Form.Group>

            <Row className="mb-3">
              <Col md={6}>
                <Form.Group controlId="salaryMin">
                  <Form.Label>Salario mínimo</Form.Label>
                  <Form.Control
                    type="number"
                    name="salaryMin"
                    value={form.salaryMin ?? ''}
                    onChange={handleChange}
                    min={0}
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group controlId="salaryMax">
                  <Form.Label>Salario máximo</Form.Label>
                  <Form.Control
                    type="number"
                    name="salaryMax"
                    value={form.salaryMax ?? ''}
                    onChange={handleChange}
                    isInvalid={!!validationErrors.salaryMax}
                    min={0}
                  />
                  <Form.Control.Feedback type="invalid">{validationErrors.salaryMax}</Form.Control.Feedback>
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-4" controlId="applicationDeadline">
              <Form.Label>Fecha límite de aplicación</Form.Label>
              <Form.Control
                type="date"
                name="applicationDeadline"
                value={form.applicationDeadline
                  ? form.applicationDeadline.split('T')[0]
                  : ''}
                onChange={handleChange}
              />
            </Form.Group>

            <div className="d-flex gap-2">
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? <><Spinner animation="border" size="sm" className="me-2" />Guardando...</> : 'Guardar cambios'}
              </Button>
              <Button
                variant="outline-secondary"
                onClick={() => navigate('/positions')}
                disabled={saving}
              >
                Cancelar
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default EditPosition;
