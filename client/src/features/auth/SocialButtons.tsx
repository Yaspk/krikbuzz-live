import { useState } from 'react';

const PROVIDERS = ['Google', 'Apple'];

export default function SocialButtons() {
  const [message, setMessage] = useState('');

  return (
    <>
      <p className="divider">Or continue with</p>
      {PROVIDERS.map((name) => (
        <button key={name} type="button" className="social"
          onClick={() => setMessage(`${name} sign-in isn't set up yet. Please use your email.`)}>
          {/* Put the official logo in client/public/logos. It stays hidden until the file exists. */}
          <img src={`/logos/${name.toLowerCase()}.svg`} alt="" width="28" height="28"
            onError={(e) => { e.currentTarget.hidden = true; }} />
          Continue with {name}
        </button>
      ))}
      <p role="status" className="note">{message}</p>
    </>
  );
}
