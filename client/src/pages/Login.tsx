import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('demo@clientflow.dev');
  const [password, setPassword] = useState('demo1234');
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="mb-2 text-3xl font-bold">Welcome to ClientFlow</h1>
      <p className="mb-6 text-slate-600">
        Clients, projects, and payments — finally organized in one place.
      </p>
      <form onSubmit={submit} className="card space-y-4">
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <input className="input" type="email" placeholder="Email" required
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="input" type="password" placeholder="Password" required
          value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn w-full" type="submit">Log in</button>
        <p className="text-center text-sm text-slate-600">
          New here?{' '}
          <Link className="font-medium text-indigo-700" to="/register">Create an account</Link>
        </p>
      </form>
    </main>
  );
}
