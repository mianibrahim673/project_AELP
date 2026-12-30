import Brand from './Brand.jsx';

// Children appear on the right, for example the links and the sign-up button.
export default function PublicHeader({ children }) {
  return (
    <header className="public-header">
      <div className="public-header-inner">
        <Brand />
        {children}
      </div>
    </header>
  );
}
