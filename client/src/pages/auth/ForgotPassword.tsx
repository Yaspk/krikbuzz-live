import AuthLayout from '../../components/layout/AuthLayout';

export default function ForgotPassword() {
  return (
    <AuthLayout>
      <h2>Forgot password?</h2>
      <p className="subtitle">Password reset by email isn't available yet.</p>
      <p className="switch"><a href="#/login">Back to Log In</a></p>
    </AuthLayout>
  );
}
