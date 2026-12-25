// state: the result of useUpload. hint appears while there is nothing else to say.
export default function UploadMessage({ state, hint }) {
  return state.error ? (
    <p className="form-error small" role="alert">
      {state.error}
    </p>
  ) : (
    <p className="muted small" role="status">
      {state.notice || hint}
    </p>
  );
}
