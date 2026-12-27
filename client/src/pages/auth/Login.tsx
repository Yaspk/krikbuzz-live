import TextField from '../../components/common/TextField';
import AuthLayout from '../../components/layout/AuthLayout';
import { useAuth } from '../../context/AuthContext';
import SocialButtons from '../../features/auth/SocialButtons';
import { useSubmit } from '../../features/auth/useSubmit';

export default function Login() {
  const { login } = useAuth();
  const { onSubmit, error, busy } = useSubmit(({ remember, ...fields }) => login(fields, remember === 'on'));

  return (
    <AuthLayout>
      <h2>Welcome Back</h2>
      <p className="subtitle">Log in to your account</p>
      <form onSubmit={onSubmit}>
        <TextField label="Email" hideLabel icon="mail" name="email" type="email" autoComplete="email" required />
        <TextField label="Password" hideLabel icon="lock" name="password" type="password"
          autoComplete="current-password" required />
        <div className="options">
          <label><input type="checkbox" name="remember" defaultChecked /> Remember me</label>
          <a href="#/forgot-password">Forgot password?</a>
        </div>
        {error && <p role="alert" className="form-error">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Please wait…' : 'Log In'}</button>
      </form>
      <SocialButtons />
      <p className="switch">New to KrikBuzz? <a href="#/signup">Create Account</a></p>
    </AuthLayout>
  );
}
