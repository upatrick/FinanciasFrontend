import { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Download, Moon, Plus, Search, Sun, Trash2, Wallet, X } from 'lucide-react';
import FinanceScene from './components/FinanceScene';

const expenseCategories = ['Alimentação', 'Moradia', 'Transporte', 'Saúde', 'Lazer', 'Educação', 'Compras', 'Contas', 'Outros'];
const incomeCategories = ['Salário', 'Freelance', 'Investimentos', 'Vendas', 'Outros'];
const currency = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);

async function requestJSON(url, options) {
  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || 'Não foi possível concluir a operação.');
  }
  return result;
}

async function loadFinanceData() {
  const [transactions, summary] = await Promise.all([
    requestJSON('/api/transactions'),
    requestJSON('/api/summary'),
  ]);
  return { transactions, summary };
}

function readTheme() {
  try {
    return localStorage.getItem('financias.theme.v1') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function App() {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [connectionError, setConnectionError] = useState('');
  const [theme, setTheme] = useState(readTheme);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('Todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    description: '',
    amount: '',
    type: 'DESPESA',
    category: expenseCategories[0],
    date: new Date().toISOString().slice(0, 10),
  });

  useEffect(() => {
    let active = true;
    loadFinanceData()
      .then((data) => {
        if (!active) return;
        setTransactions(data.transactions);
        setSummary(data.summary);
      })
      .catch(() => {
        if (active) setConnectionError('Não foi possível conectar ao serviço Java. Inicie o serviço na porta 8080 e tente novamente.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('financias.theme.v1', theme);
    } catch {
      // The selected theme still applies for this session if storage is unavailable.
    }
  }, [theme]);

  const totals = summary || { income: 0, expenses: 0, balance: 0 };

  const visibleTransactions = useMemo(() => transactions
    .filter((transaction) => {
      const matchesSearch = `${transaction.description} ${transaction.category}`.toLowerCase().includes(search.toLowerCase());
      const matchesFilter = filter === 'Todos' || (filter === 'Receitas' ? transaction.type === 'RECEITA' : transaction.type === 'DESPESA');
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => b.date.localeCompare(a.date) || Number(b.id) - Number(a.id)), [transactions, search, filter]);

  const notify = (text) => {
    setMessage(text);
    window.setTimeout(() => setMessage(''), 2800);
  };

  const changeType = (type) => {
    setForm({ ...form, type, category: type === 'RECEITA' ? incomeCategories[0] : expenseCategories[0] });
    setFormError('');
  };

  const addTransaction = async (event) => {
    event.preventDefault();
    const amount = Number(String(form.amount).trim().replace(/\s/g, '').replace(',', '.'));
    if (!form.description.trim()) {
      setFormError('Informe uma descrição.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError('Informe um valor maior que zero.');
      return;
    }
    if (!form.date) {
      setFormError('Informe a data do lançamento.');
      return;
    }

    try {
      const result = await requestJSON('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: new URLSearchParams({
          ...form,
          description: form.description.trim(),
          amount: String(amount),
        }),
      });
      setTransactions((current) => [result.transaction, ...current]);
      setSummary(result.summary);
      setConnectionError('');
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Não foi possível salvar o lançamento.');
      return;
    }

    setForm({ description: '', amount: '', type: 'DESPESA', category: expenseCategories[0], date: new Date().toISOString().slice(0, 10) });
    setFormError('');
    setModalOpen(false);
    notify('Lançamento adicionado.');
  };

  const removeTransaction = async (id) => {
    try {
      const result = await requestJSON(`/api/transactions/${id}`, { method: 'DELETE' });
      setTransactions((current) => current.filter((transaction) => transaction.id !== id));
      setSummary(result.summary);
      setConnectionError('');
      notify('Lançamento excluído.');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível excluir o lançamento.');
    }
  };

  return (
    <main className="app">
      <header className="topbar">
        <a className="brand" href="#inicio"><span className="brand-mark"><Wallet size={19} /></span>financias<span className="brand-dot">.</span></a>
        <div className="top-actions">
          <button className="theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'} title={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}>
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            <span>{theme === 'light' ? 'Modo escuro' : 'Modo claro'}</span>
          </button>
          <span className="local-note">Dados no serviço Java local</span>
        </div>
      </header>

      <section className="intro" id="inicio">
        <div>
          <h1>Resumo financeiro</h1>
          <p className="intro-copy">Entradas, saídas e lançamentos cadastrados.</p>
        </div>
        <button className="primary-button" onClick={() => { setFormError(''); setModalOpen(true); }}>
          <Plus size={17} /> Novo lançamento
        </button>
      </section>

      {connectionError && <p className="connection-error" role="alert">{connectionError}</p>}

      <section className="summary" aria-label="Resumo financeiro">
        <article className="summary-card balance">
          <span>Saldo</span>
          <strong>{summary ? currency(totals.balance) : '—'}</strong>
          <small>Receitas menos despesas</small>
        </article>
        <article className="summary-card income">
          <span><ArrowDownLeft size={16} /> Receitas</span>
          <strong>{summary ? currency(totals.income) : '—'}</strong>
          <small>Total de entradas</small>
        </article>
        <article className="summary-card expense">
          <span><ArrowUpRight size={16} /> Despesas</span>
          <strong>{summary ? currency(totals.expenses) : '—'}</strong>
          <small>Total de saídas</small>
        </article>
      </section>

      <FinanceScene income={summary ? totals.income : 0} expenses={summary ? totals.expenses : 0} theme={theme} />

      <section className="transactions panel" id="transacoes">
        <div className="section-heading">
          <div>
            <h2>Lançamentos</h2>
            <p>{isLoading ? 'Conectando ao serviço Java…' : `${transactions.length} ${transactions.length === 1 ? 'registro' : 'registros'}`}</p>
          </div>
          <button className="secondary-button" onClick={() => exportCSV(visibleTransactions)} disabled={!visibleTransactions.length}>
            <Download size={15} /> Exportar CSV
          </button>
        </div>

        <div className="toolbar">
          <label className="search-box">
            <Search size={16} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por descrição ou categoria" aria-label="Buscar lançamentos" />
          </label>
          <select className="filter-select" value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filtrar por tipo">
            <option>Todos</option>
            <option>Receitas</option>
            <option>Despesas</option>
          </select>
        </div>

        {isLoading ? (
          <div className="empty-state"><strong>Carregando lançamentos…</strong></div>
        ) : visibleTransactions.length ? (
          <div className="table-scroll">
            <table>
              <thead><tr><th>Descrição</th><th>Categoria</th><th>Data</th><th>Tipo</th><th className="align-right">Valor</th><th><span className="sr-only">Ações</span></th></tr></thead>
              <tbody>
                {visibleTransactions.map((transaction) => {
                  const isIncome = transaction.type === 'RECEITA';
                  return (
                    <tr key={transaction.id}>
                      <td><strong className="description">{transaction.description}</strong></td>
                      <td><span className="category">{transaction.category || 'Outros'}</span></td>
                      <td>{new Date(`${transaction.date}T12:00:00`).toLocaleDateString('pt-BR')}</td>
                      <td><span className={`type ${isIncome ? 'type-income' : 'type-expense'}`}>{isIncome ? 'Receita' : 'Despesa'}</span></td>
                      <td className={`amount ${isIncome ? 'amount-income' : 'amount-expense'}`}>{isIncome ? '+' : '−'} {currency(transaction.amount)}</td>
                      <td className="actions-cell"><button className="delete-button" onClick={() => removeTransaction(transaction.id)} aria-label={`Excluir ${transaction.description}`} title="Excluir lançamento"><Trash2 size={16} /></button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <Wallet size={25} />
            <strong>{transactions.length ? 'Nenhum lançamento encontrado' : 'Ainda não há lançamentos'}</strong>
            <span>{transactions.length ? 'Tente outra busca ou filtro.' : 'Adicione uma receita ou despesa para começar.'}</span>
            {!transactions.length && <button className="text-button" onClick={() => { setFormError(''); setModalOpen(true); }}><Plus size={15} /> Adicionar lançamento</button>}
          </div>
        )}
      </section>

      <footer>Financias · Controle financeiro com serviço Java local.</footer>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }}>
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-heading">
              <div><h2 id="modal-title">Adicionar lançamento</h2></div>
              <button className="close-button" onClick={() => setModalOpen(false)} aria-label="Fechar"><X size={19} /></button>
            </div>
            <form onSubmit={addTransaction}>
              <div className="type-switch">
                <button type="button" className={form.type === 'DESPESA' ? 'selected expense-selected' : ''} onClick={() => changeType('DESPESA')}><ArrowUpRight size={16} /> Despesa</button>
                <button type="button" className={form.type === 'RECEITA' ? 'selected income-selected' : ''} onClick={() => changeType('RECEITA')}><ArrowDownLeft size={16} /> Receita</button>
              </div>
              <label className="field-label">Descrição
                <input autoFocus value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Ex.: Conta de luz, salário" maxLength={70} />
              </label>
              <div className="form-row">
                <label className="field-label">Valor (R$)
                  <input inputMode="decimal" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="0,00" />
                </label>
                <label className="field-label">Data
                  <input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
                </label>
              </div>
              <label className="field-label">Categoria
                <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                  {(form.type === 'RECEITA' ? incomeCategories : expenseCategories).map((category) => <option key={category}>{category}</option>)}
                </select>
              </label>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="modal-actions">
                <button type="button" className="cancel-button" onClick={() => setModalOpen(false)}>Cancelar</button>
                <button type="submit" className="primary-button"><Plus size={16} /> Salvar lançamento</button>
              </div>
            </form>
          </section>
        </div>
      )}
      {message && <div className="toast" role="status">{message}</div>}
    </main>
  );
}

function exportCSV(rows) {
  const header = ['Descrição', 'Categoria', 'Tipo', 'Valor', 'Data'];
  const content = [header, ...rows.map((transaction) => [
    transaction.description,
    transaction.category || 'Outros',
    transaction.type,
    transaction.amount,
    transaction.date,
  ])].map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(';')).join('\n');
  const blob = new Blob(['\ufeff' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'financias-lancamentos.csv';
  link.click();
  URL.revokeObjectURL(url);
}

export default App;
