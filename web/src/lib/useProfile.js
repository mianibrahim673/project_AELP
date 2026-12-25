import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api, errorMessage } from './api.js';

// Loads and saves the logged-in user's profile for one role. Give the result to ProfilePage.
// fields: the names of the form fields that are sent to the server.
export function useProfile(role, fields) {
  const { updateUser } = useAuth();
  // form: what the form shows now. saved: what the server has. Both are null until loaded.
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setMessage('');
    try {
      const { profile } = await api(`/profile/${role}`);
      setForm(profile);
      setSaved(profile);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, [role]);

  useEffect(() => {
    load();
  }, [load]);

  function change(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setNotice('');
  }

  // Connects one form field: <Field label="Full name" {...field('fullName')} />
  const field = (name) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: (event) => change(name, event.target.value),
  });

  // The photo is already saved. The rest of the form stays as it is.
  function changePhoto(photoUrl) {
    setForm((current) => ({ ...current, photoUrl }));
    setSaved((current) => ({ ...current, photoUrl }));
  }

  async function save(event) {
    event.preventDefault();
    setErrors({});
    setMessage('');
    setNotice('');
    setSaving(true);
    try {
      const body = Object.fromEntries(fields.map((name) => [name, form[name]]));
      const { profile } = await api(`/profile/${role}`, { method: 'PUT', body });
      setForm(profile);
      setSaved(profile);
      updateUser({ fullName: profile.fullName });
      setNotice('Your profile is saved');
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return { form, saved, errors, message, notice, saving, load, field, change, changePhoto, save };
}
