
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, Minus, FileText, User, 
  Upload, QrCode, CheckCircle, X, 
  Paperclip, Image as ImageIcon, File as FileIcon, 
  Calendar, TrendingUp, TrendingDown, DollarSign, Eye, EyeOff, Download
} from 'lucide-react';
import FluidBackground from './components/FluidBackground';
import CustomCursor from './components/CustomCursor';
import { User as UserType, Transaction, TransactionType, Attachment } from './types';

// --- INITIAL DATA ---

const INITIAL_USERS: UserType[] = [
  { id: '1', name: 'FILOMMENA LEITE DE ARAÚJO', email: 'filo@leite.com', phone: '(85) 99999-1111', pixKey: 'filo@leite.com', avatarColor: 'bg-purple-500' },
  { id: '2', name: 'GILDA MARIA LEITE', email: 'gilda@leite.com', phone: '(85) 99999-2222', pixKey: 'gilda@leite.com', avatarColor: 'bg-pink-500' },
  { id: '3', name: 'CARLOS GENTIL DA SILVA LEITE', email: 'carlos@leite.com', phone: '(85) 99999-3333', pixKey: 'carlos@leite.com', avatarColor: 'bg-blue-500' },
  { id: '4', name: 'JOSE LEITE PEREIRA JUNIOR', email: 'jose@leite.com', phone: '(85) 99999-4444', pixKey: 'jose@leite.com', avatarColor: 'bg-green-500' },
  { id: '5', name: 'EZEQUIAS DA SILVA LEITE', email: 'ezequias@leite.com', phone: '(85) 99999-5555', pixKey: 'ezequias@leite.com', avatarColor: 'bg-orange-500' },
];

