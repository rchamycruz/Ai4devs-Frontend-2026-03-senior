import React, { useEffect, useState } from 'react';
import { Card, Container, Row, Col, Form, Button, Spinner, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { getAllPositions, PositionSummary } from '../services/positionService';

const statusMap: Record<string, { label: string; badge: string }> = {
    Open:   { label: 'Abierto',    badge: 'bg-warning'   },
    Closed: { label: 'Cerrado',    badge: 'bg-danger'    },
    Draft:  { label: 'Borrador',   badge: 'bg-secondary' },
    Filled: { label: 'Contratado', badge: 'bg-success'   },
};

const Positions: React.FC = () => {
    const navigate = useNavigate();
    const [positions, setPositions] = useState<PositionSummary[]>([]);
    const [filtered, setFiltered] = useState<PositionSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [titleFilter, setTitleFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');

    useEffect(() => {
        getAllPositions()
            .then(data => {
                setPositions(data);
                setFiltered(data);
            })
            .catch(err => setError(err.message))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        let result = positions;
        if (titleFilter) {
            result = result.filter(p => p.title.toLowerCase().includes(titleFilter.toLowerCase()));
        }
        if (statusFilter) {
            result = result.filter(p => p.status === statusFilter);
        }
        setFiltered(result);
    }, [titleFilter, statusFilter, positions]);

    if (loading) {
        return (
            <Container className="mt-5 text-center">
                <Spinner animation="border" role="status" />
                <p className="mt-2">Cargando posiciones...</p>
            </Container>
        );
    }

    if (error) {
        return (
            <Container className="mt-5">
                <Alert variant="danger">Error al cargar posiciones: {error}</Alert>
            </Container>
        );
    }

    return (
        <Container className="mt-5">
            <h2 className="text-center mb-4">Posiciones</h2>
            <Row className="mb-4">
                <Col md={6}>
                    <Form.Control
                        type="text"
                        placeholder="Buscar por título"
                        value={titleFilter}
                        onChange={e => setTitleFilter(e.target.value)}
                    />
                </Col>
                <Col md={6}>
                    <Form.Control
                        as="select"
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value)}
                    >
                        <option value="">Estado (todos)</option>
                        <option value="Open">Abierto</option>
                        <option value="Filled">Contratado</option>
                        <option value="Closed">Cerrado</option>
                        <option value="Draft">Borrador</option>
                    </Form.Control>
                </Col>
            </Row>
            {filtered.length === 0 ? (
                <Alert variant="info">No se encontraron posiciones.</Alert>
            ) : (
                <Row>
                    {filtered.map(position => {
                        const statusInfo = statusMap[position.status] ?? { label: position.status, badge: 'bg-secondary' };
                        return (
                            <Col md={4} key={position.id} className="mb-4">
                                <Card className="shadow-sm">
                                    <Card.Body>
                                        <Card.Title>{position.title}</Card.Title>
                                        <Card.Text>
                                            <strong>Ubicación:</strong> {position.location}<br />
                                            <strong>Deadline:</strong> {position.applicationDeadline
                                                ? new Date(position.applicationDeadline).toLocaleDateString()
                                                : 'N/A'}
                                        </Card.Text>
                                        <span className={`badge ${statusInfo.badge} text-white`}>
                                            {statusInfo.label}
                                        </span>
                                        <div className="d-flex justify-content-between mt-3">
                                            <Button
                                                variant="primary"
                                                onClick={() => navigate(`/positions/${position.id}`)}
                                            >
                                                Ver proceso
                                            </Button>
                                            <Button
                                                variant="secondary"
                                                onClick={() => alert(`Editar posición: ${position.title} (ID: ${position.id})`)}
                                            >
                                                Editar
                                            </Button>
                                        </div>
                                    </Card.Body>
                                </Card>
                            </Col>
                        );
                    })}
                </Row>
            )}
        </Container>
    );
};

export default Positions;