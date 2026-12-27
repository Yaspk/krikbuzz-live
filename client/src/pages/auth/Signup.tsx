import TextField from '../../components/common/TextField';
import AuthLayout from '../../components/layout/AuthLayout';
import { useAuth } from '../../context/AuthContext';
import SocialButtons from '../../features/auth/SocialButtons';
import { useSubmit } from '../../features/auth/useSubmit';

export default function Signup() {
  const { signup } = useAuth();
  const { onSubmit, error, busy } = useSubmit(signup);

  return (
    <AuthLayout>
      <h2>Create Account</h2>
      <form onSubmit={onSubmit}>
        <TextField label="Full Name" icon="user" name="name" autoComplete="name" required maxLength={40} />
        <TextField label="Email" icon="mail" name="email" type="email" autoComplete="email" required />
        <TextField label="Password" icon="lock" name="password" type="password" autoComplete="new-password"
          required minLength={8} />
        {error && <p role="alert" className="form-error">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Please wait…' : 'Create Account'}</button>
      </form>
      <SocialButtons />
      <p className="switch">Already have an account? <a href="#/login">Log In</a></p>
    </AuthLayout>
  );
}
