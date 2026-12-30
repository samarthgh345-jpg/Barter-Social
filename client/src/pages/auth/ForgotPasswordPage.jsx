import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Info, Loader2 } from 'lucide-react';
import api from '../../services/api';
import { getErrorMessage } from '../../utils/formatters';

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [responseMsg, setResponseMsg] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResponseMsg('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setResponseMsg(data.message);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md items-center px-4 py-12">
      <div className="card w-full p-8">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-4 w-4" />
          Back to login
        </Link>

        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Reset your password</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Enter the email address associated with your account to request recovery assistance.
        </p>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {responseMsg && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />
            <p>{responseMsg}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="label-text">Email address</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder="you@example.com"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full !py-3">
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Request Password Reset
          </button>
        </form>
      </div>
    </div>
  );
};
