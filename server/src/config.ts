function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export function loadConfig() {
  const jwtSecret = required('JWT_SECRET');
  if (jwtSecret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');

  return {
    port: Number(process.env.PORT) || 3000,
    databaseUrl: required('DATABASE_URL'),
    redisUrl: process.env.REDIS_URL,
    jwtSecret,
    groqApiKey: process.env.GROQ_API_KEY, // optional: chat still works without it
    groqModel: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
    // Set SIMULATOR=off on your laptop so only the live server writes balls.
    simulator: process.env.SIMULATOR !== 'off',
    adminEmail: process.env.ADMIN_EMAIL,
    // Push services use this to contact you about your notifications.
    vapidSubject: process.env.VAPID_SUBJECT || `mailto:${process.env.ADMIN_EMAIL || 'admin@example.com'}`,
    adminPassword: process.env.ADMIN_PASSWORD,
  };
}
