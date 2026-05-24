import { getCandidatesByPosition, getInterviewFlowByPosition, getAllPositions, getPositionById, updatePosition } from '../presentation/controllers/positionController';


const router = require('express').Router();

router.get('/', getAllPositions);
router.get('/:id', getPositionById);
router.put('/:id', updatePosition);
router.get('/:id/candidates', getCandidatesByPosition);
router.get('/:id/interviewflow', getInterviewFlowByPosition);

export default router;