const FIXED_EXPENSES = ['Energia do Sítio', 'Morador do Sítio'];
const MONTH_NAMES = ["JANEIRO", "FEVEREIRO", "MARÇO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];
const STORAGE_KEY = 'condominio_leite_transactions_v1';

// Helper to convert file to Base64 for local storage persistence
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

const App: React.FC = () => {
  // --- STATE ---
  
  // Initialize state from localStorage
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? JSON.parse(saved) : [];
      } catch (e) {
        console.error("Failed to load transactions from local storage", e);
        return [];
      }
    }
    return [];
  });
  
  // Save to localStorage whenever transactions change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    } catch (e) {
      console.error("Failed to save transactions", e);
      // Could happen if quota is exceeded (e.g. too many large images)
      if (e instanceof DOMException && e.name === 'QuotaExceededError') {
        alert("Atenção: Limite de armazenamento local excedido. Tente anexar imagens menores.");
      }
    }
  }, [transactions]);
  
  // Modals
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [transactionType, setTransactionType] = useState<TransactionType>('expense');
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

  // Expanded states for viewing proofs inline
  const [expandedProofs, setExpandedProofs] = useState<Record<string, boolean>>({});

  // Form State
  const [formData, setFormData] = useState({
    userId: '', // Who is launching this?
    category: '',
    customCategory: '',
    description: '',
    amount: '',
    pixKey: '',
  });
  const [formAttachments, setFormAttachments] = useState<Attachment[]>([]);

  // --- STATS CALCULATION ---
  
  const currentDate = new Date();
  const currentMonthIndex = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();
  const currentMonthName = MONTH_NAMES[currentMonthIndex];

  const stats = React.useMemo(() => {
    let monthRev = 0;
    let monthExp = 0;
    let totalRev = 0;
    let totalExp = 0;

    transactions.forEach(t => {
      const tDate = new Date(t.date);
      const isCurrentMonth = tDate.getMonth() === currentMonthIndex && tDate.getFullYear() === currentYear;

      if (t.type === 'revenue') {
        totalRev += t.amount;
        if (isCurrentMonth) monthRev += t.amount;
      } else {
        totalExp += t.amount;
        if (isCurrentMonth) monthExp += t.amount;
      }
    });

    return {
      month: {
        revenue: monthRev,
        expense: monthExp,
        balance: monthRev - monthExp
      },
      total: {
        revenue: totalRev,
        expense: totalExp,
        balance: totalRev - totalExp
      }
    };
  }, [transactions, currentMonthIndex, currentYear]);

  // --- HANDLERS ---

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const base64Url = await fileToBase64(file);
        const newAttachment: Attachment = {
          id: Math.random().toString(36).substr(2, 9),
          name: file.name,
          url: base64Url,
          type: file.type.includes('pdf') ? 'pdf' : 'image'
        };
        setFormAttachments([...formAttachments, newAttachment]);
      } catch (error) {
        console.error("Error processing file", error);
        alert("Erro ao processar arquivo.");
      }
    }
  };

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Find the selected user
    const author = INITIAL_USERS.find(u => u.id === formData.userId);
    if (!author) {
      alert("Por favor, selecione quem está fazendo o lançamento.");
      return;
    }

    const categoryFinal = formData.category === 'Outros' ? formData.customCategory : formData.category;
    
    const newTransaction: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      type: transactionType,
      category: categoryFinal || 'Geral',
      description: formData.description,
      amount: parseFloat(formData.amount),
      date: new Date(),
      payerId: author.id,
      attachments: formAttachments,
      pixKey: transactionType === 'expense' ? (formData.pixKey || author.pixKey) : undefined,
      // Fake Pix Payload for demo
      pixCode: transactionType === 'expense' ? `00020126580014BR.GOV.BCB.PIX0136${formData.pixKey || author.pixKey}5204000053039865802BR5925${author.name.substring(0, 20)}6009SAO PAULO62070503***6304` : undefined, 
      reimbursements: {}
    };

    // Initialize reimbursement status for other members if it's an expense
    if (transactionType === 'expense') {
      INITIAL_USERS.forEach(u => {
        if (u.id !== author.id) {
          newTransaction.reimbursements[u.id] = { status: 'pending' };
        }
      });
    }

    setTransactions([newTransaction, ...transactions]);
    closeModal();
  };

  const handlePayShare = (transactionId: string, payerId: string, proof: Attachment) => {
    setTransactions(prev => prev.map(t => {
      if (t.id === transactionId) {
        return {
          ...t,
          reimbursements: {
            ...t.reimbursements,
            [payerId]: { status: 'paid', proof }
          }
        };
      }
      return t;
    }));
  };

  const closeModal = () => {
    setIsTransactionModalOpen(false);
    setFormData({ userId: '', category: '', customCategory: '', description: '', amount: '', pixKey: '' });
    setFormAttachments([]);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const toggleProof = (userId: string) => {
    setExpandedProofs(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  // --- RENDERS ---

  return (
    <div className="relative min-h-screen text-white pb-20 selection:bg-cyan-500 selection:text-black font-sans">
      <CustomCursor />
      <FluidBackground />

      {/* --- TOP NAVIGATION --- */}
      <nav className="sticky top-0 z-40 bg-slate-900/80 backdrop-blur-lg border-b border-white/10 px-4 py-4 md:px-8 flex justify-between items-center">
        <div className="flex flex-col">
            <h1 className="font-heading text-xl md:text-2xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">
              CONDOMINIO LEITE
            </h1>
            <span className="text-[10px] md:text-xs font-mono text-gray-400 tracking-[0.3em] uppercase">Gestão Patrimonial &bull; Eusébio/CE</span>
        </div>
        
        {/* Action Buttons in Navbar */}
        <div className="flex gap-2">
            <button 
              onClick={() => { setTransactionType('revenue'); setIsTransactionModalOpen(true); }}
              className="hidden md:flex items-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all"
            >
              <Plus className="w-3 h-3" /> Receita
            </button>
            <button 
              onClick={() => { setTransactionType('expense'); setIsTransactionModalOpen(true); }}
              className="hidden md:flex items-center gap-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all"
            >
              <Minus className="w-3 h-3" /> Despesa
            </button>
        </div>
      </nav>

      {/* --- DASHBOARD STATS HEADER --- */}
      <header className="relative z-10 pt-8 pb-8 px-4 flex justify-center">
        <div className="w-full max-w-6xl space-y-6">
          
          {/* MAIN STATS CARD */}
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl overflow-hidden"
          >
            {/* Current Month Title */}
            <div className="flex items-center justify-center gap-3 mb-8">
              <Calendar className="w-5 h-5 text-cyan-400" />
              <h2 className="text-xl md:text-2xl font-heading font-bold tracking-[0.2em] text-white uppercase">
                {currentMonthName} <span className="text-white/30 text-sm tracking-normal">{currentYear}</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 relative">
              
              {/* Divider for desktop */}
              <div className="hidden lg:block absolute left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-white/20 to-transparent" />

              {/* LEFT COLUMN: CURRENT MONTH */}
              <div className="space-y-6">
                 <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-cyan-400 mb-2 opacity-80">
                    <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                    Resultados do Mês
                 </div>
                 
                 <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-emerald-900/10 border border-emerald-500/20">
                       <p className="text-[10px] uppercase text-emerald-400/70 mb-1">Receitas (Mês)</p>
                       <p className="text-lg md:text-xl font-mono font-bold text-emerald-400">{formatCurrency(stats.month.revenue)}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-red-900/10 border border-red-500/20">
                       <p className="text-[10px] uppercase text-red-400/70 mb-1">Despesas (Mês)</p>
                       <p className="text-lg md:text-xl font-mono font-bold text-red-400">{formatCurrency(stats.month.expense)}</p>
                    </div>
                 </div>

                 <div className="p-5 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <span className="text-xs uppercase tracking-widest text-gray-400">Saldo Mês</span>
                    <span className={`text-3xl md:text-4xl font-mono font-bold tracking-tighter ${stats.month.balance < 0 ? 'text-red-500' : 'text-emerald-400'}`}>
                      {formatCurrency(stats.month.balance)}
                    </span>
                 </div>
              </div>

              {/* RIGHT COLUMN: ALL TIME */}
              <div className="space-y-6">
                 <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-purple-400 mb-2 opacity-80">
                    <TrendingUp className="w-3 h-3" />
                    Acumulado Geral
                 </div>
                 
                 <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                       <p className="text-[10px] uppercase text-gray-500 mb-1">Total Receitas</p>
                       <p className="text-sm md:text-base font-mono font-bold text-gray-300">{formatCurrency(stats.total.revenue)}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                       <p className="text-[10px] uppercase text-gray-500 mb-1">Total Despesas</p>
                       <p className="text-sm md:text-base font-mono font-bold text-gray-300">{formatCurrency(stats.total.expense)}</p>
                    </div>
                 </div>

                 <div className="p-5 rounded-2xl bg-gradient-to-r from-white/5 to-transparent border border-white/10 flex items-center justify-between">
                    <span className="text-xs uppercase tracking-widest text-gray-400">Caixa Total</span>
                    <span className={`text-2xl md:text-3xl font-mono font-bold tracking-tighter ${stats.total.balance < 0 ? 'text-red-500' : 'text-emerald-400'}`}>
                      {formatCurrency(stats.total.balance)}
                    </span>
                 </div>
              </div>
            </div>

            {/* Mobile Action Buttons (Visible only on small screens inside the card) */}
            <div className="mt-8 grid grid-cols-2 gap-3 md:hidden">
              <button 
                onClick={() => { setTransactionType('revenue'); setIsTransactionModalOpen(true); }}
                className="flex justify-center items-center gap-2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 py-3 rounded-xl font-bold text-xs uppercase tracking-widest"
              >
                <Plus className="w-4 h-4" /> Receita
              </button>
              <button 
                onClick={() => { setTransactionType('expense'); setIsTransactionModalOpen(true); }}
                className="flex justify-center items-center gap-2 bg-red-500/20 text-red-300 border border-red-500/50 py-3 rounded-xl font-bold text-xs uppercase tracking-widest"
              >
                <Minus className="w-4 h-4" /> Despesa
              </button>
            </div>
          </motion.div>
        </div>
      </header>

      {/* --- TRANSACTION FEED --- */}
      <main className="max-w-4xl mx-auto px-4 pb-20 relative z-10">
        <div className="flex items-center justify-between mb-6 border-b border-white/10 pb-4">
          <h3 className="font-heading text-lg font-bold flex items-center gap-2">
            <FileText className="w-5 h-5 text-cyan-400" />
            Extrato de Lançamentos
          </h3>
          <div className="text-xs font-mono text-gray-400">{transactions.length} REGISTROS</div>
        </div>

        {transactions.length === 0 ? (
           <div className="flex flex-col items-center justify-center py-16 text-gray-500 border border-dashed border-white/10 rounded-3xl bg-black/20">
             <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
               <DollarSign className="w-8 h-8 opacity-30" />
             </div>
             <p className="text-sm font-mono uppercase tracking-widest">Nenhum lançamento registrado</p>
             <p className="text-xs text-gray-600 mt-2">Utilize os botões acima para iniciar.</p>
           </div>
        ) : (
          <div className="space-y-4">
            {transactions.map((t) => (
              <motion.div
                layout
                key={t.id}
                onClick={() => { setSelectedTransaction(t); setExpandedProofs({}); }}
                className="bg-black/40 hover:bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-5 cursor-pointer transition-all group relative overflow-hidden"
              >
                {/* Left colored stripe */}
                <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${t.type === 'revenue' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pl-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-white/10 rounded text-gray-300 border border-white/5">{t.category}</span>
                      <span className="text-[10px] text-gray-500 font-mono">{new Date(t.date).toLocaleDateString()}</span>
                    </div>
                    
                    <h4 className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors leading-tight">{t.description || 'Sem descrição'}</h4>
                    
                    <div className="flex items-center gap-2 mt-3">
                       {/* User Chip */}
                       <div className="flex items-center gap-1.5 bg-white/5 pr-3 rounded-full">
                          <div className={`w-5 h-5 rounded-full ${INITIAL_USERS.find(u => u.id === t.payerId)?.avatarColor} flex items-center justify-center text-[10px] font-bold`}>
                             {INITIAL_USERS.find(u => u.id === t.payerId)?.name.charAt(0)}
                          </div>
                          <span className="text-[10px] text-gray-300 uppercase tracking-wider font-medium">
                            {INITIAL_USERS.find(u => u.id === t.payerId)?.name.split(' ')[0]}
                          </span>
                       </div>
                       
                       {t.attachments.length > 0 && (
                         <div className="flex items-center gap-1 text-[10px] text-gray-400">
                           <Paperclip className="w-3 h-3" />
                           <span>{t.attachments.length}</span>
                         </div>
                       )}
                    </div>
                  </div>

                  <div className={`text-2xl font-mono font-bold tracking-tight ${t.type === 'revenue' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {t.type === 'revenue' ? '+' : '-'}{formatCurrency(t.amount)}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      {/* --- ADD TRANSACTION MODAL --- */}
      <AnimatePresence>
        {isTransactionModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-lg bg-[#1a1b3b] border border-white/20 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className={`p-6 border-b border-white/10 ${transactionType === 'revenue' ? 'bg-emerald-900/20' : 'bg-red-900/20'}`}>
                <div className="flex justify-between items-center">
                  <h3 className="font-heading text-xl font-bold flex items-center gap-2">
                    {transactionType === 'revenue' ? <Plus className="w-5 h-5" /> : <Minus className="w-5 h-5" />}
                    {transactionType === 'revenue' ? 'Nova Receita' : 'Nova Despesa'}
                  </h3>
                  <button onClick={closeModal} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X className="w-5 h-5" /></button>
                </div>
              </div>

              <div className="p-6 overflow-y-auto space-y-5">
                
                {/* Who is launching? */}
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-widest text-cyan-400 font-bold">Quem está lançando?</label>
                  <select 
                    value={formData.userId}
                    onChange={(e) => setFormData({...formData, userId: e.target.value})}
                    className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-white focus:border-cyan-500 focus:outline-none transition-colors appearance-none"
                  >
                    <option value="">Selecione o Condômino...</option>
                    {INITIAL_USERS.map(user => (
                      <option key={user.id} value={user.id}>{user.name}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {/* Amount */}
                    <div className="space-y-2">
                      <label className="text-xs uppercase tracking-widest text-gray-400">Valor (R$)</label>
                      <input 
                        type="number"
                        step="0.01"
                        value={formData.amount}
                        onChange={(e) => setFormData({...formData, amount: e.target.value})}
                        className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-lg font-mono text-white focus:border-cyan-500 focus:outline-none"
                        placeholder="0,00"
                      />
                    </div>
                    
                    {/* Category */}
                    <div className="space-y-2">
                      <label className="text-xs uppercase tracking-widest text-gray-400">Categoria</label>
                      <select 
                        value={formData.category}
                        onChange={(e) => setFormData({...formData, category: e.target.value})}
                        className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-white focus:border-cyan-500 focus:outline-none appearance-none text-sm"
                      >
                        <option value="">Selecione...</option>
                        {transactionType === 'expense' && FIXED_EXPENSES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                        <option value="Outros">Outros / Personalizado</option>
                      </select>
                    </div>
                </div>

                {formData.category === 'Outros' && (
                    <div className="space-y-2 animate-fade-in">
                        <label className="text-xs uppercase tracking-widest text-gray-400">Nome da Categoria</label>
                        <input 
                        type="text"
                        placeholder="Ex: Manutenção Cerca"
                        value={formData.customCategory}
                        onChange={(e) => setFormData({...formData, customCategory: e.target.value})}
                        className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-white focus:border-cyan-500"
                        />
                    </div>
                )}

                {/* Description */}
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-widest text-gray-400">Descrição / Detalhes</label>
                  <textarea 
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-white focus:border-cyan-500 focus:outline-none min-h-[80px]"
                    placeholder="Informações adicionais..."
                  />
                </div>

                {/* Pix Key (Only for Expenses) */}
                {transactionType === 'expense' && (
                  <div className="space-y-2 p-3 bg-white/5 rounded-lg border border-white/5">
                    <label className="text-xs uppercase tracking-widest text-gray-400 block mb-2">Chave Pix para Reembolso</label>
                    <input 
                        type="text"
                        value={formData.pixKey}
                        onChange={(e) => setFormData({...formData, pixKey: e.target.value})}
                        placeholder={formData.userId ? (INITIAL_USERS.find(u => u.id === formData.userId)?.pixKey || "Chave Pix") : "Selecione o usuário primeiro"}
                        className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-white focus:border-cyan-500 text-sm"
                      />
                    <p className="text-[10px] text-gray-500 mt-1">Se deixar em branco, usaremos a chave padrão do cadastro.</p>
                  </div>
                )}

                {/* File Upload */}
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-widest text-gray-400">Anexos / Comprovantes</label>
                  <div className="flex flex-col gap-3">
                     <label className="cursor-pointer flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 border border-dashed border-white/20 px-4 py-4 rounded-xl transition-colors group">
                       <Upload className="w-5 h-5 text-gray-400 group-hover:text-white" />
                       <span className="text-sm text-gray-400 group-hover:text-white">Clique para adicionar arquivo (PDF/Img)</span>
                       <input type="file" accept="image/*,application/pdf" onChange={handleFileSelect} className="hidden" />
                     </label>
                  </div>
                  {formAttachments.length > 0 && (
                    <div className="space-y-2 mt-2">
                      {formAttachments.map(att => (
                        <div key={att.id} className="flex items-center justify-between bg-emerald-900/20 border border-emerald-500/20 p-2 rounded text-xs">
                          <div className="flex items-center gap-2 overflow-hidden">
                             {att.type === 'image' ? (
                                <img src={att.url} className="w-6 h-6 object-cover rounded" />
                             ) : (
                                <FileIcon className="w-4 h-4 text-emerald-400" />
                             )}
                             <span className="truncate max-w-[180px]">{att.name}</span>
                          </div>
                          <CheckCircle className="w-4 h-4 text-emerald-400" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6 border-t border-white/10 flex justify-end gap-3 bg-[#1a1b3b]">
                 <button onClick={closeModal} className="px-6 py-3 rounded-lg text-xs font-bold uppercase hover:bg-white/5 transition-colors text-gray-300">Cancelar</button>
                 <button 
                  onClick={handleAddTransaction}
                  className={`px-8 py-3 rounded-lg text-xs font-bold uppercase text-black transition-all hover:scale-105 shadow-lg ${transactionType === 'revenue' ? 'bg-emerald-400 hover:bg-emerald-300 shadow-emerald-500/20' : 'bg-red-400 hover:bg-red-300 shadow-red-500/20'}`}
                 >
                   Confirmar Lançamento
                 </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- TRANSACTION DETAIL MODAL --- */}
      <AnimatePresence>
        {selectedTransaction && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
            onClick={() => setSelectedTransaction(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-[#1a1b3b] border border-white/20 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="relative h-32 bg-gradient-to-r from-slate-900 to-black p-6 border-b border-white/10 overflow-hidden flex-shrink-0">
                 {/* Background Pattern */}
                 <div className="absolute inset-0 opacity-20 bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>
                 
                 <button onClick={() => setSelectedTransaction(null)} className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full z-10"><X className="w-5 h-5" /></button>
                 
                 <div className="relative z-10 flex flex-col justify-end h-full">
                   <div className="flex justify-between items-end">
                      <div>
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded mb-2 inline-block ${selectedTransaction.type === 'revenue' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'}`}>
                            {selectedTransaction.type === 'revenue' ? 'Receita' : 'Despesa'}
                        </span>
                        <h2 className="text-2xl md:text-3xl font-bold leading-none text-white">{selectedTransaction.category}</h2>
                      </div>
                      <div className={`text-3xl font-mono font-bold ${selectedTransaction.type === 'revenue' ? 'text-emerald-400' : 'text-red-400'}`}>
                          {formatCurrency(selectedTransaction.amount)}
                      </div>
                   </div>
                 </div>
              </div>

              <div className="p-6 md:p-8 overflow-y-auto scrollbar-hide">
                 <div className="grid md:grid-cols-2 gap-8">
                   
                   {/* LEFT COLUMN: DETAILS */}
                   <div className="space-y-6">
                     <div className="bg-white/5 rounded-xl p-4 space-y-4">
                        <div className="flex items-center gap-3 border-b border-white/5 pb-3">
                           <div className={`w-10 h-10 rounded-full ${INITIAL_USERS.find(u => u.id === selectedTransaction.payerId)?.avatarColor} flex items-center justify-center text-sm font-bold`}>
                              {INITIAL_USERS.find(u => u.id === selectedTransaction.payerId)?.name.charAt(0)}
                           </div>
                           <div>
                              <p className="text-[10px] uppercase text-gray-400 tracking-wider">Lançado por</p>
                              <p className="font-bold text-sm">{INITIAL_USERS.find(u => u.id === selectedTransaction.payerId)?.name}</p>
                           </div>
                        </div>
                        
                        <div>
                           <p className="text-[10px] uppercase text-gray-400 tracking-wider mb-1">Descrição</p>
                           <p className="text-gray-300 text-sm leading-relaxed">{selectedTransaction.description || "Sem detalhes adicionais."}</p>
                        </div>

                        <div>
                           <p className="text-[10px] uppercase text-gray-400 tracking-wider mb-1">Data</p>
                           <p className="text-gray-300 text-sm">{new Date(selectedTransaction.date).toLocaleDateString()} às {new Date(selectedTransaction.date).toLocaleTimeString()}</p>
                        </div>
                     </div>

                     {/* Attachments Visualization */}
                     <div>
                       <h4 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-3 flex items-center gap-2">
                         <Paperclip className="w-3 h-3" /> Documentos
                       </h4>
                       <div className="space-y-4">
                         {selectedTransaction.attachments.length > 0 ? selectedTransaction.attachments.map(att => (
                           <div key={att.id} className="bg-black/20 border border-white/10 rounded-xl overflow-hidden">
                               <div className="px-3 py-2 bg-white/5 flex items-center justify-between border-b border-white/5">
                                  <div className="flex items-center gap-2 overflow-hidden">
                                    {att.type === 'pdf' ? <FileIcon className="w-3 h-3 text-cyan-400" /> : <ImageIcon className="w-3 h-3 text-purple-400" />}
                                    <span className="text-[10px] font-mono text-gray-400 truncate max-w-[150px]">{att.name}</span>
                                  </div>
                                  <a href={att.url} download={att.name} className="flex items-center gap-1 text-[10px] text-cyan-400 hover:text-cyan-300">
                                    <Download className="w-3 h-3" /> Baixar
                                  </a>
                               </div>
                               <div className="p-0 flex justify-center bg-black/40 min-h-[150px]">
                                   {att.type === 'image' ? (
                                       <img src={att.url} alt={att.name} className="w-full h-auto max-h-[400px] object-contain" />
                                   ) : (
                                       <iframe src={att.url} className="w-full h-[300px] bg-white" title={att.name} />
                                   )}
                               </div>
                           </div>
                         )) : (
                             <div className="text-xs text-gray-600 italic p-4 border border-dashed border-white/10 rounded-xl text-center">Nenhum documento anexado.</div>
                         )}
                       </div>
                     </div>
                   </div>

                   {/* RIGHT COLUMN: PIX & SPLIT (Only for Expenses) */}
                   {selectedTransaction.type === 'expense' && (
                     <div className="space-y-6">
                        <div className="bg-gradient-to-b from-slate-800 to-slate-900 rounded-xl p-1 border border-white/10">
                           <div className="bg-black/40 rounded-lg p-5 text-center">
                              <h4 className="text-xs font-bold uppercase tracking-widest text-cyan-400 mb-4 flex items-center justify-center gap-2">
                                <QrCode className="w-4 h-4" /> Área de Rateio (1/5)
                              </h4>
                              
                              <div className="mb-6">
                                 <p className="text-xs text-gray-400 mb-1">Valor Individual</p>
                                 <p className="text-3xl font-mono font-bold text-white">{formatCurrency(selectedTransaction.amount / 5)}</p>
                              </div>

                              {selectedTransaction.pixKey && (
                                <div className="bg-white/5 p-3 rounded border border-white/5 mb-4">
                                  <p className="text-[10px] uppercase text-gray-500 mb-1">Chave Pix</p>
                                  <p className="font-mono text-xs text-cyan-300 select-all break-all">{selectedTransaction.pixKey}</p>
                                </div>
                              )}

                              {/* Fake QR Code Visual */}
                              <div className="flex justify-center">
                                  <div className="bg-white p-2 rounded-lg shadow-lg shadow-cyan-500/20">
                                    <div className="w-28 h-28 bg-black pattern-grid-lg opacity-90 flex items-center justify-center text-[8px] text-white text-center leading-tight">
                                      QR CODE<br/>PIX
                                    </div>
                                  </div>
                              </div>
                           </div>
                        </div>
                        
                        {/* Payment Status List */}
                        <div className="bg-white/5 rounded-xl p-4 border border-white/5">
                          <h4 className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">Status dos Pagamentos</h4>
                          <div className="space-y-2">
                            {INITIAL_USERS.filter(u => u.id !== selectedTransaction.payerId).map(u => {
                              const status = selectedTransaction.reimbursements[u.id];
                              const isExpanded = expandedProofs[u.id];

                              return (
                                <div key={u.id} className="flex flex-col bg-white/5 rounded border border-white/5 overflow-hidden">
                                    <div className="flex items-center justify-between p-2">
                                        <div className="flex items-center gap-2">
                                            <div className={`w-5 h-5 rounded-full ${u.avatarColor} text-[10px] flex items-center justify-center font-bold`}>{u.name.charAt(0)}</div>
                                            <span className="text-xs text-gray-300">{u.name.split(' ')[0]}</span>
                                        </div>
                                        
                                        {status?.status === 'paid' ? (
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded">PAGO</span>
                                                {status.proof && (
                                                    <button 
                                                        onClick={() => toggleProof(u.id)} 
                                                        className="text-[10px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                                                    >
                                                        {isExpanded ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                                        {isExpanded ? 'Ocultar' : 'Ver Comp.'}
                                                    </button>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] font-bold text-red-400/50">PENDENTE</span>
                                                <label className="cursor-pointer text-[10px] bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded text-gray-300 flex items-center gap-1">
                                                    <Upload className="w-3 h-3" /> Pagar
                                                    <input 
                                                    type="file" 
                                                    className="hidden" 
                                                    onChange={async (e) => {
                                                        if(e.target.files?.[0]) {
                                                        const file = e.target.files[0];
                                                        try {
                                                            const url = await fileToBase64(file);
                                                            handlePayShare(selectedTransaction.id, u.id, {
                                                            id: 'proof-'+Date.now(),
                                                            name: file.name,
                                                            url: url,
                                                            type: file.type.includes('pdf') ? 'pdf' : 'image'
                                                            });
                                                        } catch(err) {
                                                            alert("Erro ao processar o comprovante.");
                                                        }
                                                        }
                                                    }}
                                                    />
                                                </label>
                                            </div>
                                        )}
                                    </div>
                                    
                                    {/* Inline Proof Display */}
                                    {isExpanded && status?.proof && (
                                        <div className="p-2 bg-black/40 border-t border-white/10">
                                            {status.proof.type === 'image' ? (
                                                <img src={status.proof.url} className="w-full h-auto rounded" alt="Comprovante" />
                                            ) : (
                                                <iframe src={status.proof.url} className="w-full h-[250px] bg-white rounded" title="Comprovante PDF" />
                                            )}
                                        </div>
                                    )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                     </div>
                   )}
                 </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
