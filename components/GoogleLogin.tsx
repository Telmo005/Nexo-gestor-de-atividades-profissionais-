import React from 'react';
import { LogIn } from 'lucide-react';
import { supabase } from '../supabaseClient';

const GoogleLogin: React.FC = () => {
    const handleLogin = async () => {
        try {
            const { error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: window.location.origin
                }
            });
            if (error) throw error;
        } catch (error: any) {
            console.error('Erro ao fazer login com Google:', error.message);
            alert('Erro ao iniciar login com Google: ' + error.message);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center p-8 bg-slate-900/50 border border-slate-700/50 rounded-[2.5rem] backdrop-blur-xl shadow-2xl space-y-8 max-w-md w-full mx-auto">
            <div className="bg-blue-600 p-6 rounded-3xl shadow-glow">
                <LogIn className="w-12 h-12 text-white" />
            </div>

            <div className="text-center space-y-2">
                <h2 className="text-3xl font-black text-white tracking-tight">Bem-vindo ao Nexo</h2>
                <p className="text-slate-400 font-medium">Gestão profissional para times ágeis.</p>
            </div>

            <button
                onClick={handleLogin}
                className="w-full flex items-center justify-center gap-4 bg-white hover:bg-slate-100 text-slate-900 py-4 px-6 rounded-2xl font-black text-sm transition-all shadow-lg active:scale-95 group"
            >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                        fill="#FBBC05"
                        d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z"
                    />
                    <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 12-4.53z"
                    />
                </svg>
                Entrar com Google
            </button>

            <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest text-center">
                Seguro • OAuth 2.0 • Enterprise Ready
            </p>
        </div>
    );
};

export default GoogleLogin;
