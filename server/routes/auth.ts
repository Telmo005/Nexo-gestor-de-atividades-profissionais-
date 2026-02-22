
/**
 * Configuração da Estratégia de Autenticação (OAuth 2.0)
 * 
 * Este arquivo define a lógica para integrar o login via Google.
 */

import { OAuth2Client } from 'google-auth-library';
import express from 'express';

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const router = express.Router();

router.post('/google', async (req, res) => {
    const { token } = req.body;

    try {
        const ticket = await client.verifyIdToken({
            idToken: token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();
        if (!payload || !payload.email) {
            return res.status(401).json({ error: 'Token inválido' });
        }

        const { sub, email, name, picture } = payload;

        /*
        // Lógica de Multi-tenancy: Criar ou atualizar usuário no banco centralizado
        let user = await prisma.user.findUnique({ where: { googleId: sub } });
    
        if (!user) {
          user = await prisma.user.create({
            data: {
              googleId: sub,
              email,
              name,
              avatarUrl: picture,
              role: 'Developer' // Papel padrão inicial
            }
          });
        }
        
        // Gerar JWT para a sessão da aplicação
        const appToken = jwt.sign({ id: user.id }, process.env.JWT_SECRET);
        res.json({ token: appToken, user });
        */

        res.json({ message: 'Autenticação bem-sucedida (Simulado)' });
    } catch (error) {
        console.error('Erro na autenticação Google:', error);
        res.status(401).json({ error: 'Falha na autenticação' });
    }
});

export default router;
