interface LoadingScreenProps {
  label?: string;
}

export function LoadingScreen({ label = 'LOADING 3D WORLD' }: LoadingScreenProps) {
  return (
    <div className="loading-overlay" role="status" aria-live="polite">
      <div className="loading-spinner" />
      <span className="loading-label">{label}</span>
    </div>
  );
}
