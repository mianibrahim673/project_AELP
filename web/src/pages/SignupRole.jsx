import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/Button.jsx';
import RoleCards from '../components/RoleCards.jsx';
import { PRODUCT_NAME } from '../config/brand.js';
import { ROLES } from '../config/roles.js';

export default function SignupRole() {
  const [selected, setSelected] = useState(ROLES[0]);

  return (
    <>
      <h1>Create your account</h1>
      <RoleCards
        legend={`How do you want to use ${PRODUCT_NAME} first?`}
        roles={ROLES}
        selected={selected}
        onSelect={setSelected}
      />
      <Button to={`/signup/${selected.value}`} className="button-block">
        Continue as {selected.label.toLowerCase()}
      </Button>
      <p className="muted small">You can add other roles later.</p>
      <p>
        <Link to="/login" className="text-link">
          Already have an account? Log in
        </Link>
      </p>
    </>
  );
}
