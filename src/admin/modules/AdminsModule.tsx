import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAdmin } from '../context';
import { ConfirmButton } from '../ui';

interface AdminRow {
  user_id: string;
  email: string;
  created_at: string;
}

export function AdminsModule() {
  const { sessionUserId, notify, recheckAccess } = useAdmin();
  const [rows, setRows] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [newEmail, setNewEmail] = useState('');
  const [busy, setBusy] = useState(false);

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const { data, error } = await supabase.rpc('irg_admin_list');
    if (error) {
      setLoadError(error.message);
      setLoading(false);
      return;
    }
    setRows((data ?? []) as AdminRow[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAdmins();
  }, [loadAdmins]);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const email = newEmail.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      notify('Enter a valid email address.', 'error');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc('irg_add_admin_by_email', { p_email: email });
      if (error) {
        const code = (error as { code?: string }).code || '';
        if (code === '22023' || /No auth account found/i.test(error.message)) {
          throw new Error(
            'Missing auth account (22023): no Supabase Auth user exists for that email yet, so nobody was added and no email was sent. The project owner must create the user first in Supabase Dashboard → Authentication → Users → Add user (enable “Auto Confirm user” in the dashboard form so no confirmation email is needed), then click “Add to admin allowlist” again here.',
          );
        }
        throw new Error(error.message);
      }
      setNewEmail('');
      await loadAdmins();
      notify(`Added ${email} to the admin allowlist. They can now sign in at /admin.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (row: AdminRow) => {
    try {
      const { error } = await supabase.from('irg_admin_users').delete().eq('user_id', row.user_id);
      if (error) {
        if (error.code === '23514') {
          throw new Error('Cannot remove the last remaining administrator. Add another admin first so nobody is locked out.');
        }
        throw new Error(error.message);
      }
      if (row.user_id === sessionUserId) {
        // We removed ourselves from the allowlist — re-run the gate immediately.
        await recheckAccess();
        return;
      }
      await loadAdmins();
      notify(`Removed ${row.email} from the admin allowlist. Their login remains intact, but /admin and admin tables will deny access.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  return (
    <section className="irg-module" data-testid="module-admins">
      <div className="irg-section-head">
        <div>
          <h2>Administrators</h2>
          <p className="irg-muted">Allowlist-based admin access enforced by PostgreSQL RLS and the <code>irg_is_admin()</code> function — never just hidden buttons.</p>
        </div>
        <button type="button" className="irg-btn irg-btn-outline irg-btn-small" onClick={() => void loadAdmins()}>
          Refresh admin list
        </button>
      </div>

      <div className="irg-two-col">
        <div className="irg-card">
          <div className="irg-card-head">
            <h3>Add an administrator by email</h3>
          </div>
          <form onSubmit={handleAdd} className="irg-form-stack">
            <label className="irg-field">
              <span>Existing account email</span>
              <input
                type="email"
                className="irg-input"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="colleague@example.com"
                required
                data-testid="admin-add-email"
              />
            </label>
            <button type="submit" className="irg-btn irg-btn-primary" disabled={busy} data-testid="admin-add-btn">
              {busy ? 'Adding…' : 'Add to admin allowlist'}
            </button>
          </form>
          <p className="irg-muted irg-mt-sm">
            The account must already exist in Supabase Auth. The browser never holds <code>service_role</code> keys, never calls <code>signUp</code>/OTP, and never changes auth settings.
          </p>
        </div>

        <div className="irg-card">
          <div className="irg-card-head">
            <h3>Safety rules</h3>
          </div>
          <ul className="irg-clean-list">
            <li>Non-admins get <code>false</code> from <code>irg_is_admin()</code> and zero rows from draft tables.</li>
            <li>Removing an admin takes effect immediately through RLS.</li>
            <li>A database trigger blocks removing the last remaining admin (<code>23514</code>).</li>
            <li>If <code>irg_add_admin_by_email</code> returns <code>22023</code>, create the user first in <strong>Supabase Dashboard → Authentication → Users → Add user</strong> (Auto Confirm on). This UI never calls signUp, never sends invites or emails.</li>
          </ul>
        </div>
      </div>

      <div className="irg-card">
        <div className="irg-card-head">
          <h3>Current admins ({rows.length})</h3>
          {loading && <span className="irg-muted">Loading…</span>}
        </div>
        {loadError && (
          <div className="irg-inline-error" role="alert">{loadError}</div>
        )}
        <div className="irg-table-wrap">
          <table className="irg-table" data-testid="admins-table">
            <thead>
              <tr>
                <th>Email</th>
                <th>User ID</th>
                <th>Added</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.user_id} data-admin-user-row={a.email}>
                  <td>
                    <strong>{a.email}</strong>{' '}
                    {a.user_id === sessionUserId && <span className="irg-chip irg-chip-green">You</span>}
                  </td>
                  <td><code className="irg-small-text">{a.user_id}</code></td>
                  <td>{new Date(a.created_at).toLocaleDateString()}</td>
                  <td>
                    <ConfirmButton
                      label="Remove admin"
                      confirmLabel="Confirm remove"
                      onConfirm={() => handleRemove(a)}
                      testId={`remove-admin-${a.user_id.slice(0, 8)}`}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
