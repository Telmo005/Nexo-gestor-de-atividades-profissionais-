import React, { useState, useEffect } from 'react';
import { Search, User as UserIcon, Check, X, Plus } from 'lucide-react';
import { User, UserRole } from '../types';
import { supabaseDB as db } from '../supabaseDB';

interface UserSearchProps {
    label: string;
    selectedUserId?: string;
    onSelect: (user: User) => void;
    placeholder?: string;
}

const UserSearch: React.FC<UserSearchProps> = ({ label, selectedUserId, onSelect, placeholder }) => {
    const [query, setQuery] = useState('');
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [results, setResults] = useState<User[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const users = await db.getAllUsers();
                setAllUsers(users);

                if (selectedUserId) {
                    const found = users.find(u => u.id === selectedUserId);
                    if (found) setSelectedUser(found);
                }
            } catch (err) {
                console.error('Error fetching users for Search:', err);
            }
        };
        fetchUsers();
    }, [selectedUserId]);

    useEffect(() => {
        if (query.length > 0) {
            setIsSearching(true);
            const filtered = allUsers.filter(u =>
                u.name.toLowerCase().includes(query.toLowerCase()) ||
                u.email.toLowerCase().includes(query.toLowerCase())
            );
            setResults(filtered);
            setIsSearching(false);
        } else {
            setResults([]);
        }
    }, [query, allUsers]);

    return (
        <div className="space-y-2 relative">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">
                {label}
            </label>

            {selectedUser ? (
                <div className="flex items-center justify-between p-3 bg-blue-600/10 border border-blue-500/30 rounded-xl group transition-all">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-black text-xs">
                            {selectedUser.name[0]}
                        </div>
                        <div>
                            <p className="text-sm font-black text-white">{selectedUser.name}</p>
                            <p className="text-[10px] text-slate-400 font-bold">{selectedUser.role} • {selectedUser.email}</p>
                        </div>
                    </div>
                    <button
                        onClick={() => { setSelectedUser(null); setQuery(''); }}
                        className="text-[10px] font-black text-blue-400 hover:text-white uppercase tracking-wider"
                    >
                        Alterar
                    </button>
                </div>
            ) : (
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={placeholder || "Buscar por nome ou e-mail..."}
                        className="w-full pl-12 pr-4 py-3 bg-slate-900/50 border border-slate-700/50 rounded-xl text-white text-sm font-bold outline-none focus:border-blue-500 transition-all"
                    />

                    {results.length > 0 && (
                        <div className="absolute top-full left-0 right-0 mt-2 bg-slate-900 border border-slate-700/50 rounded-xl shadow-2xl z-50 overflow-hidden backdrop-blur-xl">
                            {results.map(user => (
                                <button
                                    key={user.id}
                                    onClick={() => { onSelect(user); setSelectedUser(user); setResults([]); }}
                                    className="w-full flex items-center gap-3 p-4 hover:bg-slate-800 transition-colors text-left group"
                                >
                                    <div className="w-8 h-8 rounded-full bg-slate-800 group-hover:bg-blue-600 flex items-center justify-center text-slate-400 group-hover:text-white font-black text-xs transition-colors">
                                        {user.name[0]}
                                    </div>
                                    <div>
                                        <p className="text-sm font-black text-slate-200 group-hover:text-white">{user.name}</p>
                                        <p className="text-[10px] text-slate-500 font-bold">{user.role} • {user.email}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default UserSearch;
