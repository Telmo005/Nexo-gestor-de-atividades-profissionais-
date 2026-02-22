
import express from 'express';

const router = express.Router();

// GET /api/users/search?q=... - Search users by name or email
router.get('/search', async (req, res) => {
    const { q } = req.query;

    if (!q || typeof q !== 'string') {
        return res.status(400).json({ error: 'Termo de busca é obrigatório' });
    }

    try {
        /*
        const users = await prisma.user.findMany({
          where: {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } }
            ]
          },
          select: { id: true, name: true, email: true, role: true, avatarUrl: true },
          limit: 10
        });
        */
        res.json([]); // Placeholder for found users
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar usuários' });
    }
});

// GET /api/users/profile - Get current user profile
router.get('/profile', async (req, res) => {
    try {
        // res.json(req.user);
        res.json({});
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar perfil' });
    }
});

export default router;
