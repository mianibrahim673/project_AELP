import { useEffect, useState } from 'react';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import PublicHeader from '../components/PublicHeader.jsx';
import { PRODUCT_NAME } from '../config/brand.js';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { landingPath } from '../lib/landing.js';

const STATUS = {
  checking: { tone: 'neutral', label: 'Checking' },
  up: { tone: 'green', label: 'Server is answering' },
  noDatabase: { tone: 'gold', label: 'Server is answering, database is not connected' },
  down: { tone: 'red', label: 'Server is not answering' },
};

export default function Home() {
  const { user } = useAuth();
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    const controller = new AbortController();

    api('/health', { signal: controller.signal })
      .then((health) => setStatus(health?.database === 'connected' ? 'up' : 'noDatabase'))
      .catch(() => {
        if (!controller.signal.aborted) setStatus('down');
      });

    return () => controller.abort();
  }, []);

  const { tone, label } = STATUS[status];

  return (
    <>
      <PublicHeader>
        {user ? (
          <Button to={landingPath(user)}>Go to dashboard</Button>
        ) : (
          <>
            <Button to="/login" variant="secondary">
              Log in
            </Button>
            <Button to="/signup">Sign up</Button>
          </>
        )}
      </PublicHeader>
      <main className="page">
        <h1>{PRODUCT_NAME}</h1>
        <p className="muted">Learn, exchange skills and find freelance work in one place.</p>
        <Card title="Server status">
          <div role="status">
            <Badge tone={tone}>{label}</Badge>
          </div>
        </Card>
      </main>
    </>
  );
}
