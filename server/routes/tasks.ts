
import express from 'express';
import { TaskStatus, EstimateUnit } from '../../types';

const router = express.Router();

// Helper to normalize estimates
const normalizeEstimate = (value: number, unit: EstimateUnit): number => {
    switch (unit) {
        case EstimateUnit.HOURS: return value;
        case EstimateUnit.DAYS: return value * 8; // Assuming 8h work day
        case EstimateUnit.STORY_POINTS: return value * 4; // Arbitrary conversion for SP to hours (e.g. 1 SP = 4h)
        default: return value;
    }
};

// GET /api/tasks - List tasks for the authenticated user
router.get('/', async (req, res) => {
    try {
        const userId = req.user.id; // From auth middleware
        // const tasks = await prisma.task.findMany({ where: { OR: [{ ownerId: userId }, { assigneeId: userId }] } });
        res.json([]); // Placeholder
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar tarefas' });
    }
});

// POST /api/tasks - Create a new task (PBI/User Story)
router.post('/', async (req, res) => {
    const { title, description, status, priority, type, estimate, projectId, assigneeId } = req.body;

    if (!title || !status) {
        return res.status(400).json({ error: 'Título e Status são obrigatórios' });
    }

    const normalizedValue = estimate ? normalizeEstimate(estimate.value, estimate.unit) : 0;

    try {
        /*
        const task = await prisma.task.create({
          data: {
            title,
            description,
            status,
            priority,
            type,
            projectId,
            ownerId: req.user.id, // Current user is the creator (Owner)
            assigneeId: assigneeId || req.user.id,
            estimateValue: estimate?.value,
            estimateUnit: estimate?.unit,
            estimateNormalized: normalizedValue,
          }
        });
        */
        res.status(201).json({ message: 'Tarefa criada com sucesso' });
    } catch (error) {
        res.status(500).json({ error: 'Erro ao criar tarefa' });
    }
});

// PATCH /api/tasks/:id/delegate - Delegate a task to another user
router.patch('/:id/delegate', async (req, res) => {
    const { id } = req.params;
    const { assigneeId } = req.body;

    try {
        /*
        const task = await prisma.task.update({
          where: { id },
          data: { assigneeId }
        });
        // Add logic to trigger notification
        // await sendNotification(assigneeId, `Você recebeu uma nova tarefa: ${task.title}`);
        */
        res.json({ message: 'Tarefa delegada com sucesso' });
    } catch (error) {
        res.status(500).json({ error: 'Erro ao delegar tarefa' });
    }
});

export default router;
