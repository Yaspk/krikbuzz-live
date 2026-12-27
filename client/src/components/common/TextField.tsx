import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';

const icon = (path: ReactNode) => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {path}
  </svg>
);

const ICONS = {
  user: icon(<><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.500-7 8-7s8 3 8 7" /></>),
  mail: icon(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 7 9-7" /></>),
  lock: icon(<><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 018 0v3M12 14v3" /></>),
  eye: icon(<><path d="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>),
};

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon: 'user' | 'mail' | 'lock';
  hideLabel?: boolean; // the label is still read by screen readers
};

export default function TextField({ label, icon: name, hideLabel, type, ...input }: Props) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';

  return (
    <div className="field">
      {ICONS[name]}
      <div className="field-text">
        <label htmlFor={id} className={hideLabel ? 'sr-only' : ''}>{label}</label>
        <input id={id} type={isPassword && visible ? 'text' : type}
          placeholder={hideLabel ? label : undefined} {...input} />
      </div>
      {isPassword && (
        <button type="button" className="icon-button" aria-label="Show password" aria-pressed={visible}
          onClick={() => setVisible(!visible)}>
          {ICONS.eye}
        </button>
      )}
    </div>
  );
}
