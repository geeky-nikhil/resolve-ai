import { registerUser } from '../services/authService.js';

export async function register(req, res) {
  const result = await registerUser(res.locals.body);

  res.status(201).json({
    message: 'Registration successful',
    ...result
  });
}
