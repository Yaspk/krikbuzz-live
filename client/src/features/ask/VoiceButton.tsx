type Props = { listening: boolean; disabled: boolean; onClick: () => void };

export default function VoiceButton({ listening, disabled, onClick }: Props) {
  return (
    <button
      type="button"
      className={listening ? 'mic listening' : 'mic'}
      aria-label={listening ? 'Stop listening' : 'Ask by voice'}
      aria-pressed={listening}
      disabled={disabled}
      onClick={onClick}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3" />
      </svg>
    </button>
  );
}
