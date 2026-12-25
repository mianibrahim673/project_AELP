import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import PhotoPicker from '../components/PhotoPicker.jsx';

// The form of a profile page needs this id, so the button in the header can send it.
export const PROFILE_FORM_ID = 'profile-form';

// The frame of every role's profile page: title, buttons, messages and the card with the photo.
// profile: the result of useProfile. tabs: optional, for a role with more than one page.
// summary: a function that returns the text under the name. Without it there is no photo card.
// saveInHeader: false when the page has its own button for saving.
// footer: an optional function for what comes under the photo button.
// children: a function too, because there is nothing to show before the profile is loaded.
export default function ProfilePage({
  title,
  text,
  profile,
  summary,
  footer,
  actions,
  saveInHeader = true,
  tabs,
  children,
}) {
  const { saved, message, notice, saving, load, changePhoto } = profile;

  if (!saved) {
    return (
      <>
        <h1>{title}</h1>
        {message ? (
          <>
            <p className="form-error" role="alert">
              {message}
            </p>
            <Button onClick={load}>Try again</Button>
          </>
        ) : (
          <p className="muted" role="status">
            Loading...
          </p>
        )}
      </>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          <p className="muted">{text}</p>
        </div>
        <div className="header-actions">
          {actions}
          {saveInHeader && (
            <Button type="submit" form={PROFILE_FORM_ID} disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </Button>
          )}
        </div>
      </div>

      {tabs}

      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <p className="form-success" role="status">
        {notice}
      </p>

      {summary ? (
        <div className="profile-layout">
          <Card className="profile-summary">
            <PhotoPicker name={saved.fullName} photoUrl={saved.photoUrl} onChange={changePhoto}>
              <h2>{saved.fullName}</h2>
              {summary(saved)}
            </PhotoPicker>
            {footer?.(saved)}
          </Card>
          <div className="stack">{children()}</div>
        </div>
      ) : (
        children()
      )}
    </>
  );
}
